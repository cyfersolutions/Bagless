// Changes to materials. Melting and dissolving can be undone. Cooking an egg and
// burning wood make something new, so cooling can't undo them.

import { LAB } from "../models";
import type { Activity, Button, Mission, Predict, Thing } from "./engine";
import { notYet, split, tapped } from "./engine";
import { eat, wild } from "./props";

export type Material = "chocolate" | "egg" | "wood" | "salt";

export type Bench = {
  round: number;
  material: Material;
  power: "off" | "heat" | "cool";
  /** How far the heat has changed it, 0 to 1. */
  change: number;
  /** True once it has been fully changed. */
  changed: boolean;
  /** Seconds spent cooling since it changed. */
  cooled: number;
  water: number;
  dissolved: boolean;
};

export type ChangeRound = { id: string; material: Material; title: string; task: string; predict?: Predict; learned: string; hint: string; solve: string[] };

const SPEED: Record<Material, number> = { chocolate: 0.22, egg: 0.2, wood: 0.17, salt: 0.14 };

const finished = (s: Bench) => {
  if (s.material === "chocolate") return s.changed && s.change === 0;
  if (s.material === "salt") return s.dissolved && s.water === 0;
  return s.changed && s.cooled >= 3;
};

export function changing(rounds: ChangeRound[]): Activity<Bench> {
  const fresh = (round: number): Bench => ({ round, material: rounds[round].material, power: "off", change: 0, changed: false, cooled: 0, water: 0, dissolved: false });
  const missions: Mission<Bench>[] = rounds.map((r, index) => ({
    id: r.id,
    title: r.title,
    task: r.task,
    predict: r.predict,
    learned: r.learned,
    setup: () => fresh(index),
    done: (s) => s.round === index && finished(s),
    hint: () => r.hint,
    solve: r.solve,
  }));
  return {
    setting: "kitchen",
    start: fresh(0),
    missions,
    act(s, command) {
      const [verb] = split(command);
      if (verb === "heat") {
        if (s.material === "salt" && !s.water) return notYet(s, "There is no water to heat.");
        return { state: { ...s, power: "heat" }, say: s.material === "wood" ? "The fire is lit. Only a grown-up should light a real fire." : "Heating. Real stoves are hot, so always ask a grown-up.", sound: "tap" };
      }
      if (verb === "cool") return tapped({ ...s, power: "cool" }, "Cooling it down.");
      if (verb === "off") return tapped({ ...s, power: "off" }, "The heat is off.");
      if (verb === "pour") {
        if (s.dissolved) return notYet(s, "The salty water is already in the pot.");
        return { state: { ...s, water: 1 }, say: "Water is in the pot, with the salt at the bottom.", sound: "splash" };
      }
      if (verb === "stir") {
        if (!s.water) return notYet(s, "Pour in some water first.");
        return tapped({ ...s, dissolved: true }, "Where did the salt go? It has dissolved into the water.");
      }
      if (verb === "clear") return tapped(fresh(s.round));
      return { state: s };
    },
    step(s, dt) {
      if (s.power === "off") return s;
      const next = { ...s };
      if (s.material === "salt") {
        if (s.power === "heat" && s.water) {
          next.water = Math.max(0, s.water - SPEED.salt * dt);
          if (!next.water) next.power = "off";
        }
        return next;
      }
      if (s.power === "heat") {
        next.change = Math.min(1, s.change + SPEED[s.material] * dt);
        next.changed = s.changed || next.change === 1;
        next.cooled = 0;
      } else {
        // Only the melted chocolate goes back to how it was.
        if (s.material === "chocolate") next.change = Math.max(0, s.change - SPEED.chocolate * dt);
        if (s.changed) next.cooled = s.cooled + dt;
      }
      return next;
    },
    view(s) {
      const things: Thing[] = [];
      const on = s.power === "heat";
      if (s.material === "wood") {
        if (s.change < 1) things.push({ type: "model", id: "logs", at: [0, 0, 0.5], model: wild("campfire_logs", 0.9 * (1 - s.change * 0.6), 2.2), tap: "heat" });
        if (s.change > 0.1) things.push({ type: "pad", id: "ash", at: [0, 0.03, 0.5], size: [0.5 + s.change * 1.5, 0.5 + s.change * 1.5], colour: "#8d8a87", round: true, label: s.change === 1 ? "Ash" : undefined });
        things.push({ type: "model", id: "stones", at: [0, 0, 0.5], model: wild("campfire_stones", 0.35, 2.6) });
        if (on && s.change < 1) things.push({ type: "fx", id: "fire", at: [0, 0.4, 0.5], fx: "flame", amount: 2 });
        if (on) things.push({ type: "fx", id: "smoke", at: [0, 1, 0.5], fx: "smoke" });
        things.push({ type: "model", id: "pile", at: [-3.2, 0, 0], model: wild("log_stack", 0.9, 1.6) });
      } else {
        things.push({ type: "model", id: "stove", at: [0, 0, 0], model: LAB.stove, tap: on ? "off" : "heat" });
        if (on) things.push({ type: "fx", id: "flame", at: [0, 1.18, 0], fx: "flame" });
        const salt = s.material === "salt";
        things.push({ type: "model", id: "pan", at: [0, 1.19, 0], model: salt ? eat("pot", 1.3, 0.62) : eat("frying-pan", 1.5, 0.35) });
        if (s.material === "chocolate") {
          if (s.change < 1) things.push({ type: "model", id: "bar", at: [0, 1.28, 0], model: eat("chocolate", 0.75 * (1 - s.change * 0.5), 0.3 * (1 - s.change)) });
          if (s.change > 0.05) things.push({ type: "pad", id: "melted", at: [0, 1.31, 0], size: [0.35 + s.change * 0.55, 0.35 + s.change * 0.55], colour: "#5a2f14", round: true, label: s.change === 1 ? "Liquid chocolate" : undefined });
        }
        if (s.material === "egg") {
          const cooked = s.change > 0.5;
          things.push({ type: "model", id: cooked ? "fried" : "raw", at: [0, 1.29, 0], model: cooked ? eat("egg-cooked", 0.85, 0.3) : eat("egg", 0.35, 0.45), label: s.change === 1 ? "Cooked egg" : cooked ? undefined : "Egg" });
        }
        if (salt) {
          if (s.water > 0) things.push({ type: "pad", id: "water", at: [0, 1.36 + s.water * 0.32, 0], size: [0.85, 0.85], colour: s.dissolved ? "#8cc6e8" : "#3d9be0", round: true });
          const visible = !s.dissolved || !s.water;
          if (visible) {
            for (let i = 0; i < 12; i++) {
              const angle = i * 2.4;
              const out = 0.06 + 0.026 * i;
              things.push({ type: "block", id: `grain-${i}`, at: [Math.cos(angle) * out, s.water > 0 ? 1.42 + s.water * 0.32 : 1.72, Math.sin(angle) * out], size: [0.08, 0.08, 0.08], colour: "#ffffff" });
            }
          }
          if (on && s.water > 0) things.push({ type: "fx", id: "vapour", at: [0, 1.85, 0], fx: "steam" });
          things.push({ type: "model", id: "shaker", at: [-1.7, 1.19, 0], model: eat("shaker-salt", 0.5, 0.65), label: "Salt" });
        }
        things.push({ type: "model", id: "table", at: [-1.9, 0, 0], model: { ...LAB.table, w: 1.7, h: 1.19 } });
        things.push({ type: "model", id: "sink", at: [1.5, 0, 0], model: LAB.sink, tap: salt ? "pour" : undefined, label: salt ? "Water" : undefined });
        things.push({ type: "model", id: "fridge", at: [-3.9, 0, -0.5], model: LAB.fridge, tap: "cool", label: "Cool it" });
      }
      if (s.power === "cool") things.push({ type: "fx", id: "frost", at: [0, s.material === "wood" ? 0.5 : 1.3, s.material === "wood" ? 0.5 : 0], fx: "frost" });
      // The kitchen pieces reach further left than right, so move them to the middle.
      const shift = s.material === "wood" ? 0 : 1.1;
      return { things: things.map((t) => ({ ...t, at: [t.at[0] + shift, t.at[1], t.at[2]] })), width: 9.6 };
    },
    buttons(s): Button[] {
      const heat = { id: "heat", label: s.material === "wood" ? "Light the fire" : "Heat it", on: s.power === "heat" };
      const off = { id: "off", label: "Heat off", on: s.power === "off" };
      const again = { id: "clear", label: "Start again" };
      if (s.material === "salt") return [{ id: "pour", label: "Pour water" }, { id: "stir", label: "Stir" }, heat, off, again];
      return [heat, off, { id: "cool", label: "Cool it", on: s.power === "cool" }, again];
    },
    readout(s) {
      if (s.material === "salt") return [s.water ? `Water left: ${Math.ceil(s.water * 100)}%` : s.dissolved ? "The water has gone" : "No water yet", s.dissolved && s.water ? "Salt: can't be seen" : "Salt: you can see it"];
      const names = { chocolate: "Melted", egg: "Cooked", wood: "Burnt" } as const;
      return [`${names[s.material]}: ${Math.round(s.change * 100)}%`, s.power === "heat" ? "Heating" : s.power === "cool" ? "Cooling" : "Waiting"];
    },
  };
}
