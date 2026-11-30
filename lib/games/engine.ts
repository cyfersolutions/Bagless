// Games played with the keyboard or the on-screen buttons. Like the activities,
// they have no 3D or React in them: a game moves on in small steps and says
// what should be in the scene, so it can be tested with a pretend player.

import type { Setting, Show, Thing } from "../activities/engine";
import { thingFor } from "../activities/engine";
import type { Sound } from "../audio";

/** Which movement keys are held down. */
export type Held = { left: boolean; right: boolean };

/** "act" grabs or throws, "jump" jumps, and the numbers answer a question. */
export type Press = "act" | "jump" | "1" | "2" | "3";

export type Hero = { x: number; y: number; z: number; turn: number; clip: "idle" | "walk" | "run" | "jump" | "happy" };

export type GameView = {
  things: Thing[];
  /** How wide a view is needed, and where along the x axis it is centred. */
  width: number;
  focus: number;
  /** How high the camera looks. */
  lookAt: number;
  hero: Hero;
};

export type Hud = {
  /** What to do right now. */
  task: string;
  score: string;
  /** Collected so far, and how many are needed. KG shows these as big stars instead of numbers. */
  stars?: { got: number; goal: number };
  /** The words on the action button, if there is one. */
  act?: string;
  jump?: boolean;
  /** A question waiting for an answer. */
  question?: { story: string; ask: string; choices: string[] };
};

export type Beat<S> = { state: S; say?: string; sound?: Sound };

export type MiniGame<S> = {
  title: string;
  setting: Setting;
  /** Read out before the game starts. */
  intro: string;
  /** How to play, shown before the game starts. */
  controls: string[];
  start: () => S;
  step: (s: S, dt: number, held: Held) => Beat<S>;
  press: (s: S, key: Press) => Beat<S>;
  /** Games for the youngest children are played by tapping things. Tapping sends the thing's `tap` command here. */
  tapOnly?: boolean;
  tap?: (s: S, command: string) => Beat<S>;
  view: (s: S, tall: boolean) => GameView;
  hud: (s: S) => Hud;
  won: (s: S) => boolean;
  /** A pretend player, used by the tests to finish the game. */
  bot: (s: S) => { held: Held; press?: Press };
};

// Each game keeps its own kind of state.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyGame = MiniGame<any>;

export const STILL: Held = { left: false, right: false };

/** Repeatable "random" numbers kept in the game's state, so a replayed step gives the same result. */
export const chance = (seed: number) => {
  const v = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};

export const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

const SPEED = 4.4;
/** How fast the buddy hurries to something that was tapped. */
const TAP_SPEED = 8;

/** Moves the hero left or right and picks the animation to match. */
function walk(x: number, held: Held, dt: number, low: number, high: number) {
  const way = (held.right ? 1 : 0) - (held.left ? 1 : 0);
  return { x: clamp(x + way * SPEED * dt, low, high), way };
}

const facing = (way: number, rest: number) => (way ? way * (Math.PI / 2) : rest);

/* ---------- Rounds shared by the belt and balloon games ---------- */

export type Token = {
  /** What it is called, and said aloud when picked. */
  name: string;
  show: Show;
};

export type Round = {
  /** What to collect, as a spoken sentence. */
  ask: string;
  /** Things that should be collected, and things that should be left. */
  good: Token[];
  other: Token[];
  /** How many to collect. */
  goal: number;
  /** The good things must be collected in this order, as when spelling a word. */
  ordered?: boolean;
};

/** `cheer` and `oops` count down while the buddy celebrates or shakes its head. `idle` is how long the child has gone without a catch. */
type Progress = { round: number; got: number; won: boolean; cheer: number; oops: number; idle: number };

const CHEER = 2.2;
const OOPS = 0.8;
/** A child who has waited this long gets a hint. */
const HINT_AFTER = 7;

/** Makes the buddy react to what just happened, and starts the wait for a hint again. */
function reacted<S extends Progress>(beat: Beat<S>): Beat<S> {
  if (beat.sound === "wrong") return { ...beat, state: { ...beat.state, oops: OOPS, cheer: 0, idle: 0 } };
  if (beat.sound === "correct" || beat.sound === "pop" || beat.sound === "celebrate") return { ...beat, state: { ...beat.state, cheer: CHEER, oops: 0, idle: 0 } };
  return beat;
}

/** Counts the timers down. */
const tick = <S extends Progress>(s: S, dt: number): S => ({ ...s, cheer: Math.max(0, s.cheer - dt), oops: Math.max(0, s.oops - dt), idle: s.idle + dt });

/** The buddy's pose: celebrating, shaking its head, or as the game says. */
function pose(s: Progress, way: number, rest: number): Pick<Hero, "turn" | "clip"> {
  if (s.won) return { turn: 0, clip: "happy" };
  if (way) return { turn: facing(way, rest), clip: "walk" };
  if (s.cheer > 0) return { turn: rest, clip: "happy" };
  if (s.oops > 0) return { turn: Math.PI + Math.sin(s.oops * 38) * 0.7, clip: "idle" };
  return { turn: facing(way, rest), clip: way ? "walk" : "idle" };
}

const wanted = (r: Round, got: number) => (r.ordered ? r.good[got].name : null);

const isGood = (r: Round, got: number, token: Token) => (r.ordered ? token.name === wanted(r, got) : r.good.some((g) => g.name === token.name));

/** Chooses what appears next. About every other one is wanted, so nobody waits long. */
function nextToken(r: Round, got: number, count: number): Token {
  const goodTurn = count % 2 === 0 || chance(count * 3.3) < 0.15;
  if (goodTurn) return r.ordered ? r.good[got] : r.good[Math.floor(chance(count + 11) * r.good.length)];
  const pool = r.ordered ? [...r.other, ...r.good.slice(got + 1)] : r.other;
  return pool[Math.floor(chance(count + 29) * pool.length)];
}

/** Counts a catch, and moves to the next round when this one is full. */
function collect<S extends Progress>(rounds: Round[], s: S, token: Token, reset: (s: S) => S): Beat<S> {
  const r = rounds[s.round];
  const got = s.got + 1;
  const goal = r.ordered ? r.good.length : r.goal;
  if (got < goal) return { state: { ...s, got }, say: token.name, sound: "correct" };
  if (s.round === rounds.length - 1) return { state: { ...s, got, won: true }, say: "You did it! You won the game!", sound: "celebrate" };
  return { state: reset({ ...s, round: s.round + 1, got: 0 }), say: `${token.name}! Great! Next: ${rounds[s.round + 1].ask}`, sound: "celebrate" };
}

const miss = <S>(state: S, token: Token, r: Round, got: number): Beat<S> => ({
  state,
  say: r.ordered ? `That is ${token.name}. We need ${wanted(r, got)}.` : `That is ${token.name}. Try again!`,
  sound: "wrong",
});

const roundHud = (rounds: Round[], s: Progress) => {
  const r = rounds[s.round];
  const goal = r.ordered ? r.good.length : r.goal;
  const spelled = r.ordered ? `  ${r.good.map((g, i) => (i < s.got ? g.name : "_")).join(" ")}` : "";
  return { task: r.ask + spelled, stars: r.ordered ? undefined : { got: Math.min(s.got, goal), goal }, score: `${Math.min(s.got, goal)} / ${goal}${rounds.length > 1 ? ` · Round ${s.round + 1} of ${rounds.length}` : ""}` };
};

/* ---------- Conveyor belt ---------- */

type Crate = { key: number; token: Token; x: number };

export type BeltState = Progress & {
  x: number;
  way: number;
  belt: Crate[];
  /** Where the buddy is walking to after a tap, if anywhere. */
  aim: number | null;
  /** Things on their way into the basket, and where along the belt the buddy stands to catch them. */
  flying: { key: number; token: Token; x: number; to: number; t: number }[];
  count: number;
  time: number;
};

const BELT_FROM = 6.4;
const BELT_TO = -6.4;
const GAP = 2.3;
const REACH = 0.95;
const BELT_TOP = 0.78;
/** The card size in KG, where letters and numbers are about three times larger. */
const BIG_CARD = 1.85;

export function conveyor(title: string, rounds: Round[], speed: number, setting: Setting = "market", big = false): MiniGame<BeltState> {
  // Big cards are spread further apart and can be grabbed from a little further away.
  const gap = big ? 3.1 : GAP;
  const reach = big ? 1.2 : REACH;
  /** A thing on the belt, enlarged if it carries writing. */
  const crate = (show: Show, base: Parameters<typeof thingFor>[1]): Thing => {
    const made = thingFor(show, base);
    return big && made.type === "board" ? { ...made, width: BIG_CARD, big } : made;
  };
  const empty = (s: BeltState): BeltState => ({ ...s, belt: [] });
  /** Picks up one crate: it is counted if it is wanted, and the child is told if it is not. */
  const grab = (s: BeltState, near: Crate, to = s.x): Beat<BeltState> => {
    const r = rounds[s.round];
    if (!isGood(r, s.got, near.token)) return reacted(miss(s, near.token, r, s.got));
    const state = { ...s, belt: s.belt.filter((c) => c !== near), flying: [...s.flying, { key: near.key, token: near.token, x: near.x, to, t: 0 }] };
    return reacted(collect(rounds, state, near.token, empty));
  };
  return {
    title,
    setting,
    intro: `${title}! ${rounds[0].ask}`,
    controls: big ? ["Tap the right one on the belt!"] : ["← → arrow keys: walk", "Space: grab the thing in front of you"],
    tapOnly: big,
    start: () => ({ round: 0, got: 0, won: false, cheer: 0, oops: 0, idle: 0, x: 0, way: 0, aim: null, belt: [], flying: [], count: 0, time: 0 }),
    step(s, dt, held) {
      if (s.won) return { state: s };
      let { x, way } = walk(s.x, held, dt, -5.2, 5.2);
      let aim = s.aim;
      // After a tap the buddy hurries to the crate that was tapped. Keys and buttons take over again once it arrives.
      if (aim !== null) {
        const gap = aim - s.x;
        const move = Math.min(Math.abs(gap), TAP_SPEED * dt);
        x = s.x + Math.sign(gap) * move;
        way = move > 0 ? Math.sign(gap) : 0;
        if (Math.abs(gap) <= move) aim = null;
      }
      const belt = s.belt.map((c) => ({ ...c, x: c.x - speed * dt })).filter((c) => c.x > BELT_TO);
      let { count } = s;
      if (!belt.length || belt[belt.length - 1].x < BELT_FROM - gap) {
        belt.push({ key: count, token: nextToken(rounds[s.round], s.got, count), x: BELT_FROM });
        count += 1;
      }
      const flying = s.flying.map((f) => ({ ...f, t: f.t + dt })).filter((f) => f.t < 0.55);
      return { state: { ...tick(s, dt), x, way, aim, belt, count, flying, time: s.time + dt } };
    },
    press(s, key) {
      if (s.won || (key !== "act" && key !== "jump")) return { state: s };
      const near = s.belt.filter((c) => Math.abs(c.x - s.x) < reach).sort((a, b) => Math.abs(a.x - s.x) - Math.abs(b.x - s.x))[0];
      if (!near) return { state: s, sound: "tap" };
      return grab(s, near);
    },
    tap(s, command) {
      const crate = command.startsWith("grab:") ? s.belt.find((c) => c.key === Number(command.slice(5))) : undefined;
      if (s.won || !crate) return { state: s };
      // The buddy walks to the crate, then catches it there.
      const to = clamp(crate.x, -5.2, 5.2);
      const beat = grab(s, crate, to);
      return { ...beat, state: { ...beat.state, aim: to } };
    },
    view(s) {
      const things: Thing[] = [
        { type: "block", id: "belt-base", at: [0, 0.4, -0.35], size: [13.4, 0.55, 1.5], colour: "#4a5568" },
        { type: "block", id: "belt-top", at: [0, 0.7, -0.35], size: [13.2, 0.1, 1.3], colour: "#2d3748" },
      ];
      // Stripes slide along to show which way the belt is moving.
      for (let i = 0; i < 17; i++) {
        const x = BELT_FROM - ((s.time * speed + i * 0.78) % 13);
        things.push({ type: "block", id: `stripe-${i}-${Math.floor((s.time * speed + i * 0.78) / 13)}`, live: true, at: [x, 0.757, -0.35], size: [0.16, 0.02, 1.28], colour: "#ffd24d" });
      }
      for (const x of [-6.7, -3.35, 0, 3.35, 6.7]) things.push({ type: "block", id: `leg-${x}`, at: [x, 0.12, -0.35], size: [0.3, 0.3, 1.2], colour: "#2d3748" });
      // The place the hero can reach.
      // Tapping needs no reach, so there is no pad and no ring.
      if (!big) things.push({ type: "pad", id: "reach", live: true, at: [s.x, 0, 0.62], size: [reach * 1.7, 0.5], colour: "#ffe45c" });
      // After a wait, a wanted crate glows to show the child what to tap.
      const hint = big && s.idle > HINT_AFTER ? s.belt.filter((c) => isGood(rounds[s.round], s.got, c.token) && c.x > -4.5 && c.x < 5.4).sort((a, b) => a.x - b.x)[0] : undefined;
      for (const c of s.belt) things.push(crate(c.token.show, { id: `box-${s.round}-${c.key}`, live: true, at: [c.x, BELT_TOP, -0.35], turn: 0, tap: big ? `grab:${c.key}` : undefined, ring: c === hint || (!big && Math.abs(c.x - s.x) < reach) ? "pick" : undefined }));
      for (const f of s.flying) {
        const p = f.t / 0.55;
        things.push(crate(f.token.show, { id: `fly-${f.key}`, live: true, at: [f.x + (f.to - f.x) * p, BELT_TOP + Math.sin(p * Math.PI) * 1.8, -0.35 + 1.9 * p], turn: 0 }));
      }
      const hero: Hero = { x: s.x, y: 0, z: big ? 3.3 : 1.55, ...pose(s, s.way, Math.PI) };
      return { things, width: 12.4, focus: 0, lookAt: big ? 1.35 : 0.9, hero };
    },
    hud: (s) => ({ ...roundHud(rounds, s), act: big ? undefined : "Grab" }),
    won: (s) => s.won,
    bot(s) {
      const r = rounds[s.round];
      // Head for the nearest wanted thing still coming along the belt.
      const target = s.belt.filter((c) => isGood(r, s.got, c.token) && c.x > -5 && c.x < 5.4).sort((a, b) => a.x - b.x)[0];
      if (!target) return { held: STILL };
      const away = target.x - s.x;
      if (Math.abs(away) < reach * 0.55) return { held: STILL, press: "act" };
      return { held: { left: away < 0, right: away > 0 } };
    },
  };
}

/* ---------- Balloon pop ---------- */

/** `hit` marks a balloon a star is already flying to: it can no longer be tapped. */
type Balloon = { key: number; token: Token; x: number; y: number; colour: string; hit?: boolean };

export type PopState = Progress & {
  x: number;
  way: number;
  balloons: Balloon[];
  stars: { key: number; x: number; y: number }[];
  /** Where something just popped, and for how long it still shows. */
  burst: { key: number; x: number; y: number; t: number }[];
  count: number;
  shots: number;
  wait: number;
  /** Time left showing the throwing pose. */
  throwing: number;
  /** Stars thrown at a tapped balloon. The balloon pops when the star arrives. */
  volley: { key: number; from: [number, number]; to: [number, number]; t: number }[];
};

const LANES = [-4.4, -2.2, 0, 2.2, 4.4];
const BIG_LANES = [-4.2, -1.4, 1.4, 4.2];
const TOP = 5.4;
/** KG's big balloons leave sooner, before they slip behind the big heading. */
const BIG_TOP = 4.8;
/** Balloons appear about head height or above, so they don't cover the buddy. */
const BALLOON_START = 1.6;
/**
 * Balloons float behind the buddy. Things farther away look closer to the
 * middle, so their places are spread by this much to line up with the buddy's.
 */
const BALLOON_Z = -1.4;
const SPREAD = 1.14;
const HERO_Z = 0.5;
/** How long a star takes to reach a tapped balloon. */
const VOLLEY = 0.7;
const COLOURS = ["#ff5a6e", "#3ba9ff", "#4cc36b", "#ffc83d", "#9b5be0", "#ff8a3d"];

export function popping(title: string, rounds: Round[], speed: number, options: { setting?: Setting; /** Large balloons and writing, for KG. */ big?: boolean; /** Balloons are coloured to match what they are called. */ colourOf?: (name: string) => string } = {}): MiniGame<PopState> {
  const big = !!options.big;
  const lanes = big ? BIG_LANES : LANES;
  /** How near a star must pass, sideways and up or down. */
  const [near, tallness] = big ? [1.1, 0.9] : [0.75, 0.6];
  const empty = (s: PopState): PopState => ({ ...s, balloons: [], stars: [] });
  return {
    title,
    setting: options.setting ?? "garden",
    intro: `${title}! ${rounds[0].ask}`,
    controls: big ? ["Tap the right balloon to pop it!"] : ["← → arrow keys: walk", "Space: throw a star up at a balloon"],
    tapOnly: big,
    start: () => ({ round: 0, got: 0, won: false, cheer: 0, oops: 0, idle: 0, x: 0, way: 0, balloons: [], stars: [], burst: [], count: 0, shots: 0, wait: 0, throwing: 0, volley: [] }),
    step(s, dt, held) {
      if (s.won) return { state: s };
      const { x, way } = walk(s.x, held, dt, -4.8, 4.8);
      let balloons = s.balloons.map((b) => ({ ...b, y: b.y + speed * dt })).filter((b) => b.y < (big ? BIG_TOP : TOP));
      let { count } = s;
      let wait = s.wait - dt;
      if (wait <= 0) {
        // A lane with no balloon near the bottom, so they never sit on top of each other.
        const free = lanes.filter((lane) => balloons.every((b) => b.x !== lane || b.y > BALLOON_START + (big ? 2.4 : 1)));
        if (free.length) {
          const lane = free[Math.floor(chance(count + 5) * free.length)];
          const token = nextToken(rounds[s.round], s.got, count);
          const colour = options.colourOf?.(token.name) ?? COLOURS[count % COLOURS.length];
          balloons.push({ key: count, token, x: lane, y: BALLOON_START, colour });
          count += 1;
          wait = big ? 1.6 : 1.15;
        }
      }
      // Thrown stars that have arrived pop their balloon.
      const landed = s.volley.filter((v) => v.t + dt >= VOLLEY);
      const burst = [...s.burst, ...landed.map((v) => ({ key: v.key, x: v.to[0], y: v.to[1], t: 0.45 }))];
      if (landed.length) balloons = balloons.filter((b) => !landed.some((v) => v.key === b.key));
      let next: PopState = { ...tick(s, dt), x, way, volley: s.volley.filter((v) => v.t + dt < VOLLEY).map((v) => ({ ...v, t: v.t + dt })), count, wait, balloons, throwing: Math.max(0, s.throwing - dt), burst: burst.map((b) => ({ ...b, t: b.t - dt })).filter((b) => b.t > 0) };
      let beat: Beat<PopState> | null = null;
      const stars: PopState["stars"] = [];
      for (const star of s.stars) {
        const moved = { ...star, y: star.y + 8.5 * dt };
        const hit = balloons.find((b) => !b.hit && Math.abs(b.x - moved.x) < near && Math.abs(b.y + 0.45 - moved.y) < tallness);
        if (!hit) {
          if (moved.y < TOP + 1) stars.push(moved);
          continue;
        }
        balloons = balloons.filter((b) => b !== hit);
        next = { ...next, balloons, burst: [...next.burst, { key: hit.key, x: hit.x, y: hit.y, t: 0.45 }] };
        const r = rounds[next.round];
        beat = isGood(r, next.got, hit.token) ? collect(rounds, next, hit.token, empty) : miss(next, hit.token, r, next.got);
        beat = reacted(beat);
        next = beat.state;
        // A new round clears the sky, so later stars have nothing to hit.
        if (next.round !== s.round) return { ...beat, state: next };
      }
      next = { ...next, stars };
      return beat ? { ...beat, state: next, sound: beat.sound === "correct" ? "pop" : beat.sound } : { state: next };
    },
    tap(s, command) {
      const balloon = command.startsWith("pop:") ? s.balloons.find((b) => b.key === Number(command.slice(4)) && !b.hit) : undefined;
      if (s.won || !balloon) return { state: s };
      // The answer counts at once. The buddy throws a star, and the balloon pops when it arrives.
      const throwStar = { key: balloon.key, from: [s.x, 1.9] as [number, number], to: [balloon.x, balloon.y + 0.45] as [number, number], t: 0 };
      const next: PopState = { ...s, throwing: VOLLEY, balloons: s.balloons.map((b) => (b === balloon ? { ...b, hit: true } : b)), volley: [...s.volley, throwStar] };
      const r = rounds[s.round];
      const beat = isGood(r, s.got, balloon.token) ? collect(rounds, next, balloon.token, empty) : miss(next, balloon.token, r, next.got);
      return reacted({ ...beat, sound: beat.sound === "correct" ? "pop" : beat.sound });
    },
    press(s, key) {
      if (s.won || (key !== "act" && key !== "jump")) return { state: s };
      if (s.stars.length >= 2) return { state: s };
      return { state: { ...s, stars: [...s.stars, { key: s.shots, x: s.x, y: 1.9 }], shots: s.shots + 1, throwing: 0.3 }, sound: "jump" };
    },
    view(s) {
      const things: Thing[] = [];
      const wantedNow = big && s.idle > HINT_AFTER ? s.balloons.filter((b) => !b.hit && isGood(rounds[s.round], s.got, b.token) && b.y < 3.4).sort((a, b) => b.y - a.y)[0] : undefined;
      for (const b of s.balloons) {
        const text = "text" in b.token.show ? b.token.show.text : undefined;
        things.push({ type: "balloon", id: `balloon-${s.round}-${b.key}`, live: true, at: [b.x * SPREAD, b.y, BALLOON_Z], colour: b.colour, text, big, tap: big && !b.hit ? `pop:${b.key}` : undefined, ring: b === wantedNow ? "pick" : undefined });
      }
      /** A star starts beside the buddy and travels back to the balloons as it rises. */
      const flight = (x: number, y: number): [number, number, number] => {
        const p = clamp((y - 1.9) / 1.6, 0, 1);
        return [x * (1 + (SPREAD - 1) * p), y, HERO_Z + (BALLOON_Z - HERO_Z) * p];
      };
      for (const star of s.stars) things.push({ type: "star", id: `star-${star.key}`, live: true, at: flight(star.x, star.y) });
      for (const v of s.volley) {
        const p = Math.min(1, v.t / VOLLEY);
        const from: [number, number, number] = [v.from[0], v.from[1], HERO_Z];
        const to: [number, number, number] = [v.to[0] * SPREAD, v.to[1], BALLOON_Z];
        things.push({ type: "star", id: `volley-${v.key}`, live: true, at: [from[0] + (to[0] - from[0]) * p, from[1] + (to[1] - from[1]) * p, from[2] + (to[2] - from[2]) * p] });
      }
      for (const b of s.burst) things.push({ type: "fx", id: `burst-${b.key}`, at: [b.x * SPREAD, b.y, BALLOON_Z], fx: "frost" });
      if (!big) things.push({ type: "pad", id: "aim", live: true, at: [s.x, 0, 0.3], size: [1.2, 1.2], colour: "#ffe45c", round: true });
      const hero: Hero = { x: s.x, y: 0, z: HERO_Z, ...pose(s, s.way, s.throwing ? 0 : Math.PI) };
      // A wider view stands the camera farther back from everything.
      return { things, width: big ? 14.4 : 13.8, focus: 0, lookAt: big ? 2.95 : 2.55, hero };
    },
    hud: (s) => ({ ...roundHud(rounds, s), act: big ? undefined : "Throw star" }),
    won: (s) => s.won,
    bot(s) {
      const r = rounds[s.round];
      const target = s.balloons.filter((b) => isGood(r, s.got, b.token) && b.y < 3.4).sort((a, b) => b.y - a.y)[0];
      if (!target) return { held: STILL };
      const away = target.x - s.x;
      if (Math.abs(away) > 0.35) return { held: { left: away < 0, right: away > 0 } };
      // Only throw when nothing unwanted is in the way.
      const blocked = s.balloons.some((b) => b !== target && Math.abs(b.x - s.x) < near && b.y < target.y);
      return { held: STILL, press: !blocked && !s.stars.length ? "act" : undefined };
    },
  };
}
