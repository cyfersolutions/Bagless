// A cart rolls down a ramp and along a track. A taller ramp sends it further, and
// a rougher surface stops it sooner. With friction slowing it evenly, the
// distance is in proportion to the ramp's height divided by the roughness.

import type { Activity, Mission, Predict, Thing } from "./engine";
import { notYet, split, tapped } from "./engine";
import { kit } from "./props";

export const SURFACES = [
  { id: "ice", name: "Ice", rough: 0.1, colour: "#c9ecff" },
  { id: "wood", name: "Wood", rough: 0.2, colour: "#c28b55" },
  { id: "carpet", name: "Carpet", rough: 0.4, colour: "#c0455b" },
  { id: "sand", name: "Sand", rough: 0.8, colour: "#ead08c" },
];

export const surfaceById = (id: string) => SURFACES.find((s) => s.id === id) ?? SURFACES[1];

/** How far the cart rolls, in metres. */
export const rollDistance = (surface: string, height: number) => Math.round((60 * height) / (surfaceById(surface).rough * 100) * 100) / 100;

const ROLL_SECONDS = 2.6;
const RAMP_SECONDS = 0.5;
/** Scene units for one metre. */
const METRE = 0.42;
const START_X = -3.6;

export type Run = { surface: string; height: number; distance: number };

export type Track = {
  round: number;
  surface: string;
  height: number;
  /** Seconds since the cart was let go, or null when it isn't moving. */
  time: number | null;
  /** Where the cart has come to rest. Null while it waits at the top of the ramp. */
  rest: number | null;
  runs: Run[];
};

export type ForceRound = {
  id: string;
  title: string;
  task: string;
  predict?: Predict;
  learned: string;
  hint: string;
  /** A parking zone, in metres. */
  target?: [number, number];
  done: (runs: Run[]) => boolean;
  solve: string[];
};

/** True when some runs share one thing and differ in at least three of another. */
export const fairTests = (runs: Run[], same: "surface" | "height", differ: "surface" | "height") =>
  runs.some((run) => new Set(runs.filter((r) => r[same] === run[same]).map((r) => r[differ])).size >= 3);

export function rolling(rounds: ForceRound[]): Activity<Track> {
  const fresh = (round: number): Track => ({ round, surface: "wood", height: 1, time: null, rest: null, runs: [] });
  const missions: Mission<Track>[] = rounds.map((r, index) => ({
    id: r.id,
    title: r.title,
    task: r.task,
    predict: r.predict,
    learned: r.learned,
    setup: () => fresh(index),
    done: (s) => s.round === index && r.done(s.runs),
    hint: () => r.hint,
    solve: r.solve,
  }));
  return {
    setting: "farm",
    start: fresh(0),
    missions,
    act(s, command) {
      const [verb, value] = split(command);
      if (s.time !== null) return notYet(s, "Wait for the cart to stop.");
      if (verb === "height") return tapped({ ...s, height: Number(value), rest: null }, `Ramp height ${value}.`);
      if (verb === "surface") return tapped({ ...s, surface: value, rest: null }, `${surfaceById(value).name} track.`);
      if (verb === "release") return { state: { ...s, time: 0, rest: null }, say: "Off it goes!", sound: "tap" };
      if (verb === "clear") return tapped(fresh(s.round));
      return { state: s };
    },
    step(s, dt) {
      if (s.time === null) return s;
      const time = s.time + dt;
      if (time < RAMP_SECONDS + ROLL_SECONDS) return { ...s, time };
      const distance = rollDistance(s.surface, s.height);
      return { ...s, time: null, rest: distance, runs: [...s.runs, { surface: s.surface, height: s.height, distance }] };
    },
    view(s, tall) {
      const top = s.height * 0.45;
      const length = Math.hypot(2, top);
      const things: Thing[] = [
        { type: "block", id: "ramp", at: [START_X - 1, top / 2 + 0.03, 0.4], size: [length, 0.1, 1.2], colour: "#8a5a32", tilt: -Math.atan(top / 2) },
        { type: "block", id: "ramp-leg", at: [START_X - 1.95, top / 2, 0.4], size: [0.16, top, 1], colour: "#5d3b1f" },
        { type: "pad", id: "track", at: [START_X + 9 * METRE, 0, 0.4], size: [18 * METRE, 1.5], colour: surfaceById(s.surface).colour },
      ];
      for (let m = 0; m <= 18; m += 3) {
        // Narrow screens have room for every other distance sign only.
        const signed = !tall || m % 6 === 0;
        things.push({ type: "block", id: `tick-${m}`, at: [START_X + m * METRE, 0.04, 0.4], size: [0.05, 0.05, 1.5], colour: "#3b2a18" });
        if (signed) things.push({ type: "board", id: `mark-${m}`, at: [START_X + m * METRE, 0.45, -1.1], text: `${m} m`, width: 0.85 });
      }
      const target = rounds[s.round].target;
      if (target) {
        const [from, to] = target;
        things.push({ type: "pad", id: "target", at: [START_X + ((from + to) / 2) * METRE, 0.06, 0.4], size: [(to - from) * METRE, 1.5], colour: "#3fbf5f", label: "Parking zone" });
      }
      // The cart: waiting at the top, running down, slowing along the track, or parked.
      let x = START_X - 1.75;
      let y = top * 0.88 + 0.08;
      if (s.time !== null && s.time < RAMP_SECONDS) {
        const p = (s.time / RAMP_SECONDS) ** 2;
        x += 1.75 * p;
        y -= (y - 0.08) * p;
      } else if (s.time !== null) {
        const p = Math.min(1, (s.time - RAMP_SECONDS) / ROLL_SECONDS);
        x = START_X + rollDistance(s.surface, s.height) * (1 - (1 - p) ** 2) * METRE;
        y = 0.08;
      } else if (s.rest !== null) {
        x = START_X + s.rest * METRE;
        y = 0.08;
      }
      things.push({ type: "model", id: "cart", live: true, at: [x, y, 0.4], model: { ...kit("cart", 0.75, 0.95), turn: Math.PI / 2 }, tap: "release" });
      return { things, width: 11.4 };
    },
    buttons: (s) => [
      ...[1, 2, 3].map((h) => ({ id: `height:${h}`, label: `Ramp ${h}`, on: s.height === h })),
      ...SURFACES.map((f) => ({ id: `surface:${f.id}`, label: f.name, on: s.surface === f.id })),
      { id: "release", label: "Let go!", main: true },
    ],
    readout(s) {
      const recent = s.runs.slice(-3).map((r) => `${surfaceById(r.surface).name}, ramp ${r.height}: ${r.distance} m`);
      return recent.length ? ["Your results", ...recent] : ["No results yet"];
    },
  };
}
