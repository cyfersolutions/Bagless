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

type Progress = { round: number; got: number; won: boolean };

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
  return { task: r.ask + spelled, score: `${Math.min(s.got, goal)} / ${goal}${rounds.length > 1 ? ` · Round ${s.round + 1} of ${rounds.length}` : ""}` };
};

/* ---------- Conveyor belt ---------- */

type Crate = { key: number; token: Token; x: number };

export type BeltState = Progress & {
  x: number;
  way: number;
  belt: Crate[];
  /** Things on their way into the basket. */
  flying: { key: number; token: Token; x: number; t: number }[];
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
  return {
    title,
    setting,
    intro: `${title}! ${rounds[0].ask}`,
    controls: ["← → arrow keys: walk", "Space: grab the thing in front of you"],
    start: () => ({ round: 0, got: 0, won: false, x: 0, way: 0, belt: [], flying: [], count: 0, time: 0 }),
    step(s, dt, held) {
      if (s.won) return { state: s };
      const { x, way } = walk(s.x, held, dt, -5.2, 5.2);
      const belt = s.belt.map((c) => ({ ...c, x: c.x - speed * dt })).filter((c) => c.x > BELT_TO);
      let { count } = s;
      if (!belt.length || belt[belt.length - 1].x < BELT_FROM - gap) {
        belt.push({ key: count, token: nextToken(rounds[s.round], s.got, count), x: BELT_FROM });
        count += 1;
      }
      const flying = s.flying.map((f) => ({ ...f, t: f.t + dt })).filter((f) => f.t < 0.55);
      return { state: { ...s, x, way, belt, count, flying, time: s.time + dt } };
    },
    press(s, key) {
      if (s.won || (key !== "act" && key !== "jump")) return { state: s };
      const near = s.belt.filter((c) => Math.abs(c.x - s.x) < reach).sort((a, b) => Math.abs(a.x - s.x) - Math.abs(b.x - s.x))[0];
      if (!near) return { state: s, sound: "tap" };
      const r = rounds[s.round];
      if (!isGood(r, s.got, near.token)) return miss(s, near.token, r, s.got);
      const state = { ...s, belt: s.belt.filter((c) => c !== near), flying: [...s.flying, { key: near.key, token: near.token, x: near.x, t: 0 }] };
      return collect(rounds, state, near.token, empty);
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
      things.push({ type: "pad", id: "reach", live: true, at: [s.x, 0, big ? 1.7 : 0.62], size: [reach * 1.7, 0.5], colour: "#ffe45c" });
      for (const c of s.belt) things.push(crate(c.token.show, { id: `box-${s.round}-${c.key}`, live: true, at: [c.x, BELT_TOP, -0.35], turn: 0, ring: Math.abs(c.x - s.x) < reach ? "pick" : undefined }));
      for (const f of s.flying) {
        const p = f.t / 0.55;
        things.push(crate(f.token.show, { id: `fly-${f.key}`, live: true, at: [f.x + (s.x - f.x) * p, BELT_TOP + Math.sin(p * Math.PI) * 1.8, -0.35 + 1.9 * p], turn: 0 }));
      }
      const hero: Hero = { x: s.x, y: 0, z: big ? 3.3 : 1.55, turn: facing(s.way, s.won ? 0 : Math.PI), clip: s.won ? "happy" : s.way ? "walk" : "idle" };
      return { things, width: 12.4, focus: 0, lookAt: big ? 1.35 : 0.9, hero };
    },
    hud: (s) => ({ ...roundHud(rounds, s), act: "Grab" }),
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

type Balloon = { key: number; token: Token; x: number; y: number; colour: string };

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
};

const LANES = [-4.4, -2.2, 0, 2.2, 4.4];
const BIG_LANES = [-4.2, -1.4, 1.4, 4.2];
const TOP = 5;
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
    controls: ["← → arrow keys: walk", "Space: throw a star up at a balloon"],
    start: () => ({ round: 0, got: 0, won: false, x: 0, way: 0, balloons: [], stars: [], burst: [], count: 0, shots: 0, wait: 0, throwing: 0 }),
    step(s, dt, held) {
      if (s.won) return { state: s };
      const { x, way } = walk(s.x, held, dt, -4.8, 4.8);
      // KG's big balloons leave sooner, before they slip behind the big heading.
      let balloons = s.balloons.map((b) => ({ ...b, y: b.y + speed * dt })).filter((b) => b.y < (big ? 4.1 : TOP));
      let { count } = s;
      let wait = s.wait - dt;
      if (wait <= 0) {
        // A lane with no balloon near the bottom, so they never sit on top of each other.
        const free = lanes.filter((lane) => balloons.every((b) => b.x !== lane || b.y > (big ? 3.2 : 1.6)));
        if (free.length) {
          const lane = free[Math.floor(chance(count + 5) * free.length)];
          const token = nextToken(rounds[s.round], s.got, count);
          const colour = options.colourOf?.(token.name) ?? COLOURS[count % COLOURS.length];
          balloons.push({ key: count, token, x: lane, y: 0.7, colour });
          count += 1;
          wait = big ? 1.6 : 1.15;
        }
      }
      let next: PopState = { ...s, x, way, count, wait, balloons, throwing: Math.max(0, s.throwing - dt), burst: s.burst.map((b) => ({ ...b, t: b.t - dt })).filter((b) => b.t > 0) };
      let beat: Beat<PopState> | null = null;
      const stars: PopState["stars"] = [];
      for (const star of s.stars) {
        const moved = { ...star, y: star.y + 8.5 * dt };
        const hit = balloons.find((b) => Math.abs(b.x - moved.x) < near && Math.abs(b.y + 0.45 - moved.y) < tallness);
        if (!hit) {
          if (moved.y < TOP + 1) stars.push(moved);
          continue;
        }
        balloons = balloons.filter((b) => b !== hit);
        next = { ...next, balloons, burst: [...next.burst, { key: hit.key, x: hit.x, y: hit.y, t: 0.45 }] };
        const r = rounds[next.round];
        beat = isGood(r, next.got, hit.token) ? collect(rounds, next, hit.token, empty) : miss(next, hit.token, r, next.got);
        next = beat.state;
        // A new round clears the sky, so later stars have nothing to hit.
        if (next.round !== s.round) return { ...beat, state: next };
      }
      next = { ...next, stars };
      return beat ? { ...beat, state: next, sound: beat.sound === "correct" ? "pop" : beat.sound } : { state: next };
    },
    press(s, key) {
      if (s.won || (key !== "act" && key !== "jump")) return { state: s };
      if (s.stars.length >= 2) return { state: s };
      return { state: { ...s, stars: [...s.stars, { key: s.shots, x: s.x, y: 1.9 }], shots: s.shots + 1, throwing: 0.3 }, sound: "jump" };
    },
    view(s) {
      const things: Thing[] = [];
      for (const b of s.balloons) {
        const text = "text" in b.token.show ? b.token.show.text : undefined;
        things.push({ type: "balloon", id: `balloon-${s.round}-${b.key}`, live: true, at: [b.x, b.y, -0.4], colour: b.colour, text, big });
      }
      for (const star of s.stars) things.push({ type: "star", id: `star-${star.key}`, live: true, at: [star.x, star.y, -0.4] });
      for (const b of s.burst) things.push({ type: "fx", id: `burst-${b.key}`, at: [b.x, b.y, -0.4], fx: "frost" });
      things.push({ type: "pad", id: "aim", live: true, at: [s.x, 0, 0.3], size: [1.2, 1.2], colour: "#ffe45c", round: true });
      const hero: Hero = { x: s.x, y: 0, z: 0.5, turn: facing(s.way, s.throwing || s.won ? 0 : Math.PI), clip: s.won ? "happy" : s.way ? "walk" : "idle" };
      return { things, width: big ? 11.8 : 11.4, focus: 0, lookAt: big ? 2.85 : 2.2, hero };
    },
    hud: (s) => ({ ...roundHud(rounds, s), act: "Throw star" }),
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
