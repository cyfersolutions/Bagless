// What each thing in the water lab says about itself, and what can be done with it.

import { isEmpty, type Action, type Water } from "@/lib/labs/water";
import type { Station } from "../three/LabScene";

export type Choice = { label: string; action: Action; on?: boolean };

export type StationInfo = { name: string; fact: string; choices: Choice[] };

const contents = (s: Water) => {
  if (isEmpty(s)) return "The pot is empty.";
  if (s.liquid < 0.02) return "The pot holds ice: water as a solid.";
  if (s.ice < 0.02) return "The pot holds liquid water.";
  return "The pot holds ice and liquid water together.";
};

const moveTo = (s: Water, to: Water["where"], label: string): Choice[] => (s.where === to ? [] : [{ label, action: { type: "move", to } }]);

const lidChoice = (s: Water): Choice => ({ label: s.lid ? "Take the lid off" : "Put the lid on the pot", action: { type: "lid" } });

export function stationInfo(station: Station, s: Water): StationInfo {
  switch (station) {
    case "freezer":
      return {
        name: "Freezer",
        fact: "A freezer is colder than 0°C.",
        choices: [
          { label: "Take ice cubes", action: { type: "takeIce" } },
          ...moveTo(s, "freezer", "Put the pot in the freezer"),
          ...(s.where === "freezer" ? [{ label: "Take the pot out", action: { type: "move", to: "table" } } as Choice] : []),
        ],
      };
    case "stove":
      return {
        name: "Stove",
        fact: "A stove gives heat. Never touch a real one without a grown-up.",
        choices:
          s.where === "stove"
            ? [
                { label: "Heat off", action: { type: "heat", level: 0 }, on: s.heat === 0 },
                { label: "Low heat", action: { type: "heat", level: 1 }, on: s.heat === 1 },
                { label: "High heat", action: { type: "heat", level: 2 }, on: s.heat === 2 },
              ]
            : [{ label: "Put the pot on the stove", action: { type: "move", to: "stove" } }],
      };
    case "sink":
      return {
        name: "Sink",
        fact: "Tap water is liquid water.",
        choices: [
          { label: "Fill the pot", action: { type: "fill" } },
          { label: "Empty the pot", action: { type: "empty" } },
          { label: "Wet the cloth", action: { type: "wet" } },
        ],
      };
    case "pot":
      return {
        name: "Pot",
        fact: contents(s),
        choices: [...moveTo(s, "table", "Move to the table"), ...moveTo(s, "stove", "Move to the stove"), ...moveTo(s, "freezer", "Move to the freezer"), lidChoice(s)],
      };
    case "lid":
      return { name: "Lid", fact: "A glass lid, so you can see under it.", choices: [lidChoice(s)] };
    case "cloth":
      return {
        name: "Washing corner",
        fact: s.cloth.wet === 0 ? "The cloth is dry." : "The cloth is wet. Where could the water go?",
        choices: (
          [
            ["line", "Hang it in the sun"],
            ["box", "Fold it in the closed box"],
            ["fridge", "Put it in the fridge"],
            ["bucket", "Leave it on the bucket"],
          ] as const
        ).map(([to, label]) => ({ label, action: { type: "cloth", to }, on: s.cloth.where === to })),
      };
    case "kettle":
      return { name: "Kettle", fact: "A kettle boils water too. The white mist near its spout is made of tiny water drops. Hot steam can burn, so stay back.", choices: [] };
    case "globe":
      return { name: "Globe", fact: "About 71% of Earth's surface is covered with water. Most of it is salty ocean, and some is frozen as ice.", choices: [] };
    case "sun":
      return { name: "Sun", fact: "The sun warms water. Water evaporates, rises, cools into clouds and falls as rain. This is the water cycle.", choices: [] };
  }
}

export const STATIONS: Station[] = ["freezer", "pot", "lid", "stove", "sink", "cloth", "kettle", "globe", "sun"];
