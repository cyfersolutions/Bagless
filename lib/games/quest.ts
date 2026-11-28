// The hurdle adventure: the buddy travels along a path through a story. Small
// logs must be jumped, and each big obstacle can only be passed by choosing
// the right thing to do.

import type { Setting, Thing } from "../activities/engine";
import { eat, old, wild } from "../activities/props";
import type { Beat, Hero, MiniGame } from "./engine";
import { STILL, clamp } from "./engine";

export type Block = "river" | "icewall" | "puddle" | "chasm" | "icehill" | "gate" | "germs";

export type Obstacle = {
  kind: Block;
  /** What is happening, told as a story. */
  story: string;
  ask: string;
  choices: [string, string, string];
  /** Which choice works, 0 to 2. */
  answer: number;
  /** What each wrong choice would do. The right one's entry is what happens. */
  results: [string, string, string];
};

export type Quest = {
  title: string;
  setting: Setting;
  intro: string;
  ending: string;
  obstacles: Obstacle[];
};

export type QuestState = {
  x: number;
  y: number;
  /** Speed upwards, while jumping. */
  rise: number;
  way: number;
  /** How many big obstacles are behind. */
  solved: number;
  /** Seconds since the current obstacle was solved, while the change is shown. */
  changing: number | null;
  asking: boolean;
  /** Choices already tried at this obstacle. */
  tried: number[];
  stars: number[];
  won: boolean;
};

const FIRST = 8;
const APART = 9;
const SPEED = 3.4;
const JUMP = 5.4;
const GRAVITY = 13.5;
const CHANGE_SECONDS = 2.2;
/** The hero waits this far before a big obstacle. */
const STOP = 2.7;

export const obstacleAt = (i: number) => FIRST + i * APART;
/** A log lies between each pair of big obstacles. */
export const logAt = (i: number) => obstacleAt(i) + APART / 2;

export function quest(plan: Quest): MiniGame<QuestState> {
  const count = plan.obstacles.length;
  const end = obstacleAt(count - 1) + 6.5;
  const logs = Array.from({ length: count - 1 }, (_, i) => logAt(i));
  // Stars float above the logs, and higher ones along the way.
  const treats = [...logs, ...plan.obstacles.map((_, i) => obstacleAt(i) - 3.6)].sort((a, b) => a - b);

  return {
    title: plan.title,
    setting: plan.setting,
    intro: `${plan.title}. ${plan.intro}`,
    controls: ["Hold → to run, ← to go back", "Space: jump over logs and catch stars", "Keys 1, 2 or 3: choose what to do"],
    start: () => ({ x: 0, y: 0, rise: 0, way: 0, solved: 0, changing: null, asking: false, tried: [], stars: [], won: false }),
    step(s, dt, held) {
      if (s.won) return { state: s };
      const next: QuestState = { ...s };
      if (s.changing !== null) {
        next.changing = s.changing + dt;
        if (next.changing >= CHANGE_SECONDS) {
          next.changing = null;
          next.solved = s.solved + 1;
          next.tried = [];
        }
        next.way = 0;
        return { state: next };
      }
      const way = s.asking ? 0 : (held.right ? 1 : 0) - (held.left ? 1 : 0);
      next.way = way;
      let x = clamp(s.x + way * SPEED * dt, 0, end);
      if (s.y > 0 || s.rise > 0) {
        next.rise = s.rise - GRAVITY * dt;
        next.y = Math.max(0, s.y + next.rise * dt);
        if (next.y === 0) next.rise = 0;
      }
      // Walking into a log without jumping bounces the hero back.
      const log = logs.find((at) => Math.abs(x - at) < 0.45);
      if (log !== undefined && next.y < 0.35) {
        x = log - 1.1 * (way || 1);
        return { state: { ...next, x }, say: "Oops! Jump over the log.", sound: "wrong" };
      }
      if (s.solved < count) {
        const stop = obstacleAt(s.solved) - STOP;
        if (x >= stop) {
          x = stop;
          if (!s.asking) {
            const o = plan.obstacles[s.solved];
            return { state: { ...next, x, asking: true, way: 0 }, say: `${o.story} ${o.ask}` };
          }
        }
      }
      next.x = x;
      const star = treats.findIndex((at, i) => !s.stars.includes(i) && Math.abs(x - at) < 0.55 && next.y > 0.45);
      if (star >= 0) return { state: { ...next, stars: [...s.stars, star] }, sound: "pop" };
      if (s.solved === count && x >= end - 0.8) return { state: { ...next, x, won: true, way: 0 }, say: plan.ending, sound: "celebrate" };
      return { state: next };
    },
    press(s, key): Beat<QuestState> {
      if (s.won) return { state: s };
      if (key === "jump" || key === "act") {
        if (s.asking || s.y > 0 || s.changing !== null) return { state: s };
        return { state: { ...s, rise: JUMP, y: 0.001 }, sound: "jump" };
      }
      if (!s.asking) return { state: s };
      const pick = Number(key) - 1;
      const o = plan.obstacles[s.solved];
      if (pick !== o.answer) return { state: { ...s, tried: s.tried.includes(pick) ? s.tried : [...s.tried, pick] }, say: `${o.results[pick]} Try something else.`, sound: "wrong" };
      return { state: { ...s, asking: false, changing: 0 }, say: o.results[pick], sound: "magic" };
    },
    view(s, tall) {
      const things: Thing[] = [
        { type: "pad", id: "path", at: [end / 2, 0, 0.6], size: [end + 14, 2.4], colour: "#e8c37e" },
      ];
      plan.obstacles.forEach((o, i) => {
        const at = obstacleAt(i);
        // 0 before it is solved, 1 afterwards, and in between while it changes.
        const p = i < s.solved ? 1 : i === s.solved && s.changing !== null ? Math.min(1, s.changing / (CHANGE_SECONDS * 0.7)) : 0;
        things.push(...obstacleThings(o.kind, i, at, p, i === s.solved && s.changing !== null));
      });
      logs.forEach((at, i) => things.push({ type: "model", id: `log-${i}`, at: [at, 0, 0.6], model: wild("log", 0.55, 1.7), turn: Math.PI / 2 }));
      treats.forEach((at, i) => {
        if (!s.stars.includes(i)) things.push({ type: "star", id: `treat-${i}`, at: [at, 2.1, 0.6] });
      });
      for (let x = -4, i = 0; x < end + 10; x += 3.4, i++) {
        if (plan.obstacles.some((_, k) => Math.abs(x - obstacleAt(k)) < 2.4)) continue;
        const model = i % 3 === 0 ? wild("tree_oak", 2.8) : i % 3 === 1 ? wild("flower_yellowA", 0.7) : wild("plant_bushLarge", 0.9);
        things.push({ type: "model", id: `side-${i}`, at: [x, 0, -2.6 - (i % 2)], model });
      }
      things.push({ type: "model", id: "finish", at: [end + 1.4, 0, -0.4], model: old("Gazebo", 3.4) });
      things.push({ type: "board", id: "finish-sign", at: [end + 1.4, 3.5, 0], text: "Finish", width: 1.8 });
      const clip: Hero["clip"] = s.won ? "happy" : s.y > 0 ? "jump" : s.way ? "run" : "idle";
      // The buddy climbs over a hill instead of walking through it.
      const climb = plan.obstacles.reduce((height, o, i) => (o.kind === "icehill" ? Math.max(height, Math.min(1, Math.max(0, (2.6 - Math.abs(s.x - obstacleAt(i))) / 1.2)) * 0.66) : height), 0);
      const hero: Hero = { x: s.x, y: Math.max(s.y, climb), z: 0.7, turn: s.won ? 0 : s.way < 0 ? -Math.PI / 2 : Math.PI / 2, clip };
      return { things, width: tall ? 6.4 : 11, focus: s.x + (tall ? 1.6 : 2.4), lookAt: 1.4, hero };
    },
    hud(s) {
      const o = plan.obstacles[s.solved];
      return {
        task: s.won ? "You finished the adventure!" : s.asking ? o.ask : s.changing !== null ? "Look what happens!" : s.solved === count ? "Run to the finish!" : "Run to the right!",
        score: `★ ${s.stars.length} / ${treats.length} · Solved ${s.solved} / ${count}`,
        jump: true,
        question: s.asking ? { story: o.story, ask: o.ask, choices: o.choices.map((c, i) => (s.tried.includes(i) ? `✗ ${c}` : c)) } : undefined,
      };
    },
    won: (s) => s.won,
    bot(s) {
      if (s.asking) return { held: STILL, press: String(plan.obstacles[s.solved].answer + 1) as "1" };
      const log = logs.find((at) => at - s.x > 0 && at - s.x < 1.15);
      return { held: { left: false, right: true }, press: log !== undefined && s.y === 0 ? "jump" : undefined };
    },
  };
}

/** How an obstacle looks. `p` runs from 0 (in the way) to 1 (solved). */
function obstacleThings(kind: Block, i: number, at: number, p: number, working: boolean): Thing[] {
  const id = (name: string) => `o${i}-${name}`;
  const things: Thing[] = [];
  const blocks = (list: [string, [number, number, number], [number, number, number], string, number?][]) =>
    list.forEach(([name, position, size, colour, opacity]) => things.push({ type: "block", id: id(name), at: position, size, colour, opacity }));

  if (kind === "river") {
    blocks([["water", [at, 0.06, -0.3], [2.4, 0.06, 6], "#2f9be8"]]);
    if (p > 0) {
      blocks([["ice", [at, 0.11, -0.3], [2.4, 0.07 * p + 0.01, 6 * p], "#dff6ff"]]);
      if (working) things.push({ type: "fx", id: id("frost"), at: [at, 0.4, 0.4], fx: "frost" });
    }
    things.push({ type: "model", id: id("lily"), at: [at + 0.4, 0.1, -1.8], model: wild("lily_large", 0.15, 0.9) });
  } else if (kind === "icewall") {
    if (p < 1) {
      for (let row = 0; row < 3; row++) {
        for (let k = 0; k < 3; k++) {
          const h = 0.75 * (1 - p);
          blocks([[`ice-${row}-${k}`, [at + (row % 2 ? 0.1 : -0.1), h / 2 + row * h, -0.2 + k * 0.78], [0.8, h, 0.74], "#a9e4ff", 0.82]]);
        }
      }
    }
    if (p > 0) things.push({ type: "pad", id: id("melt"), at: [at, 0.03, 0.6], size: [1.2 + p, 1.2 + p], colour: "#6cc4f2", round: true });
    if (working) things.push({ type: "fx", id: id("heat"), at: [at - 0.7, 0.1, 0.6], fx: "flame", amount: 2 });
  } else if (kind === "puddle") {
    if (p < 1) things.push({ type: "pad", id: id("water"), at: [at, 0.05, 0.6], size: [2.6 * (1 - p) + 0.2, 2.6], colour: "#3aa7ee", round: true });
    if (working) things.push({ type: "fx", id: id("vapour"), at: [at, 0.2, 0.6], fx: "steam" });
    blocks([["sun", [at, 3.4, -3], [0.8, 0.8, 0.2], p > 0 ? "#ffd21f" : "#c9ccd6"]]);
  } else if (kind === "chasm") {
    blocks([["gap", [at, 0.05, -0.3], [2.2, 0.05, 6], "#3b2a1d"]]);
    things.push({ type: "model", id: id("pot"), at: [at - 1.5, 0, -0.9], model: wild("pot_large", 0.5, 0.9) });
    if (p > 0) {
      blocks([["bridge", [at - 1.2 + 1.2 * p, 0.16, 0.6], [2.6 * p, 0.14, 1.5], "#4fae3c"]]);
      things.push({ type: "model", id: id("vine"), at: [at - 1.5, 0.45, -0.9], model: wild("crops_cornStageD", 0.3 + p * 1.8) });
    }
  } else if (kind === "icehill") {
    blocks([
      ["slope", [at, 0.55, 0.6], [2.8, 0.2, 2], "#cdf0ff"],
      ["base", [at, 0.22, 0.6], [2, 0.45, 1.9], "#a6ddf5"],
    ]);
    if (p > 0) blocks([["grit", [at, 0.67, 0.6], [2.8 * p, 0.06, 2], "#d9a75b"]]);
    // A gentle ramp on each side to walk up and down.
    things.push({ type: "block", id: id("up"), at: [at - 1.9, 0.3, 0.6], size: [1.4, 0.14, 2], colour: p > 0.5 ? "#d9a75b" : "#cdf0ff", tilt: 0.42 });
    things.push({ type: "block", id: id("down"), at: [at + 1.9, 0.3, 0.6], size: [1.4, 0.14, 2], colour: p > 0.5 ? "#d9a75b" : "#cdf0ff", tilt: -0.42 });
  } else {
    // A gate across the path. It sinks into the ground once it is opened.
    const drop = p * 2.1;
    if (p < 1) {
      for (let k = 0; k < 5; k++) blocks([[`bar-${k}`, [at, 0.85 - drop, -0.35 + k * 0.48], [0.18, Math.max(0.01, 1.7), 0.2], "#9a5a26"]]);
      blocks([["rail", [at, 1.35 - drop, 0.6], [0.22, 0.18, 2.3], "#6e3d17"]]);
    }
    for (const z of [-0.7, 1.9]) blocks([[`post-${z}`, [at, 1.1, z], [0.34, 2.2, 0.34], "#5d3314"]]);
    if (kind === "germs" && p < 1) {
      for (let k = 0; k < 6; k++) {
        const size = 0.34 * (1 - p);
        blocks([[`germ-${k}`, [at - 0.25, 0.5 + (k % 3) * 0.55, -0.2 + (k % 4) * 0.55], [size, size, size], k % 2 ? "#7bd34a" : "#b45ad9"]]);
      }
    }
    if (kind === "gate" && p === 0) things.push({ type: "model", id: id("lock"), at: [at - 0.5, 0, -1.2], model: eat("can", 0.4, 0.5) });
  }
  return things;
}
