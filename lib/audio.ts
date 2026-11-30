// Speech and sounds. Order of preference:
//   sounds: your file in public/assets/audio, then ElevenLabs, then a synthesised tone
//   speech: ElevenLabs, then the browser's built-in voice

import type { BuddyId } from "./content";

export type Sound =
  | "tap" | "correct" | "wrong" | "celebrate" | "stamp" | "door" | "scroll"
  | "cow" | "horse" | "dog" | "deer" | "donkey" | "fox" | "splash" | "pop" | "jump" | "magic";

export type Voice = "narrator" | BuddyId;

const TONES: Partial<Record<Sound, number[]>> = {
  tap: [520],
  correct: [660, 880],
  wrong: [240, 180],
  celebrate: [523, 659, 784, 1047],
  stamp: [180, 784, 1047],
  door: [200, 150],
  scroll: [420, 480],
  pop: [880, 1320],
  jump: [330, 660],
  magic: [660, 990, 1320],
};

let muted = false;
let files: ReadonlySet<string> = new Set();
let childName = "";
/** The child's buddy, whose voice reads anything without a voice of its own. */
let guide: Voice = "narrator";
let context: AudioContext | null = null;
const ambience: HTMLAudioElement[] = [];
let ambienceStarted = false;

let voiceOff = false; // set once the server says ElevenLabs isn't configured
let effectsOff = false;
const clips = new Map<string, Promise<string | null>>();
const ready = new Map<string, string>();
let playing: HTMLAudioElement | null = null;
let turn = 0;
let spokeAt = 0;
/** The line being said now, so it can be told when something interrupts it. */
let current: Line | null = null;

export function configureAudio(next: { muted: boolean; files: ReadonlySet<string>; name: string; guide: Voice }) {
  guide = next.guide;
  // This runs on every redraw, so speech is only stopped at the moment sound is turned off.
  const silenced = next.muted && !muted;
  muted = next.muted;
  files = next.files;
  childName = next.name;
  if (silenced) stopSpeaking();
  if (muted) {
    ambience.forEach((m) => m.pause());
  } else {
    ambience.forEach((m) => void m.play().catch(() => {}));
  }
}

function fetchClip(key: string, load: () => Promise<Response>, onUnavailable: () => void) {
  let clip = clips.get(key);
  if (!clip) {
    clip = load()
      .then(async (response) => {
        if (response.status === 501) onUnavailable();
        if (!response.ok) return null;
        const url = URL.createObjectURL(await response.blob());
        ready.set(key, url);
        return url;
      })
      .catch(() => null)
      .then((url) => {
        if (!url) clips.delete(key); // allow a retry later
        return url;
      });
    clips.set(key, clip);
  }
  return clip;
}

const generated = (name: string) =>
  fetchClip(`sfx:${name}`, () => fetch(`/api/sound?name=${name}`), () => (effectsOff = true));

const fileUrl = (name: string) => (files.has(`assets/audio/${name}.mp3`) ? `/assets/audio/${name}.mp3` : null);

function synth(sound: Sound) {
  const tones = TONES[sound];
  if (!tones) return false;
  context ??= new AudioContext();
  const ctx = context;
  void ctx.resume();
  tones.forEach((freq, i) => {
    const at = ctx.currentTime + i * 0.11;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = sound === "wrong" ? "sawtooth" : "triangle";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.12, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + 0.22);
    osc.connect(gain).connect(ctx.destination);
    osc.start(at);
    osc.stop(at + 0.24);
  });
  return true;
}

export function playSound(sound: Sound) {
  if (muted) return;
  const url = fileUrl(sound) ?? ready.get(`sfx:${sound}`);
  if (url) {
    const audio = new Audio(url);
    audio.volume = 0.7;
    void audio.play().catch(() => {});
    return;
  }
  // Play the tone now; the generated sound is ready for next time.
  const toned = synth(sound);
  if (effectsOff) return;
  void generated(sound).then((clip) => {
    // Animal calls have no tone, so play them as soon as they arrive.
    if (clip && !toned && !muted) void new Audio(clip).play().catch(() => {});
  });
}

/** Silences speech and the background sounds, for leaving the world. */
export function stopAllSound() {
  stopSpeaking();
  ambience.forEach((m) => m.pause());
  ambience.length = 0;
  ambienceStarted = false;
}

/** Browsers only allow looping audio after a tap, so call this from a click. */
export function startAmbience() {
  if (ambienceStarted) return;
  ambienceStarted = true;
  const loop = (url: string, volume: number) => {
    const el = new Audio(url);
    el.loop = true;
    el.volume = volume;
    ambience.push(el);
    if (!muted) void el.play().catch(() => {});
  };
  const music = fileUrl("music");
  if (music) loop(music, 0.15);
  const birds = fileUrl("village-ambient");
  if (birds) loop(birds, 0.2);
  else if (!effectsOff) void generated("ambience").then((url) => url && loop(url, 0.18));
  (["tap", "correct", "wrong", "celebrate", "door", "pop", "jump"] as const).forEach((s) => {
    if (!effectsOff && !fileUrl(s)) void generated(s);
  });
}

/** What a screen can be told about a line it asked for. */
export type SpeechEvents = {
  /** The voice has started. Loading it can take a few seconds. */
  onStart?: () => void;
  /** The whole line has been said. */
  onEnd?: () => void;
  /** Something else interrupted, so `onEnd` will not be called. */
  onCancel?: () => void;
};

/** How long a child needs for a line when there is no voice to listen to. */
const readingTime = (text: string) => 1500 + text.length * 80;
/** The longest wait for a voice to download before the browser's voice is used. */
const LOAD_LIMIT = 20_000;

type Line = {
  over: boolean;
  start: () => void;
  end: () => void;
  cancel: () => void;
  later: (wait: number, run: () => void) => void;
  every: (wait: number, run: () => void) => void;
};

/** Keeps track of one spoken line, making sure it finishes or is cancelled exactly once. */
function track(events: SpeechEvents): Line {
  const timers: number[] = [];
  let started = false;
  const close = () => {
    line.over = true;
    timers.forEach((t) => {
      window.clearTimeout(t);
      window.clearInterval(t);
    });
    if (current === line) current = null;
  };
  const line: Line = {
    over: false,
    start() {
      if (line.over || started) return;
      started = true;
      events.onStart?.();
    },
    end() {
      if (line.over) return;
      close();
      events.onEnd?.();
    },
    cancel() {
      if (line.over) return;
      close();
      // Told a moment later, because this can happen while a screen is being drawn.
      if (events.onCancel) queueMicrotask(events.onCancel);
    },
    later: (wait, run) => void timers.push(window.setTimeout(() => !line.over && run(), wait)),
    every: (wait, run) => void timers.push(window.setInterval(() => !line.over && run(), wait)),
  };
  return line;
}

/** Waits as long as reading the line would take, for when nothing can be heard. */
function silently(text: string, line: Line) {
  line.start();
  line.later(readingTime(text), line.end);
}

function browserSpeak(text: string, line: Line) {
  const speech = window.speechSynthesis;
  if (!speech) return silently(text, line);
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-US";
  utterance.rate = 0.9;
  utterance.pitch = 1.15;
  utterance.onstart = () => line.start();
  utterance.onend = () => line.end();
  utterance.onerror = () => {
    if (!line.over) silently(text, line);
  };
  speech.speak(utterance);
  // Some browsers never report the end, so also watch whether anything is still being said.
  const began = Date.now();
  line.every(400, () => {
    const waited = Date.now() - began;
    if (waited > 2000 && !speech.speaking && !speech.pending) {
      // It never made a sound: give the child time to read instead.
      if (waited < readingTime(text)) line.later(readingTime(text) - waited, line.end);
      else line.end();
    }
  });
  line.later(readingTime(text) * 3, line.end);
}

/* ---------- Moving mouths ---------- */

/** Loudness is measured this many times a second. */
const SLICES = 40;
const envelopes = new Map<string, Float32Array>();
let playingUrl: string | null = null;

/**
 * Measures how loud a voice clip is from start to end, so a character's mouth
 * can follow it. The clip is only read here; how it plays is not touched.
 */
async function measure(url: string) {
  if (envelopes.has(url) || typeof AudioContext === "undefined") return;
  try {
    const bytes = await (await fetch(url)).arrayBuffer();
    context ??= new AudioContext();
    const sound = await context.decodeAudioData(bytes);
    const samples = sound.getChannelData(0);
    const size = Math.floor(sound.sampleRate / SLICES);
    const loud = new Float32Array(Math.ceil(samples.length / size));
    let peak = 0.001;
    for (let i = 0; i < loud.length; i++) {
      let sum = 0;
      const end = Math.min(samples.length, (i + 1) * size);
      for (let k = i * size; k < end; k++) sum += samples[k] * samples[k];
      loud[i] = Math.sqrt(sum / Math.max(1, end - i * size));
      peak = Math.max(peak, loud[i]);
    }
    envelopes.set(url, loud.map((v) => Math.min(1, v / (peak * 0.7))));
  } catch {
    // Without a measurement the mouth simply moves in a talking rhythm.
  }
}

/** How wide a talking mouth should be right now, from 0 (shut) to 1. */
export function mouthOpen(): number {
  if (!current) return 0;
  const loud = playingUrl ? envelopes.get(playingUrl) : undefined;
  if (loud && playing && !playing.paused) return loud[Math.floor(playing.currentTime * SLICES)] ?? 0;
  // The browser's voice, or reading time: a rhythm like speech.
  const t = Date.now() / 1000;
  return Math.max(0, Math.sin(t * 17) * 0.6 + Math.sin(t * 7.3) * 0.4);
}

function playClip(url: string, text: string, line: Line) {
  const audio = new Audio(url);
  playing = audio;
  playingUrl = url;
  void measure(url);
  audio.onplaying = () => line.start();
  audio.onended = () => line.end();
  audio.onerror = () => {
    if (!line.over) browserSpeak(text, line);
  };
  // A safety net based on the sound's real length, in case "ended" never arrives.
  audio.onloadedmetadata = () => {
    if (Number.isFinite(audio.duration)) line.later(audio.duration * 1000 + 5000, line.end);
  };
  // The browser may refuse to play before the first tap.
  void audio.play().catch(() => {
    if (!line.over) silently(text, line);
  });
}

const clipFor = (text: string, voice: Voice) => {
  // The child's name is never sent to the voice company.
  const shared = childName ? text.replaceAll(childName, "friend") : text;
  return fetchClip(
    `say:${voice}:${guide}:${shared}`,
    () => fetch("/api/speech", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: shared, voice, guide }) }),
    () => (voiceOff = true),
  );
};

const trim = (text: string) => text.trim().slice(0, 300);

/** Fetches a line before it is needed, so it can start without a pause. */
export function prefetch(text: string, voice: Voice = "narrator") {
  const line = trim(text);
  if (!muted && !voiceOff && line) void clipFor(line, voice);
}

export function speak(text: string, voice: Voice = "narrator", events: SpeechEvents = {}) {
  spokeAt = performance.now();
  const words = trim(text);
  if (!words) return;
  stopSpeaking();
  const line = track(events);
  current = line;
  if (muted) return silently(words, line);
  const mine = turn;
  if (voiceOff) return browserSpeak(words, line);
  let handled = false;
  const use = (url: string | null) => {
    if (handled || mine !== turn || line.over) return; // something newer has been said
    handled = true;
    if (muted) silently(words, line);
    else if (url) playClip(url, words, line);
    else browserSpeak(words, line);
  };
  line.later(LOAD_LIMIT, () => use(null));
  void clipFor(words, voice).then(use);
}

export function stopSpeaking() {
  turn += 1;
  // Marked as interrupted first, so the voice's own "stopped" report is ignored.
  current?.cancel();
  playing?.pause();
  playing = null;
  playingUrl = null;
  window.speechSynthesis?.cancel();
}

/** True while a line is loading or being said. */
export const isTalking = () => current !== null;

/** True if something has just asked to speak, so a click isn't read out twice. */
export const justSpoke = () => performance.now() - spokeAt < 60;
