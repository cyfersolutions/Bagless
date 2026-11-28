// Growing plants, one day at a time. The facts it keeps to:
//  - a seed needs water to sprout, and can sprout in the dark,
//  - a young plant needs light to grow strong; in the dark it turns pale and weak,
//  - with no water it wilts, and too much water starves its roots of air.

import type { Activity, Button, Mission, Predict, Thing, Vec3 } from "./engine";
import { notYet, split, tapped } from "./engine";
import { old, wild } from "./props";

export type Pot = {
  seed: boolean;
  /** Days spent soaking before it sprouts. */
  soak: number;
  /** Days of water left in the soil. One watering is two days. */
  water: number;
  sunny: boolean;
  growth: number;
  pale: number;
  thirsty: number;
  soggy: number;
  waterings: number;
};

export type Garden = { round: number; day: number; picked: number; pots: Pot[] };

export const GROWN = 5;
export const sprouted = (p: Pot) => p.soak >= 2;
export const wilted = (p: Pot) => p.thirsty >= 2 || p.soggy >= 2;

export const emptyPot = (sunny = true): Pot => ({ seed: false, soak: 0, water: 0, sunny, growth: 0, pale: 0, thirsty: 0, soggy: 0, waterings: 0 });
export const planted = (more: Partial<Pot>): Pot => ({ ...emptyPot(), seed: true, ...more });

export function nextDay(p: Pot): Pot {
  const next = { ...p, water: Math.max(0, p.water - 1) };
  if (!p.seed) return next;
  const flooded = p.water > 2;
  const wet = p.water > 0;
  next.soggy = flooded ? p.soggy + 1 : Math.max(0, p.soggy - 1);
  if (wet) next.thirsty = Math.max(0, p.thirsty - 2);
  else if (sprouted(p)) next.thirsty = p.thirsty + 1;
  if (!wet || flooded) return next;
  if (!sprouted(p)) next.soak = p.soak + 1;
  else if (!wilted(next)) {
    if (p.sunny) {
      next.growth = p.growth + 1;
      next.pale = Math.max(0, p.pale - 1);
    } else next.pale = p.pale + 1;
  }
  return next;
}

export const potName = (i: number) => `Pot ${"ABC"[i]}`;

const soil = (p: Pot) => (p.water > 2 ? "flooded" : p.water > 0 ? "damp" : "dry");

const state = (p: Pot) => {
  if (!p.seed) return "no seed yet";
  if (wilted(p)) return "wilting";
  if (!sprouted(p)) return "seed in the soil";
  if (p.pale >= 2) return "pale and weak";
  if (p.growth >= GROWN) return "fully grown";
  return "growing";
};

export type PlantRound = {
  id: string;
  title: string;
  task: string;
  predict?: Predict;
  learned: string;
  begin: (previous: Garden) => Pot[];
  done: (g: Garden) => boolean;
  hint: (g: Garden) => string;
  solve: string[];
};

export function gardening(rounds: PlantRound[]): Activity<Garden> {
  const fresh = (round: number, previous: Garden): Garden => ({ round, day: 0, picked: 0, pots: rounds[round].begin(previous) });
  const none: Garden = { round: 0, day: 0, picked: 0, pots: [] };
  const missions: Mission<Garden>[] = rounds.map((r, index) => ({
    id: r.id,
    title: r.title,
    task: r.task,
    predict: r.predict,
    learned: r.learned,
    setup: (previous) => fresh(index, previous),
    done: (g) => g.round === index && r.done(g),
    hint: r.hint,
    solve: r.solve,
  }));
  const change = (g: Garden, pot: Partial<Pot>) => ({ ...g, pots: g.pots.map((p, i) => (i === g.picked ? { ...p, ...pot } : p)) });
  return {
    setting: "garden",
    start: fresh(0, none),
    missions,
    act(g, command) {
      const [verb, value] = split(command);
      const pot = g.pots[g.picked];
      if (verb === "pot") {
        const i = Number(value);
        return tapped({ ...g, picked: i }, `${potName(i)}: ${state(g.pots[i])}, soil ${soil(g.pots[i])}.`);
      }
      if (verb === "plant") {
        if (pot.seed) return notYet(g, "This pot already has a seed in it.");
        return tapped(change(g, { seed: true }), "A seed is in the soil.");
      }
      if (verb === "water") {
        if (pot.water >= 4) return notYet(g, "The pot is overflowing!");
        const water = pot.water + 2;
        return { state: change(g, { water, waterings: pot.waterings + 1 }), say: water > 2 ? "That's a lot of water. The soil is flooded." : "The soil is damp now.", sound: "splash" };
      }
      if (verb === "move") return tapped(change(g, { sunny: !pot.sunny }), pot.sunny ? "Into the dark cupboard." : "Out into the sunshine.");
      if (verb === "day") return tapped({ ...g, day: g.day + 1, pots: g.pots.map(nextDay) }, `Day ${g.day + 1}.`);
      if (verb === "clear") return tapped(fresh(g.round, g));
      return { state: g };
    },
    view(g, tall) {
      const gap = tall ? 2.1 : 3.1;
      const things: Thing[] = [];
      g.pots.forEach((p, i) => {
        const x = (i - (g.pots.length - 1) / 2) * gap;
        const z = p.sunny ? 0.9 : -1.5;
        const at: Vec3 = [x, 0, z];
        const tap = `pot:${i}`;
        things.push({ type: "pad", id: `sun-${i}`, at: [x, 0, 0.9], size: [1.8, 1.6], colour: "#ffe589", round: true, label: p.sunny ? undefined : "Sunny spot" });
        things.push({ type: "model", id: `pot-${i}`, at, model: wild("pot_large", 0.75, 1.3), tap, ring: g.picked === i ? "pick" : undefined, label: `${potName(i)} · ${soil(p)}` });
        things.push({ type: "pad", id: `soil-${i}`, at: [x, 0.68, z], size: [0.9, 0.9], colour: p.water > 2 ? "#3d7ca8" : p.water > 0 ? "#4a2e17" : "#a8875c", round: true, tap });
        if (p.seed && !sprouted(p)) things.push({ type: "block", id: `seed-${i}`, at: [x, 0.76, z], size: [0.18, 0.14, 0.18], colour: "#f0c05a" });
        if (p.seed && sprouted(p)) {
          const stage = p.growth >= GROWN ? "D" : p.growth >= 4 ? "C" : p.growth >= 2 ? "B" : "A";
          const tallness = { A: 0.45, B: 0.8, C: 1.15, D: 1.5 }[stage];
          const droop = wilted(p);
          const pale = p.pale >= 2;
          const colour = droop ? "#8f6b2f" : pale ? "#e8e08a" : undefined;
          // A plant reaching for light grows tall and thin. A wilting one slumps.
          const h = pale ? Math.max(0.9, tallness * 1.4) : droop ? tallness * 0.55 : tallness;
          const model = { ...wild(`crops_cornStage${stage}`, h, pale ? 0.45 : 1.1), colors: colour ? { grass: colour } : undefined };
          things.push({ type: "model", id: `plant-${i}`, at: [x, 0.68, z], model, tap });
        }
        if (p.water > 2) things.push({ type: "fx", id: `flood-${i}`, at: [x, 0.75, z], fx: "drops" });
      });
      // The cupboard is see-through at the front, so the child can still look in.
      const width = g.pots.length * gap;
      things.push({ type: "block", id: "cupboard-back", at: [0, 1, -2.35], size: [width, 2, 0.15], colour: "#3a2616" });
      things.push({ type: "block", id: "cupboard-top", at: [0, 2.05, -1.65], size: [width + 0.15, 0.12, 1.6], colour: "#4f351f" });
      things.push({ type: "block", id: "cupboard-shade", at: [0, 1, -0.9], size: [width, 2, 0.04], colour: "#120a04", opacity: 0.22 });
      things.push({ type: "board", id: "cupboard-sign", at: [-width / 2 - 1.1, 0.6, -1.4], text: "Dark cupboard", width: 1.9 });
      things.push({ type: "model", id: "well", at: [tall ? 3 : width / 2 + 1.3, 0, -0.4], model: old("Well", 1.5) });
      return { things, width: tall ? 6.4 : Math.max(10.5, width + 3.6) };
    },
    buttons(g): Button[] {
      const pot = g.pots[g.picked];
      return [
        { id: "plant", label: "Plant a seed" },
        { id: "water", label: "Water" },
        { id: "move", label: pot.sunny ? "Put in the cupboard" : "Put in the sun" },
        { id: "clear", label: "Start again" },
        { id: "day", label: "Wait one day", main: true },
      ];
    },
    readout: (g) => [`Day ${g.day}`, `${potName(g.picked)}: ${state(g.pots[g.picked])}`, `Soil: ${soil(g.pots[g.picked])} · watered ${g.pots[g.picked].waterings}×`],
  };
}
