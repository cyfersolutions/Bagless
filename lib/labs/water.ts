// The water lab's science, with no 3D or React in it, so it can be tested on its own.
//
// It is a simple model, not a physics engine, but it keeps the facts right:
//  - ice stays at 0°C until it has all melted,
//  - water stays at 100°C while it boils (near sea level),
//  - water freezes at 0°C and stays there until it is all ice,
//  - water also evaporates far below 100°C, from a wet cloth for example.
// Times are shortened so a child can watch each change.

export type PotPlace = "table" | "stove" | "freezer";
export type ClothPlace = "bucket" | "line" | "box" | "fridge";
export type Heat = 0 | 1 | 2;

export type Change = "melting" | "boiling" | "freezing" | "dripping" | null;

export type Water = {
  where: PotPlace;
  /** Shares of one potful, 0 to 1. */
  ice: number;
  liquid: number;
  temp: number;
  heat: Heat;
  lid: boolean;
  /** Water collected under the lid. */
  drops: number;
  /** What is happening in the pot right now. */
  change: Change;
  /** Seconds the water has been boiling without a break. */
  boilFor: number;
  cloth: { where: ClothPlace; wet: number };
};

export const ROOM = 20;
const FREEZER = -18;
/** Degrees per second from the stove. */
const FLAME: Record<Heat, number> = { 0: 0, 1: 7, 2: 14 };
const COLD = 10;
/** Seconds for a full pot on a low flame. */
const MELT_SECONDS = 8;
const BOIL_AWAY_SECONDS = 32;
const LID_HOLDS = 0.24;
/** Seconds for the cloth to dry in each place. */
export const DRY_SECONDS: Record<ClothPlace, number> = { line: 12, bucket: 160, fridge: 240, box: 320 };

export const START: Water = {
  where: "table",
  ice: 0,
  liquid: 0,
  temp: ROOM,
  heat: 0,
  lid: false,
  drops: 0,
  change: null,
  boilFor: 0,
  cloth: { where: "bucket", wet: 1 },
};

export const isEmpty = (s: Water) => s.ice + s.liquid < 0.02;
export const isBoiling = (s: Water) => s.change === "boiling";

/** Moves time on by `dt` seconds. */
export function step(s: Water, dt: number): Water {
  const cloth = { ...s.cloth, wet: Math.max(0, s.cloth.wet - dt / DRY_SECONDS[s.cloth.where]) };
  const next: Water = { ...s, cloth, change: null };
  if (isEmpty(s)) return { ...next, ice: 0, liquid: 0, heat: 0, temp: ROOM, boilFor: 0 };

  const flame = s.where === "stove" ? FLAME[s.heat] : 0;
  // Heat flowing in (positive) or out (negative), in degrees per second.
  const flow = flame || (s.where === "freezer" ? -COLD : (ROOM - s.temp) * 0.05);
  const share = (Math.abs(flow) / FLAME[1]) * (dt / MELT_SECONDS);

  if (flow > 0) {
    if (next.ice > 0 && next.temp >= 0) {
      // The heat goes into melting, so the temperature does not move.
      const melted = Math.min(next.ice, share);
      next.ice -= melted;
      next.liquid += melted;
      next.temp = 0;
      next.change = "melting";
    } else if (next.ice > 0) {
      next.temp = Math.min(0, next.temp + flow * dt);
    } else if (next.temp >= 100 && flame) {
      const gone = Math.min(next.liquid, (flame / FLAME[1]) * (dt / BOIL_AWAY_SECONDS));
      next.liquid -= gone;
      // A cold lid catches most of the vapour. The rest escapes into the air.
      if (next.lid) next.drops += gone * 0.75;
      next.change = "boiling";
    } else {
      next.temp = Math.min(flame ? 100 : ROOM, next.temp + flow * dt);
    }
  } else if (flow < 0) {
    if (next.liquid > 0 && next.temp <= 0) {
      const frozen = Math.min(next.liquid, share * 0.8);
      next.liquid -= frozen;
      next.ice += frozen;
      next.temp = 0;
      next.change = "freezing";
    } else if (next.liquid > 0) {
      next.temp = Math.max(0, next.temp + flow * dt);
    } else {
      next.temp = Math.max(FREEZER, next.temp + flow * dt);
    }
  }

  // A full lid drips back into the pot.
  if (next.lid && next.drops > LID_HOLDS) {
    const back = Math.min(next.drops - LID_HOLDS, dt * 0.05);
    next.drops -= back;
    next.liquid += back;
    next.change ??= "dripping";
  }

  next.boilFor = next.change === "boiling" ? s.boilFor + dt : 0;
  if (isEmpty(next)) return { ...next, ice: 0, liquid: 0, heat: 0, temp: ROOM, boilFor: 0, change: null };
  return next;
}

export type Action =
  | { type: "takeIce" }
  | { type: "fill" }
  | { type: "empty" }
  | { type: "move"; to: PotPlace }
  | { type: "heat"; level: Heat }
  | { type: "lid" }
  | { type: "cloth"; to: ClothPlace }
  | { type: "wet" };

/** `say` explains what happened, or why it can't be done. */
export type Outcome = { state: Water; say: string; ok: boolean };

const done = (state: Water, say: string): Outcome => ({ state, say, ok: true });
const no = (state: Water, say: string): Outcome => ({ state, say, ok: false });

export function act(s: Water, action: Action): Outcome {
  switch (action.type) {
    case "takeIce":
      if (!isEmpty(s)) return no(s, "The pot isn't empty. Empty it at the sink first.");
      return done({ ...s, ice: 1, liquid: 0, temp: FREEZER, drops: 0, change: null }, "Ice cubes are in the pot. Ice is solid water.");
    case "fill":
      if (s.ice > 0.02) return no(s, "There is ice in the pot. Use the ice, or empty the pot first.");
      if (s.lid) return no(s, "The lid is on. Take it off first.");
      return done({ ...s, ice: 0, liquid: 1, temp: ROOM, change: null }, "The pot is full of liquid water from the tap.");
    case "empty":
      if (isEmpty(s)) return no(s, "The pot is already empty.");
      return done({ ...s, ice: 0, liquid: 0, drops: 0, heat: 0, temp: ROOM, change: null, boilFor: 0 }, "The pot is empty now.");
    case "move": {
      if (s.where === action.to) return no(s, "The pot is already there.");
      const say = { table: "The pot is on the table.", stove: "The pot is on the stove. Now choose the heat.", freezer: "The pot is in the freezer. Brr!" }[action.to];
      // Moving the pot turns the stove off, so it is never left burning.
      return done({ ...s, where: action.to, heat: 0, change: null, boilFor: 0 }, say);
    }
    case "heat":
      if (action.level && s.where !== "stove") return no(s, "Put the pot on the stove first.");
      if (action.level && isEmpty(s)) return no(s, "Never heat an empty pot! Put ice or water in it first.");
      if (!action.level) return done({ ...s, heat: 0, boilFor: 0 }, "The stove is off.");
      return done({ ...s, heat: action.level }, action.level === 1 ? "Low heat. Real stoves are hot, so always ask a grown-up." : "High heat. Real stoves are hot, so always ask a grown-up.");
    case "lid": {
      if (!s.lid) return done({ ...s, lid: true }, "The lid is on the pot. It is cooler than the water vapour.");
      // The drops fall back into the pot.
      const frozen = s.ice > 0 && s.temp < 0;
      return done(
        { ...s, lid: false, drops: 0, ice: s.ice + (frozen ? s.drops : 0), liquid: s.liquid + (frozen ? 0 : s.drops) },
        s.drops > 0.05 ? "The lid is off, and the water drops fall back into the pot." : "The lid is off.",
      );
    }
    case "cloth": {
      if (s.cloth.where === action.to) return no(s, "The cloth is already there.");
      const say = {
        line: "The cloth is hanging in the warm sun.",
        box: "The cloth is folded inside the closed box.",
        fridge: "The cloth is in the cold fridge.",
        bucket: "The cloth is back on the bucket.",
      }[action.to];
      return done({ ...s, cloth: { ...s.cloth, where: action.to } }, say);
    }
    case "wet":
      return done({ ...s, cloth: { where: "bucket", wet: 1 } }, "The cloth is dripping wet again.");
  }
}

/* ---------- The missions ---------- */

export type Mission = {
  id: string;
  title: string;
  task: string;
  /** A guess to make before trying. Guessing wrong costs nothing. */
  predict?: { question: string; options: string[]; answer: number };
  /** What the child should have noticed. */
  learned: string;
  /** Sets things up when the mission begins. */
  setup?: (s: Water) => Water;
  done: (s: Water) => boolean;
  hint: (s: Water) => string;
};

/** The first thing to do when a mission needs liquid water and there isn't enough. */
const needWater = (s: Water) => {
  if (isEmpty(s)) return s.lid ? "Take the lid off, then fill the pot at the sink." : "The pot is empty. Fill it at the sink.";
  if (s.ice > 0.02) return "There is still ice. Put the pot on the stove to melt it.";
  return null;
};

const toBoil = (s: Water) => {
  if (s.where !== "stove") return "Tap the stove and put the pot on it.";
  if (!s.heat) return "Tap the stove and turn the heat on.";
  return "Keep watching the thermometer.";
};

export const MISSIONS: Mission[] = [
  {
    id: "ice",
    title: "Find some ice",
    task: "Put ice cubes into the pot.",
    learned: "Ice is water as a solid. A solid keeps its own shape. Look through the magnifier: its particles stay in their places and only wiggle.",
    done: (s) => s.ice > 0.9,
    hint: (s) => (isEmpty(s) ? "Ice is kept somewhere very cold. Tap the freezer." : "Empty the pot at the sink, then tap the freezer."),
  },
  {
    id: "melt",
    title: "Melt it",
    task: "Heat the ice until all of it has melted. Watch the thermometer.",
    predict: { question: "While the ice is melting, what will the thermometer do?", options: ["Stay at 0°C", "Shoot up quickly", "Go down"], answer: 0 },
    learned: "It stayed at 0°C until all the ice had melted! The heat was busy changing solid ice into liquid water. This change is called melting.",
    done: (s) => s.ice === 0 && s.liquid > 0.02,
    hint: (s) => (isEmpty(s) ? "The pot is empty. Get ice from the freezer again." : toBoil(s)),
  },
  {
    id: "boil",
    title: "Make it boil",
    task: "Keep heating until the water boils.",
    predict: { question: "At what temperature will the water boil?", options: ["50°C", "100°C", "200°C"], answer: 1 },
    learned: "Near sea level, water boils at 100°C. Bubbles of water vapour form all through it. Vapour is an invisible gas. The white mist you see is tiny water drops.",
    done: (s) => s.boilFor >= 2.5,
    hint: (s) => needWater(s) ?? toBoil(s),
  },
  {
    id: "catch",
    title: "Catch the escaping water",
    task: "Water is leaving the pot! Use the lid to catch some while it boils.",
    predict: { question: "What will you find under the lid?", options: ["Ice", "Nothing at all", "Drops of water"], answer: 2 },
    learned: "The vapour touched the cooler lid and turned back into drops of liquid water. This is condensation. Clouds form when vapour cools, too.",
    done: (s) => s.lid && s.drops >= 0.14,
    hint: (s) => needWater(s) ?? (s.where !== "stove" || !s.heat ? toBoil(s) : s.lid ? "Wait and watch the underside of the lid." : "Tap the lid and put it on the pot."),
  },
  {
    id: "freeze",
    title: "Make ice again",
    task: "Turn your water back into ice.",
    predict: { question: "Can the liquid water become ice again?", options: ["Yes, if it gets cold enough", "No, melting can't be undone"], answer: 0 },
    learned: "Water freezes at 0°C. Melting and freezing can be undone again and again. It is still water: only its state has changed.",
    done: (s) => s.where === "freezer" && s.liquid === 0 && s.ice > 0.1,
    hint: (s) => {
      if (isEmpty(s)) return s.lid ? "Take the lid off, then fill the pot at the sink." : "The water went into the air. Fill the pot at the sink.";
      return s.where === "freezer" ? "Wait for all the water to freeze." : "Tap the freezer and put the pot in it.";
    },
  },
  {
    id: "dry",
    title: "Dry it without the stove",
    task: "Dry the wet cloth. You are not allowed to use the stove! Try different places.",
    predict: { question: "Where will the wet cloth dry fastest?", options: ["Inside the cold fridge", "On the line in the sun", "Folded in a closed box"], answer: 1 },
    learned: "The cloth dried at about 30°C, far below 100°C. Water can leave a surface without boiling. This is evaporation. Warmth, moving air and spreading out all help.",
    setup: (s) => ({ ...s, heat: 0, cloth: { where: "bucket", wet: 1 } }),
    done: (s) => s.cloth.wet === 0,
    hint: (s) => (s.cloth.where === "line" ? "Watch the cloth. The sun is doing the work." : "Which place is warm and open to moving air? Tap the washing line."),
  },
];

const byId = (id: string) => MISSIONS.find((m) => m.id === id)!;

/** Grades 1 to 3: melting, freezing and drying, in simpler words. */
export const JUNIOR_MISSIONS: Mission[] = [
  { ...byId("ice"), task: "Put some ice into the pot.", learned: "Ice is frozen water. It is a solid, so it keeps its shape." },
  {
    ...byId("melt"),
    task: "Warm the ice until it has all melted.",
    predict: { question: "What will happen to the ice when it gets warm?", options: ["It will turn into liquid water", "It will turn into a rock", "Nothing"], answer: 0 },
    learned: "The ice melted into liquid water. Heat changes a solid into a liquid. This is called melting.",
  },
  {
    ...byId("freeze"),
    task: "Now turn the water back into ice.",
    predict: { question: "Where can water turn into ice?", options: ["In a very cold freezer", "On a hot stove"], answer: 0 },
    learned: "Cold changed the water back into ice. This is called freezing. It can melt and freeze again and again.",
  },
  {
    ...byId("dry"),
    task: "Dry the wet cloth without using the stove. Try different places.",
    predict: { question: "Where will a wet cloth dry fastest?", options: ["In the cold fridge", "On the line in the sun", "In a closed box"], answer: 1 },
    learned: "The sun and moving air dried the cloth. The water went into the air as a gas we can't see. This is evaporation.",
  },
];

/** What the magnifier and the banner call the change in the pot. */
export const CHANGE_NAMES: Record<Exclude<Change, null>, string> = {
  melting: "Melting: solid → liquid",
  boiling: "Boiling: liquid → gas",
  freezing: "Freezing: liquid → solid",
  dripping: "Condensing: gas → liquid",
};
