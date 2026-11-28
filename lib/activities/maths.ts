// Two maths activities with their own rules: cutting a pizza into fractions,
// and fencing a field to find area and perimeter.

import type { Activity, Mission, Predict, Thing, Vec3 } from "./engine";
import { notYet, right, split, tapped } from "./engine";
import { eat, wild } from "./props";

/* ---------- Fractions ---------- */

type FractionRound = {
  id: string;
  title: string;
  task: string;
  predict?: Predict;
  learned: string;
  hint: string;
  /** The share that must be taken. */
  want: [number, number];
  /** Set when the pizza must be cut into exactly this many pieces. */
  pieces?: number;
};

type FractionState = { round: number; cut: number; taken: number[]; solved: boolean };

const CUTS = [2, 3, 4, 6, 8];

export function fractions(rounds: FractionRound[]): Activity<FractionState> {
  const fresh = (round: number): FractionState => ({ round, cut: 1, taken: [], solved: false });
  const missions: Mission<FractionState>[] = rounds.map((r, index) => {
    const cut = r.pieces ?? r.want[1];
    const need = (r.want[0] * cut) / r.want[1];
    return {
      id: r.id,
      title: r.title,
      task: r.task,
      predict: r.predict,
      learned: r.learned,
      setup: () => fresh(index),
      done: (s) => s.round === index && s.solved,
      hint: () => r.hint,
      solve: [`cut:${cut}`, ...Array.from({ length: need }, (_, i) => `slice:${i}`), "check"],
    };
  });
  return {
    setting: "kitchen",
    start: fresh(0),
    missions,
    act(s, command) {
      if (s.solved) return { state: s };
      const [verb, value] = split(command);
      const n = Number(value);
      if (verb === "cut") return tapped({ ...s, cut: n, taken: [] }, `Cut into ${n} equal pieces.`);
      if (verb === "slice") {
        if (s.cut === 1) return notYet(s, "Cut the pizza first.");
        return tapped({ ...s, taken: s.taken.includes(n) ? s.taken.filter((t) => t !== n) : [...s.taken, n] });
      }
      if (verb === "clear") return tapped(fresh(s.round));
      if (verb === "check") {
        const r = rounds[s.round];
        const [top, bottom] = r.want;
        if (s.cut === 1) return notYet(s, "Cut the pizza first.");
        if (r.pieces && s.cut !== r.pieces) return notYet(s, `This time, cut the pizza into ${r.pieces} pieces.`);
        // Compared by cross-multiplying, so equal fractions all count.
        if (s.taken.length * bottom === top * s.cut) return right(s);
        return notYet(s, s.taken.length * bottom < top * s.cut ? "That is less than you need." : "That is more than you need.");
      }
      return { state: s };
    },
    view(s, tall) {
      const centre: Vec3 = tall ? [0, 0.14, -0.3] : [-2.4, 0.14, 0.4];
      const share: Vec3 = tall ? [0, 0.14, 2.9] : [2.4, 0.14, 0.4];
      const things: Thing[] = [
        { type: "pad", id: "board", at: [centre[0], 0, centre[2]], size: [3.7, 3.7], colour: "#c99a62", round: true, label: "The pizza" },
        { type: "pad", id: "plate", at: [share[0], 0, share[2]], size: [3.7, 3.7], colour: "#f4f1ea", round: true, label: "Your share" },
      ];
      const angle = (Math.PI * 2) / s.cut;
      for (let i = 0; i < s.cut; i++) {
        const mine = s.taken.includes(i);
        const home = mine ? share : centre;
        // A small gap shows where the cuts are.
        const middle = angle * (i + 0.5);
        const gap = s.cut === 1 ? 0 : 0.06;
        things.push({
          type: "wedge",
          id: `slice-${s.cut}-${i}`,
          at: [home[0] + Math.cos(middle) * gap, home[1], home[2] - Math.sin(middle) * gap],
          radius: 1.65,
          from: angle * i,
          to: angle * (i + 1),
          tap: `slice:${i}`,
        });
      }
      if (!tall) {
        things.push({ type: "model", id: "knife", at: [0, 0, 1.4], model: eat("cooking-knife-chopping", 1.1, 0.3) });
        things.push({ type: "model", id: "oven-glass", at: [0, 0, -0.9], model: eat("glass", 0.5, 0.8) });
      }
      return { things, width: tall ? 4.8 : 10 };
    },
    buttons: (s) => [
      ...CUTS.map((n) => ({ id: `cut:${n}`, label: `Cut in ${n}`, on: s.cut === n })),
      { id: "check", label: "Check my answer", main: true },
    ],
    readout: (s) => (s.cut === 1 ? ["A whole pizza"] : [`Pieces: ${s.cut} equal`, `In your share: ${s.taken.length}`]),
  };
}

/* ---------- Area and perimeter ---------- */

type FieldRound = {
  id: string;
  title: string;
  task: string;
  predict?: Predict;
  learned: string;
  hint: string;
  area: number;
  /** The exact length of fence wanted. */
  fence: number;
  /** One way of doing it, as [columns, rows]. */
  example: [number, number];
};

type FieldState = { round: number; tiles: number[]; solved: boolean };

export const COLUMNS = 6;
export const ROWS = 5;
const CELL = 0.95;

const neighbours = (tile: number) => {
  const x = tile % COLUMNS;
  const y = Math.floor(tile / COLUMNS);
  return [
    [x - 1, y],
    [x + 1, y],
    [x, y - 1],
    [x, y + 1],
  ].map(([a, b]) => (a >= 0 && a < COLUMNS && b >= 0 && b < ROWS ? b * COLUMNS + a : -1));
};

/** The length of fence needed: every side of a square that doesn't touch another square. */
export const perimeter = (tiles: number[]) => tiles.reduce((sum, t) => sum + neighbours(t).filter((n) => !tiles.includes(n)).length, 0);

export function onePiece(tiles: number[]) {
  if (!tiles.length) return false;
  const seen = new Set([tiles[0]]);
  const queue = [tiles[0]];
  while (queue.length) {
    for (const n of neighbours(queue.pop()!)) {
      if (n >= 0 && tiles.includes(n) && !seen.has(n)) {
        seen.add(n);
        queue.push(n);
      }
    }
  }
  return seen.size === tiles.length;
}

export function fields(rounds: FieldRound[]): Activity<FieldState> {
  const fresh = (round: number): FieldState => ({ round, tiles: [], solved: false });
  const missions: Mission<FieldState>[] = rounds.map((r, index) => ({
    id: r.id,
    title: r.title,
    task: r.task,
    predict: r.predict,
    learned: r.learned,
    setup: () => fresh(index),
    done: (s) => s.round === index && s.solved,
    hint: () => r.hint,
    solve: [...Array.from({ length: r.example[0] * r.example[1] }, (_, i) => `tile:${Math.floor(i / r.example[0]) * COLUMNS + (i % r.example[0])}`), "check"],
  }));
  return {
    setting: "farm",
    start: fresh(0),
    missions,
    act(s, command) {
      if (s.solved) return { state: s };
      const [verb, value] = split(command);
      if (verb === "tile") {
        const t = Number(value);
        return tapped({ ...s, tiles: s.tiles.includes(t) ? s.tiles.filter((x) => x !== t) : [...s.tiles, t] });
      }
      if (verb === "clear") return tapped(fresh(s.round));
      if (verb === "check") {
        const r = rounds[s.round];
        if (!onePiece(s.tiles)) return notYet(s, s.tiles.length ? "The field must be one piece, joined side to side." : "Tap squares of land to make your field.");
        if (s.tiles.length !== r.area) return notYet(s, `Your area is ${s.tiles.length} squares. You need ${r.area}.`);
        const length = perimeter(s.tiles);
        if (length !== r.fence) return notYet(s, `The area is right, but your fence is ${length} sides long. You need ${r.fence}. Try a different shape.`);
        return right(s);
      }
      return { state: s };
    },
    view(s, tall) {
      const things: Thing[] = [];
      const spot = (x: number, y: number): [number, number] => [(x - (COLUMNS - 1) / 2) * CELL, (y - (ROWS - 1) / 2) * CELL + 0.2];
      for (let t = 0; t < COLUMNS * ROWS; t++) {
        const x = t % COLUMNS;
        const y = Math.floor(t / COLUMNS);
        const [px, pz] = spot(x, y);
        const used = s.tiles.includes(t);
        things.push({ type: "pad", id: `tile-${t}`, at: [px, 0, pz], size: [CELL - 0.07, CELL - 0.07], colour: used ? "#6fbf3f" : "#b99a6b", tap: `tile:${t}` });
        if (!used) continue;
        if (t % 3 === 0) things.push({ type: "model", id: `crop-${t}`, at: [px, 0.05, pz], model: wild("crop_carrot", 0.35, 0.6), tap: `tile:${t}` });
        // A rail on each side that faces open land.
        neighbours(t).forEach((n, side) => {
          if (n >= 0 && s.tiles.includes(n)) return;
          const across = side > 1;
          const offset = CELL / 2 - 0.02;
          const at: Vec3 = [px + (side === 0 ? -offset : side === 1 ? offset : 0), 0.28, pz + (side === 2 ? -offset : side === 3 ? offset : 0)];
          things.push({ type: "block", id: `rail-${t}-${side}`, at, size: across ? [CELL, 0.08, 0.09] : [0.09, 0.08, CELL], colour: "#6b3f1d" });
          for (const end of [-1, 1]) {
            things.push({
              type: "block",
              id: `post-${t}-${side}-${end}`,
              at: [at[0] + (across ? (end * CELL) / 2 : 0), 0.18, at[2] + (across ? 0 : (end * CELL) / 2)],
              size: [0.13, 0.38, 0.13],
              colour: "#4f2d13",
            });
          }
        });
      }
      return { things, width: tall ? 6.2 : 10 };
    },
    buttons: () => [{ id: "clear", label: "Start again" }, { id: "check", label: "Check my answer", main: true }],
    readout: (s) => [`Area: ${s.tiles.length} squares`, `Fence: ${perimeter(s.tiles)} sides`],
  };
}
