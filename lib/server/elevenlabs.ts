// Server only. The API key is read here and is never sent to the browser.

import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const API = "https://api.elevenlabs.io/v1";

export const apiKey = () => process.env.ELEVENLABS_API_KEY?.trim() || null;

const VOICE_ENV = {
  narrator: "ELEVENLABS_VOICE_NARRATOR",
  wizard: "ELEVENLABS_VOICE_WIZARD",
  cowboy: "ELEVENLABS_VOICE_COWBOY",
  doctor: "ELEVENLABS_VOICE_DOCTOR",
  astronaut: "ELEVENLABS_VOICE_ASTRONAUT",
} as const;

export type VoiceName = keyof typeof VOICE_ENV;
export const isVoiceName = (v: unknown): v is VoiceName => typeof v === "string" && Object.hasOwn(VOICE_ENV, v);

const readId = (name: VoiceName) => {
  const id = process.env[VOICE_ENV[name]]?.trim();
  return id && /^[A-Za-z0-9]+$/.test(id) ? id : null;
};

/**
 * The voice asked for. A buddy without its own voice uses the narrator's, and
 * without a narrator voice, the child's chosen buddy reads everything.
 */
export const voiceId = (name: VoiceName, guide: VoiceName = "narrator") => readId(name) ?? readId("narrator") ?? readId(guide);

/**
 * ElevenLabs plans only allow a few requests at once, so the others wait their
 * turn. Speech and sound effects have a place each: a child waiting for a story
 * is never stuck behind a long sound effect.
 */
const RETRIES = 4;

function lane(newestFirst: boolean) {
  let busy = false;
  const queue: (() => void)[] = [];
  return async <T,>(job: () => Promise<T>): Promise<T> => {
    if (busy) await new Promise<void>((resolve) => (newestFirst ? queue.unshift(resolve) : queue.push(resolve)));
    busy = true;
    try {
      return await job();
    } finally {
      // The place passes straight to whoever is waiting.
      const next = queue.shift();
      if (next) next();
      else busy = false;
    }
  };
}

// The newest line is the one the child is waiting to hear.
const speechLane = lane(true);
const effectLane = lane(false);

async function request(path: string, body: unknown, inTurn: ReturnType<typeof lane>): Promise<ArrayBuffer> {
  return inTurn(async () => {
    for (let attempt = 1; ; attempt++) {
      const response = await fetch(`${API}${path}`, {
        method: "POST",
        headers: { "xi-api-key": apiKey()!, "Content-Type": "application/json", Accept: "audio/mpeg" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(20_000),
      });
      if (response.ok) return response.arrayBuffer();
      const detail = (await response.text()).slice(0, 300);
      // "Too many requests" passes: wait a moment, a little longer each time.
      if (response.status === 429 && attempt < RETRIES) {
        await new Promise((resolve) => setTimeout(resolve, attempt * 700));
        continue;
      }
      // Logged for the developer; the browser only learns that it failed.
      console.error(`ElevenLabs ${response.status}: ${detail}`);
      throw new Error("elevenlabs");
    }
  });
}

export const textToSpeech = (voice: string, text: string) =>
  request(
    `/text-to-speech/${voice}?output_format=mp3_44100_128`,
    { text, model_id: process.env.ELEVENLABS_MODEL_ID?.trim() || "eleven_multilingual_v2" },
    speechLane,
  );

export const soundEffect = (text: string, seconds: number) =>
  request("/sound-generation", { text, duration_seconds: seconds, model_id: "eleven_text_to_sound_v3" }, effectLane);

/** Repeated lines are kept in memory and on disk, so each is only paid for once. */
const cache = new Map<string, Promise<ArrayBuffer>>();
const FOLDER = join(process.cwd(), ".cache", "audio");

async function fromDisk(key: string, make: () => Promise<ArrayBuffer>) {
  const model = process.env.ELEVENLABS_MODEL_ID?.trim() || "";
  const file = join(FOLDER, `${createHash("sha256").update(`${model}|${key}`).digest("hex")}.mp3`);
  try {
    const saved = await readFile(/* turbopackIgnore: true */ file);
    return new Uint8Array(saved).buffer;
  } catch {
    const audio = await make();
    // Some hosts don't allow writing files. The sound still plays.
    await mkdir(FOLDER, { recursive: true })
      .then(() => writeFile(/* turbopackIgnore: true */ file, new Uint8Array(audio)))
      .catch(() => {});
    return audio;
  }
}

export function cached(key: string, make: () => Promise<ArrayBuffer>) {
  let hit = cache.get(key);
  if (!hit) {
    hit = fromDisk(key, make);
    cache.set(key, hit);
    hit.catch(() => cache.delete(key));
    if (cache.size > 400) cache.delete(cache.keys().next().value!);
  }
  return hit;
}

/* ---------- Basic protection for the paid API ---------- */

const recent = new Map<string, number[]>();

/** Refuses other websites, and any one visitor asking too fast. Not a substitute for sign-in. */
export function refuse(request: Request): Response | null {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") return new Response("Forbidden", { status: 403 });
  const who = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const now = Date.now();
  const hits = (recent.get(who) ?? []).filter((t) => now - t < 60_000);
  hits.push(now);
  recent.set(who, hits);
  if (recent.size > 5000) recent.clear();
  return hits.length > 150 ? new Response("Too many requests", { status: 429 }) : null;
}

export const audioResponse = (audio: ArrayBuffer) =>
  new Response(audio, { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "private, max-age=86400" } });
