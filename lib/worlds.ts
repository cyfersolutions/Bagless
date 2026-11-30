// Each buddy has a whole village of their own. Everything that differs between
// villages is described here; the 3D scenes only read it.

import type { BuddyId, SubjectId } from "./content";
import {
  DOWNLOADS,
  animal as animal3d,
  character,
  fantasy,
  medieval,
  nature,
  space,
  spaceCraft,
  spaceCrew,
  spaceItem,
  town,
  townBuilding,
  townTexture,
  vehicle,
} from "./models";
import type { Sound } from "./audio";

type Vec3 = [number, number, number];

/** Lettering for a blank signboard on a model, placed in the model's own units. */
export type Plaque = { text: string; at: Vec3; size: [number, number] };

export type SignColours = { frame: string; planks: [string, string]; ink: string; shadow: string; side: string };

/** A model and how to show it. It is resized to fit `h` (height) and `w` (widest side). */
export type Model = {
  src: string;
  h?: number;
  w?: number;
  turn?: number;
  /** OBJ files only: the palette image to paint it with. */
  texture?: string;
  /** New colours, by material name. */
  colors?: Record<string, string>;
  /** Parts to leave out, by name. */
  hide?: string[];
  plaques?: Plaque[];
  /** Puts a small red cross on the front wall, for buildings that belong to a health town. */
  cross?: boolean;
};

/** A chapter house. "barn" and "keep" are assembled from the Town Kit pieces. */
export type House = Model | { kit: "cottage" | "barn" | "keep" };

export const isKit = (house: House): house is { kit: "cottage" | "barn" | "keep" } => "kit" in house;

/** Many copies of some models, scattered beside the path. */
export type Layer = {
  srcs: string[];
  count: number;
  seed: number;
  /** Closest and extra distance from the path. */
  near: number;
  spread: number;
  size: [number, number];
  /** `size` is a height in world units, not a multiple of the file's size. */
  byHeight?: boolean;
  shadows?: boolean;
};

/** One thing standing in the village. Tapping it says `say`. */
export type Feature = { model: Model; say?: string; sound?: Sound; turn?: number };

export type Kind = "animal" | "person" | "rover";

/** Someone or something that wanders about. */
export type Wanderer = {
  name: string;
  kind: Kind;
  height: number;
  sound?: Sound;
  speed?: number;
  /** A still model (rovers). */
  model?: Model;
  /** An animated character or animal file. */
  actor?: string;
  /** What a person says about themselves. */
  says?: string;
  /** New clothes colours, by material name. */
  colors?: Record<string, string>;
};

export type Walker = { src: string };

/** Places beside the path, as [distance sideways from the path, z]. */
export const SLOTS = {
  fountain: [6.6, 7.5],
  cart: [-4.6, -8.5],
  towerLeft: [-11.5, -10],
  towerRight: [11.5, -39],
  stallNear: [4.8, 4.2],
  stallFar: [-4.6, -42],
  camp: [-4.8, -27.5],
  seat: [5.6, -27],
  yardRight: [5.8, -55],
  yardLeft: [-5.6, -50],
  gate: [-5.4, 7],
  bank: [5.6, -9],
} as const;

export type Slot = keyof typeof SLOTS;

/** The picker stands one plant on each side, so a village needs two or more. */
type AtLeastTwo<T> = [T, T, ...T[]];

export type Interior = {
  background: string;
  /** Town Kit walls, or plain painted walls where a village has no indoor pieces. */
  walls: "stone" | "timber" | { wall: string; trim: string; floor: string };
  light: { sky: string; ground: string; torch: string };
  /** What each lesson's picture stands on. */
  stand: Model;
  props: (Feature & { at: Vec3 })[];
  /** People standing in the room. */
  people?: { who: Wanderer; at: Vec3; turn: number }[];
};

export type World = {
  id: BuddyId;
  name: string;
  sky: string;
  /** A night sky with stars. */
  stars?: boolean;
  light: { sky: string; ground: string; fill: number; sun: string; strength: number };
  ground: { base: string; specks: string[]; road: { base: string; specks: string[] }; verge: string; yard: string };
  paving: boolean;
  fence: string | null;
  lamp: Model;
  river: { water: string; ripple: string; bank: string; bridge: string; boat?: Feature; lilies?: boolean };
  /** The five chapter houses. */
  houses: [House, House, House, House, House];
  /** One building for each subject on the village green. */
  green: [House, House, House];
  sign: SignColours;
  layers: Layer[];
  /** Trees close to the path, which sway and can be tapped. */
  nearTrees: { models: AtLeastTwo<Model>; say: string };
  landmarks: (Feature & { slot: Slot })[];
  fields: string | null;
  cliffs: { rock: string; byHeight: boolean; size: number; tree: { src: string; size: number } | null };
  /** Eight places along the path, filled in this order. */
  wanderers: Wanderer[];
  walkers: [Walker, Walker];
  greenFeatures: { stall: Model; flag: Model; centre: Feature; extra: Feature; tower: Feature };
  /** Big things hovering beside the path, low enough for the camera to see. */
  floating?: { src: string; at: Vec3; size: number }[];
  interior: Interior;
};

const WOOD_SIGN: SignColours = { frame: "#4a2f1b", planks: ["#845a37", "#7a5232"], ink: "#ffe6ad", shadow: "#2c1a0d", side: "#3f2817" };

const layer = (srcs: string[], count: number, seed: number, near: number, spread: number, size: [number, number], more?: Partial<Layer>): Layer => ({
  srcs,
  count,
  seed,
  near,
  spread,
  size,
  ...more,
});

const kinds = (names: string[]) => names.map(nature);

/** Layers that start this close to the path are small enough to stand in open ground. */
export const smallLayers = (world: World) => world.layers.filter((l) => l.near < 5);

/** Woods, grass, flowers, bushes, stones and a few special things. */
const greenery = (woods: string[], flowers: string[], extras: string[], grass = 2100): Layer[] => [
  layer(kinds(woods), 340, 3, 14, 17, [2.4, 3.8]),
  layer(kinds(["grass", "grass_large", "grass_leafs"]), grass, 211, 2.3, 18, [1.3, 2.4], { shadows: false }),
  layer(kinds(flowers), flowers.length > 3 ? 320 : 170, 419, 2.5, 9, [1.4, 2.1]),
  layer(kinds(["plant_bush", "plant_bushDetailed", "plant_bushLarge"]), 110, 557, 3.2, 12, [1.5, 2.6]),
  layer(kinds(["rock_smallA", "stone_smallB", "rock_largeA", "stone_largeC"]), 70, 683, 2.8, 12, [1, 1.9]),
  layer(kinds(extras), 64, 797, 3.5, 9, [1.8, 2.6]),
];

const trees = (names: [string, string, ...string[]], h: number) => names.map((name): Model => ({ src: nature(name), h })) as AtLeastTwo<Model>;

const person = (name: string, file: string, says: string, more?: Partial<Wanderer>): Wanderer => ({
  name,
  kind: "person",
  actor: character(file),
  height: 1.9,
  speed: 0.8,
  says,
  ...more,
});

const animal = (name: string, file: string, height: number, sound?: Sound, speed?: number): Wanderer => ({
  name,
  kind: "animal",
  actor: animal3d(file),
  height,
  sound,
  speed,
});

/* ---------- Milo the wizard ---------- */

// There is one witch model, so each witch gets her own colours.
const witch = (says: string, clothes: string, hat: string): Wanderer =>
  person("Witch", "Witch", says, { height: 2.1, colors: { Clothes: clothes, Hat: hat } });

const WITCHES = [
  witch("I'm learning a new spell. Abracadabra!", "#6b3fa0", "#4a2a75"),
  witch("I stir my cauldron round and round.", "#2f7d5a", "#1f5a40"),
  witch("Look at my tall, pointy hat!", "#a8456b", "#7a2e4c"),
];

const wizard: World = {
  id: "wizard",
  name: "Magic Village",
  sky: "#8f93c4",
  light: { sky: "#d3d6ff", ground: "#5c5a80", fill: 1.8, sun: "#ffe0c2", strength: 2.1 },
  ground: {
    base: "#4f7350",
    specks: ["#3d5f45", "#648a5c", "#476a4a", "#77936a"],
    road: { base: "#8a7466", specks: ["#6e5a50", "#a8917f", "#5f4d45", "#9a8474"] },
    verge: "#55624a",
    yard: "#cbbcb0",
  },
  paving: true,
  fence: nature("fence_simple"),
  lamp: { src: town("lantern"), h: 2.5 },
  river: { water: "#4a5ea8", ripple: "#cfd6ff", bank: nature("rock_smallA"), bridge: nature("bridge_stoneRound"), lilies: true },
  houses: [
    { src: medieval("Fantasy House-BH2XHWUNmF"), h: 6.2 },
    { src: medieval("Fantasy Inn"), h: 5.6 },
    { src: medieval("Fantasy House-dcPho4SUA3"), h: 5.8 },
    { src: medieval("Blacksmith"), h: 5, w: 6.8 },
    { src: medieval("Bell Tower"), h: 7.4 },
  ],
  green: [
    { src: medieval("Fantasy House-BH2XHWUNmF"), h: 6 },
    { src: medieval("Fantasy Inn"), h: 5.2 },
    { src: medieval("Bell Tower"), h: 7 },
  ],
  sign: { frame: "#2e2148", planks: ["#55407e", "#4a3770"], ink: "#ffe58a", shadow: "#1c1330", side: "#241a3a" },
  layers: greenery(
    ["tree_default_dark", "tree_oak_dark", "tree_pineTallA_detailed", "tree_pineRoundC", "tree_detailed_dark", "tree_tall_dark"],
    ["flower_purpleA", "flower_purpleB"],
    ["mushroom_redGroup", "mushroom_redTall", "mushroom_tanTall", "stump_old"],
  ),
  nearTrees: { models: trees(["tree_default_dark", "tree_pineRoundB", "tree_oak_dark"], 3.4), say: "A tree in the magic wood!" },
  landmarks: [
    { slot: "fountain", model: { src: medieval("Well"), h: 2.7 }, say: "A wishing well!", sound: "splash" },
    { slot: "cart", model: { src: fantasy("Cauldron"), h: 1.5 }, say: "A big bubbling cauldron!", sound: "splash" },
    { slot: "towerLeft", model: { src: medieval("Mill"), h: 7.2 }, say: "A windmill!" },
    { slot: "towerRight", model: { src: medieval("Bell Tower"), h: 7.6 }, say: "A tall bell tower. Ding dong!" },
    { slot: "stallNear", model: { src: fantasy("Shelf_Small_Bottles"), w: 2.4 }, say: "Shelves full of magic bottles!" },
    { slot: "stallFar", model: { src: medieval("Market Stand"), h: 2.5 }, say: "A magic market stall!", turn: 0.4 },
    { slot: "camp", model: { src: DOWNLOADS.crystal, h: 1.9 }, say: "A sparkling magic crystal!" },
    { slot: "seat", model: { src: fantasy("BookStand"), h: 1.8 }, say: "A book of spells!" },
    { slot: "yardRight", model: { src: DOWNLOADS.crystal, h: 1.5 }, say: "A shiny crystal!", turn: 1.4 },
    { slot: "yardLeft", model: { src: medieval("Bonfire"), w: 1.9 }, say: "A warm campfire!" },
    { slot: "gate", model: { src: fantasy("Chest_Wood"), w: 1.6 }, say: "A treasure chest!", turn: 0.5 },
    { slot: "bank", model: { src: DOWNLOADS.crystal, h: 1.2 }, say: "A tiny crystal!", turn: 2.6 },
  ],
  fields: nature("crops_leafsStageB"),
  cliffs: { rock: nature("cliff_block_rock"), byHeight: false, size: 5, tree: { src: nature("tree_pineTallA_detailed"), size: 2.4 } },
  wanderers: [
    WITCHES[0],
    animal("Fox", "Fox", 1.1, "fox", 1.7),
    WITCHES[1],
    WITCHES[2],
    person("Goblin", "Goblin_Male", "I'm a friendly goblin. I love to learn!", { height: 1.7 }),
    animal("Wolf", "Wolf", 1.4, undefined, 1.1),
    person("Goblin", "Goblin_Female", "I like finding shiny crystals!", { height: 1.7 }),
    animal("Stag", "Stag", 2.3, "deer"),
  ],
  walkers: [{ src: character("Witch") }, { src: character("Elf") }],
  greenFeatures: {
    stall: { src: medieval("Market Stand-DGIM5HGISb"), h: 2.2 },
    flag: { src: DOWNLOADS.crystal, h: 1.5 },
    centre: { model: { src: medieval("Well"), h: 2.3 }, say: "A wishing well!", sound: "splash" },
    extra: { model: { src: fantasy("Cauldron"), h: 1.3 }, say: "A bubbling cauldron!" },
    tower: { model: { src: medieval("Mill"), h: 7 }, say: "A windmill!" },
  },
  interior: {
    background: "#1f1730",
    walls: "stone",
    light: { sky: "#e8dcff", ground: "#4a3a66", torch: "#c58bff" },
    stand: { src: fantasy("Stool"), h: 0.72 },
    props: [
      { at: [-5.9, 0, -3.9], model: { src: fantasy("Bookcase_2"), h: 3 }, say: "A tall bookcase!" },
      { at: [5.9, 0, -3.9], model: { src: fantasy("Bookcase_2"), h: 3 }, say: "So many books!" },
      { at: [-6.2, 0, -1.2], model: { src: fantasy("Cauldron"), h: 1.4 }, say: "A magic cauldron!", sound: "splash" },
      { at: [6.2, 0, -1], model: { src: fantasy("BookStand"), h: 1.8 }, say: "A book of spells!" },
      { at: [-6.3, 0, 2.4], model: { src: DOWNLOADS.crystal, h: 1.5 }, say: "A sparkling crystal!" },
      { at: [6.3, 0, 2.4], model: { src: fantasy("CandleStick_Stand"), h: 1.9 }, say: "Candles that give us light!" },
      { at: [-3.6, 0, -4.2], model: { src: fantasy("Chest_Wood"), w: 1.5 }, say: "A treasure chest!" },
      { at: [3.6, 0, -4.2], model: { src: fantasy("Shelf_Small_Bottles"), w: 2 }, say: "Little magic bottles!" },
    ],
    people: [{ who: WITCHES[1], at: [-2.2, 0, -3.9], turn: 0.35 }],
  },
};

/* ---------- Cody the cowboy ---------- */

/** The saloon's two name boards, relettered: this is a shop in a children's town. */
const GENERAL_STORE: Model = {
  src: DOWNLOADS.saloon,
  h: 6.8,
  hide: ["Text.002", "Text.003"],
  plaques: [
    { text: "GENERAL", at: [0.46, 8.55, 3.44], size: [3.1, 0.62] },
    { text: "STORE", at: [0.46, 4.7, 4.29], size: [3.1, 0.66] },
  ],
};

/** Browns that turn the medieval buildings into timber ranch buildings. */
const RANCH = {
  RoofTiles: "#7a3f24",
  RoofTiles_Red: "#8c4526",
  Plaster: "#d9a96c",
  Beige: "#c8945c",
  Stone_Light: "#b88a62",
  Stone_Dark: "#8a6244",
  Stone: "#a37a55",
};

const cowboy: World = {
  id: "cowboy",
  name: "Cowboy Town",
  sky: "#f2d4a6",
  light: { sky: "#fff0d6", ground: "#a8794a", fill: 1.55, sun: "#ffd29a", strength: 2.8 },
  ground: {
    base: "#d3a668",
    specks: ["#b98c52", "#e3bd82", "#c4975b", "#a97f4b"],
    road: { base: "#a8754a", specks: ["#8a5d38", "#c0905f", "#7a5232", "#b5825a"] },
    verge: "#b78a55",
    yard: "#eed3a8",
  },
  paving: false,
  fence: nature("fence_simpleHigh"),
  lamp: { src: town("lantern"), h: 2.5 },
  river: { water: "#5f94a0", ripple: "#e8f4ee", bank: nature("stone_smallB"), bridge: nature("bridge_woodRound") },
  houses: [GENERAL_STORE, { src: medieval("Fantasy Stable"), h: 4, w: 7, colors: RANCH }, { src: medieval("Fantasy Sawmill"), h: 4.8, w: 6.8, colors: RANCH }, { kit: "barn" }, { src: medieval("Blacksmith"), h: 5, w: 6.8, colors: RANCH }],
  green: [GENERAL_STORE, { src: medieval("Fantasy Stable"), h: 4, w: 6.8, colors: RANCH }, { kit: "barn" }],
  sign: WOOD_SIGN,
  layers: [
    layer(kinds(["cactus_tall", "cactus_short"]), 190, 3, 10, 20, [1.8, 4], { byHeight: true }),
    layer(kinds(["rock_largeA", "stone_largeC", "stone_largeE", "rock_smallA"]), 220, 109, 9, 22, [1.4, 3.4]),
    layer(kinds(["grass", "grass_leafs"]), 520, 211, 2.3, 18, [1.1, 1.9], { shadows: false }),
    layer(kinds(["cactus_short", "cactus_tall"]), 60, 557, 3.6, 8, [0.8, 1.9], { byHeight: true }),
    layer(kinds(["stone_smallB", "rock_smallA"]), 110, 683, 2.8, 12, [1, 2]),
    layer(kinds(["log", "stump_old", "log_stack"]), 36, 797, 3.5, 9, [1.8, 2.6]),
  ],
  nearTrees: { models: [{ src: nature("cactus_tall"), h: 2.6 }, { src: nature("cactus_short"), h: 1.8 }], say: "A cactus. Careful, it is prickly!" },
  landmarks: [
    { slot: "fountain", model: { src: medieval("Well"), h: 2.7 }, say: "A water well!", sound: "splash" },
    { slot: "cart", model: { src: medieval("Cart"), h: 1.8 }, say: "A cowboy cart!", turn: 0.7 },
    { slot: "stallNear", model: { src: fantasy("Barrel"), h: 1.4 }, say: "A wooden barrel!" },
    { slot: "stallFar", model: { src: fantasy("FarmCrate_Apple"), w: 1.7 }, say: "A box of apples!" },
    { slot: "camp", model: { src: nature("campfire_stones"), w: 1.7 }, say: "A campfire, where cowboys tell stories!" },
    { slot: "seat", model: { src: nature("tent_detailedOpen"), w: 2.6 }, say: "A tent for camping!", turn: -0.5 },
    { slot: "yardRight", model: { src: DOWNLOADS.hay, h: 1.6 }, say: "Hay for the horses!" },
    { slot: "yardLeft", model: { src: DOWNLOADS.hay, h: 1.4 }, say: "A bundle of hay!", turn: 1.2 },
    { slot: "gate", model: { src: nature("cactus_tall"), h: 2.4 }, say: "A cactus!" },
    { slot: "bank", model: { src: medieval("Crate"), h: 1 }, say: "A wooden crate!" },
  ],
  fields: nature("crops_cornStageC"),
  cliffs: { rock: nature("cliff_block_rock"), byHeight: false, size: 5.6, tree: null },
  wanderers: [
    animal("Cow", "Cow", 2, "cow"),
    animal("Dog", "ShibaInu", 1.1, "dog", 1.7),
    animal("Horse", "Horse", 2.4, "horse", 1.3),
    animal("Donkey", "Donkey", 1.9, "donkey"),
    animal("Bull", "Bull", 2.1, "cow", 0.7),
    animal("Horse", "Horse_White", 2.4, "horse", 1.4),
    animal("Horse", "Horse", 2.4, "horse", 1.2),
    animal("Cow", "Cow", 1.9, "cow", 0.7),
  ],
  walkers: [{ src: character("Cowboy_Female") }, { src: character("Casual3_Male") }],
  greenFeatures: {
    stall: { src: medieval("Cart"), h: 2 },
    flag: { src: DOWNLOADS.hay, h: 1.4 },
    centre: { model: { src: medieval("Well"), h: 2.3 }, say: "A water well!", sound: "splash" },
    extra: { model: { src: nature("tent_detailedOpen"), w: 2.6 }, say: "A tent for camping!" },
    tower: { model: { src: nature("cactus_tall"), h: 5 }, say: "A very tall cactus!" },
  },
  interior: {
    background: "#2c1d12",
    walls: "timber",
    light: { sky: "#fff0d8", ground: "#6b4a30", torch: "#ffb45e" },
    stand: { src: fantasy("Barrel"), h: 0.75 },
    props: [
      { at: [-6.1, 0, -3.8], model: { src: fantasy("Barrel"), h: 1.5 }, say: "A wooden barrel!" },
      { at: [-5, 0, -4.1], model: { src: fantasy("Barrel"), h: 1.2 }, say: "Another barrel!" },
      { at: [6, 0, -3.8], model: { src: fantasy("Crate_Wooden"), h: 1.4 }, say: "A big wooden crate!" },
      { at: [-6.2, 0, -0.6], model: { src: DOWNLOADS.hay, h: 1.5 }, say: "Hay for the horses!" },
      { at: [6.2, 0, -0.8], model: { src: fantasy("FarmCrate_Carrot"), w: 1.5 }, say: "A box of carrots!" },
      { at: [-6.3, 0, 2.5], model: { src: town("lantern"), h: 2.6 }, say: "A lamp. It gives us light!" },
      { at: [6.3, 0, 2.5], model: { src: town("lantern"), h: 2.6 }, say: "A lamp. It gives us light!" },
      { at: [3.8, 0, -4.1], model: { src: fantasy("Bucket_Wooden_1"), h: 0.8 }, say: "A wooden bucket!" },
    ],
  },
};

/* ---------- Doctor Ben ---------- */

// Gentle, everyday reasons for a visit, so that seeing a doctor sounds normal.
const PATIENTS = {
  knee: person("Patient", "Casual2_Male", "I bumped my knee. The doctor will help me."),
  cough: person("Patient", "Casual2_Female", "I have a cough, so I cover my mouth."),
  checkUp: person("Patient", "Casual_Bald", "I'm here for my check-up."),
  tummy: person("Patient", "Casual3_Male", "My tummy hurt, so I told a grown-up."),
};

// The building and vehicle files carry no colours of their own, so they are given here.
const building = (name: string, palette: string, size: Pick<Model, "h" | "w">, cross = false): Model => ({
  src: townBuilding(name),
  texture: townTexture(palette),
  ...size,
  ...(cross ? { cross } : {}),
});

// The hospital's model already has its own red cross, so the other buildings get one to match.
const HOSPITAL = building("Hospital", "Hotel", { h: 6.8 });
const COTTAGE = building("House", "HouseTexture3", { h: 4.6 }, true);
const PHARMACY = building("Shop", "Shop", { h: 3.8, w: 6.4 }, true);
const FAMILY_HOUSE = building("House3", "HouseTexture4", { h: 5.8 }, true);
const FLATS = building("Flat", "HouseTexture3", { h: 6.6 }, true);

const ride = (name: string, colors: Record<string, string>, size: Pick<Model, "h" | "w">, turn?: number): Model => ({
  src: vehicle(name),
  colors,
  turn,
  ...size,
});

const TYRE = "#222226";
const AMBULANCE = ride("Ambulance", { Material: TYRE, Bumper: "#2b2b2e", Grey: "#9aa0a6", Lights: "#ffe27a", Red: "#e8402f", White: "#f4f4f2", Windows: "#5fb4ff" }, { w: 3.8 });
export const SCHOOL_BUS = ride("SchoolBus", { Bumper: "#2b2b2e", Details: "#2b2b2e", Lights: "#fff2b0", Wheel: TYRE, Windows: "#35d6f0", Yellow: "#ffcc33" }, { w: 4.4 });
const BICYCLE = ride("Bicycle", { Bike: "#e8402f", Handle: TYRE, "Material.003": TYRE, Wheel: TYRE }, { w: 1.9 }, Math.PI / 2);
const CONE = ride("TrafficCone", { Orange: "#ff7a1f", White: "#f4f4f2" }, { h: 0.9 });
const LIGHT = ride("TrafficLight", { TrafficLight: "#6f757c", Red: "#e8402f", Yellow: "#ffcc33", Green: "#3fc25a" }, { h: 3.2 }, -Math.PI / 2);
const ROAD_SIGN = ride("TrafficSign2", { Border: "#d8dde2", Pole: "#8d9298", Sign: "#e8402f" }, { h: 2.2 }, Math.PI / 2);
const TAXI: Model = { src: vehicle("Taxi"), texture: encodeURI("/assets/models/vehicles/Blends/TaxiTexture.png"), w: 3.4, turn: Math.PI / 2 };

const doctor: World = {
  id: "doctor",
  name: "Health Town",
  sky: "#c9e8f6",
  light: { sky: "#f4fbff", ground: "#8a9a72", fill: 1.8, sun: "#fff3da", strength: 2.5 },
  ground: {
    base: "#78a64c",
    specks: ["#638f3c", "#8dba5e", "#6c9a44", "#9cc46c"],
    road: { base: "#6c7178", specks: ["#5d6269", "#7c8189", "#54585f", "#868b92"] },
    verge: "#c9ccc8",
    yard: "#9a9ea4",
  },
  paving: false,
  fence: nature("fence_simple"),
  lamp: { src: town("lantern"), h: 2.5 },
  river: { water: "#3f93b8", ripple: "#dff6ff", bank: nature("stone_smallB"), bridge: nature("bridge_stoneRound"), lilies: true },
  houses: [HOSPITAL, COTTAGE, PHARMACY, FAMILY_HOUSE, FLATS],
  green: [COTTAGE, HOSPITAL, PHARMACY],
  sign: { frame: "#d8402f", planks: ["#ffffff", "#f3f6f8"], ink: "#c9301f", shadow: "#f2c1bb", side: "#a52c1f" },
  layers: greenery(
    ["tree_default", "tree_oak", "tree_detailed", "tree_fat", "tree_simple", "tree_pineRoundA"],
    ["flower_redA", "flower_yellowB", "flower_purpleA", "flower_yellowC", "flower_redC"],
    ["plant_bushLarge", "plant_bushDetailed", "plant_bush", "log"],
    1200,
  ),
  nearTrees: { models: trees(["tree_default", "tree_oak", "tree_fat"], 3.4), say: "Trees help keep our air clean!" },
  landmarks: [
    { slot: "fountain", model: AMBULANCE, say: "An ambulance! It takes people to the hospital.", turn: -0.6 },
    { slot: "cart", model: BICYCLE, say: "A bicycle! Riding it keeps us strong." },
    { slot: "towerLeft", model: SCHOOL_BUS, say: "A yellow school bus!" },
    { slot: "towerRight", model: building("Bank", "HouseTexture1", { h: 5.4 }), say: "A big building with tall columns!" },
    { slot: "stallNear", model: { src: DOWNLOADS.firstAid, h: 1.3 }, say: "A first aid kit. It helps with little hurts!" },
    { slot: "stallFar", model: TAXI, say: "A yellow taxi!" },
    { slot: "camp", model: LIGHT, say: "A traffic light. Red means stop!" },
    { slot: "seat", model: ROAD_SIGN, say: "A road sign!" },
    { slot: "yardRight", model: AMBULANCE, say: "Another ambulance, ready to help!", turn: 0.5 },
    { slot: "yardLeft", model: { src: DOWNLOADS.stethoscope, w: 2 }, say: "A stethoscope! Doctors use it to hear your heart." },
    { slot: "gate", model: CONE, say: "An orange cone!" },
    { slot: "bank", model: CONE, say: "A cone with white stripes!" },
  ],
  fields: nature("crop_carrot"),
  cliffs: { rock: nature("cliff_block_rock"), byHeight: false, size: 5, tree: { src: nature("tree_pineTallA_detailed"), size: 2.4 } },
  wanderers: [
    PATIENTS.knee,
    person("Nurse", "Doctor_Female_Young", "I help the doctors look after people.", { colors: { Main: "#bfe6e3" } }),
    PATIENTS.cough,
    PATIENTS.checkUp,
    person("Doctor", "Doctor_Female_Old", "Washing our hands helps to keep germs away!"),
    PATIENTS.tummy,
    person("Visitor", "Casual_Female", "I'm visiting my friend, to cheer them up!"),
    person("Doctor", "Doctor_Male_Old", "Healthy food helps us grow strong!"),
  ],
  walkers: [{ src: character("Doctor_Female_Young") }, { src: character("Casual3_Female") }],
  greenFeatures: {
    stall: { src: medieval("Market Stand-DGIM5HGISb"), h: 2.2, colors: { RoofTiles_Red: "#d8402f", Beige: "#ffffff" } },
    flag: { src: DOWNLOADS.firstAid, h: 1.2 },
    centre: { model: { src: town("fountain-round"), w: 3 }, say: "A fountain, full of water!", sound: "splash" },
    extra: { model: AMBULANCE, say: "An ambulance!" },
    tower: { model: building("Flat2", "HouseTexture2", { h: 6.4 }), say: "A tall block of homes!" },
  },
  interior: {
    background: "#a9cdd9",
    walls: { wall: "#e8f4f6", trim: "#4fb0ac", floor: "#c3dde0" },
    light: { sky: "#ffffff", ground: "#9bb8bd", torch: "#fff4e0" },
    stand: { src: fantasy("Stool"), h: 0.72, colors: { MI_Trim_Furniture: "#ffffff" } },
    props: [
      { at: [-5.8, 0, -3], model: { src: nature("bed"), w: 2.6 }, say: "A bed. Rest helps us get better!" },
      { at: [5.8, 0, -3], model: { src: nature("bed"), w: 2.6 }, say: "A comfy bed!" },
      { at: [-3.7, 0, -4.2], model: { src: DOWNLOADS.firstAid, h: 1.1 }, say: "A first aid kit!" },
      { at: [3.7, 0, -4.2], model: { src: DOWNLOADS.stethoscope, w: 1.7 }, say: "A stethoscope, to hear your heart!" },
      { at: [-6.3, 0, 0.2], model: { src: nature("pot_large"), h: 0.9 }, say: "A plant pot!" },
      { at: [6.3, 0, 0.2], model: { src: nature("plant_bushDetailed"), h: 1.2 }, say: "A green plant!" },
      { at: [-6.3, 0, 2.6], model: { src: town("lantern"), h: 2.6 }, say: "A lamp. It gives us light!" },
      { at: [6.3, 0, 2.6], model: { src: town("lantern"), h: 2.6 }, say: "A lamp. It gives us light!" },
    ],
    people: [
      { who: PATIENTS.knee, at: [-2.2, 0, -3.9], turn: 0.35 },
      { who: person("Nurse", "Doctor_Female_Young", "I'm here to help you feel better.", { colors: { Main: "#bfe6e3" } }), at: [2.2, 0, -3.9], turn: -0.35 },
    ],
  },
};

/* ---------- Finn the astronaut ---------- */

const dome = (name: string, size: Pick<Model, "h" | "w">): Model => ({ src: space(name), ...size });
const rover = (name: string, file: string, height: number, speed: number): Wanderer => ({
  name,
  kind: "rover",
  height,
  speed,
  model: { src: spaceCraft(file), h: height },
});

const SPACE_TREES = ["Tree_Blob_1", "Tree_Blob_2", "Tree_Floating_1", "Tree_Light_1", "Tree_Spiral_1", "Tree_Swirl_1", "Tree_Spikes_1", "Tree_Lava_1"];

const astronaut: World = {
  id: "astronaut",
  name: "Space Station",
  sky: "#171a3d",
  stars: true,
  light: { sky: "#c3ccff", ground: "#5a4a72", fill: 1.9, sun: "#fff0e0", strength: 2.4 },
  ground: {
    base: "#8b7f9c",
    specks: ["#766a87", "#a094b0", "#7f7391", "#b0a5bd"],
    road: { base: "#4d5168", specks: ["#40445a", "#5d617a", "#383c50", "#686c86"] },
    verge: "#6d6486",
    yard: "#a9aec6",
  },
  paving: false,
  fence: null,
  lamp: { src: space("Tree_Light_2"), h: 2.4 },
  river: { water: "#5c3fb5", ripple: "#bff4ff", bank: space("Rock_1"), bridge: nature("bridge_stoneRound") },
  houses: [dome("House_Single", { h: 4.8 }), dome("Base_Large", { h: 4.2, w: 7 }), dome("House_Long", { h: 4.8 }), dome("GeodesicDome", { h: 4.4, w: 7 }), dome("House_Cylinder", { h: 5, w: 6.6 })],
  green: [dome("House_Single", { h: 4.4 }), dome("GeodesicDome", { h: 4, w: 6.4 }), dome("House_Cylinder", { h: 4.6, w: 6 })],
  sign: { frame: "#101c34", planks: ["#1f3a63", "#1b3257"], ink: "#8ff0ff", shadow: "#071022", side: "#0c1528" },
  layers: [
    layer(SPACE_TREES.map(space), 170, 3, 14, 17, [2.8, 5.4], { byHeight: true }),
    layer(["Grass_1", "Grass_2", "Grass_3"].map(space), 220, 211, 2.8, 16, [0.35, 0.8], { byHeight: true, shadows: false }),
    layer(["Plant_1", "Plant_2", "Plant_3"].map(space), 110, 419, 3, 10, [0.7, 1.4], { byHeight: true }),
    layer(["Bush_1", "Bush_2", "Bush_3"].map(space), 60, 557, 3.4, 11, [0.6, 1.2], { byHeight: true }),
    layer(["Rock_1", "Rock_2", "Rock_3", "Rock_4"].map(space), 110, 683, 3, 13, [0.4, 1.5], { byHeight: true }),
  ],
  nearTrees: {
    models: [
      { src: space("Tree_Light_1"), h: 3.4 },
      { src: space("Tree_Spiral_2"), h: 3.4 },
      { src: space("Tree_Blob_3"), h: 3.4 },
    ],
    say: "A space plant!",
  },
  landmarks: [
    { slot: "fountain", model: { src: spaceCraft("Spaceship_FinnTheFrog"), w: 4.6 }, say: "A spaceship, ready to fly!", turn: -2 },
    { slot: "cart", model: { src: spaceItem("Pickup_Jar"), h: 1.3 }, say: "A glowing space jar!" },
    { slot: "towerLeft", model: { src: space("Roof_Radar"), h: 5 }, say: "A radar dish. It listens to space!" },
    { slot: "towerRight", model: { src: space("Roof_Antenna"), h: 6.4 }, say: "A tall antenna, for talking to Earth!" },
    { slot: "stallNear", model: { src: space("SolarPanel_Ground"), h: 1.5 }, say: "A solar panel. It gets power from the Sun!" },
    { slot: "stallFar", model: { src: space("SolarPanel_Structure"), h: 2.4 }, say: "Big solar panels!", turn: 0.6 },
    { slot: "camp", model: { src: spaceItem("Pickup_Sphere"), h: 1.2 }, say: "A space power ball!" },
    { slot: "seat", model: { src: spaceCraft("Spaceship_RaeTheRedPanda"), w: 3.6 }, say: "Another spaceship!", turn: -1.2 },
    { slot: "yardRight", model: { src: spaceItem("Pickup_Crate"), h: 1.2 }, say: "A box of space supplies!" },
    { slot: "yardLeft", model: { src: space("Rock_Large_2"), w: 3 }, say: "A big space rock!" },
    { slot: "gate", model: { src: spaceItem("Pickup_Crate"), h: 1 }, say: "A space crate!", turn: 0.5 },
    { slot: "bank", model: { src: space("Rock_2"), h: 1.2 }, say: "A moon rock!" },
  ],
  fields: null,
  cliffs: { rock: space("Rock_Large_1"), byHeight: true, size: 5.5, tree: { src: space("Tree_Floating_2"), size: 4 } },
  wanderers: [
    rover("Rover", "Rover_Round", 1.9, 1.1),
    rover("Rover", "Rover_1", 1.7, 0.8),
    rover("Rover", "Rover_2", 1.7, 0.9),
    rover("Rover", "Rover_Round", 1.6, 1.3),
    rover("Rover", "Rover_1", 1.8, 0.7),
    rover("Rover", "Rover_Round", 1.5, 1.4),
    rover("Rover", "Rover_2", 1.8, 0.8),
    rover("Rover", "Rover_1", 1.6, 1),
  ],
  walkers: [{ src: spaceCrew("Astronaut_FernandoTheFlamingo") }, { src: spaceCrew("Astronaut_RaeTheRedPanda") }],
  greenFeatures: {
    stall: { src: space("SolarPanel_Ground"), h: 1.8 },
    flag: { src: space("Roof_Antenna"), h: 2.4 },
    centre: { model: { src: spaceCraft("Spaceship_FinnTheFrog"), w: 3.6 }, say: "Finn's spaceship!" },
    extra: { model: { src: spaceCraft("Rover_Round"), h: 2 }, say: "A space rover!" },
    tower: { model: { src: space("Roof_Radar"), h: 5.4 }, say: "A radar dish!" },
  },
  floating: [
    { src: space("Planet_1"), at: [-13, 3.5, -7], size: 3.6 },
    { src: space("Planet_4"), at: [14, 4.5, -24], size: 3 },
    { src: space("Planet_8"), at: [-14, 4, -45], size: 2.8 },
    { src: space("Planet_2"), at: [13, 4, -63], size: 3.4 },
  ],
  interior: {
    background: "#0f1330",
    walls: { wall: "#59668a", trim: "#7fe3ff", floor: "#3b445f" },
    light: { sky: "#d6e4ff", ground: "#323a5c", torch: "#7fe3ff" },
    stand: { src: spaceItem("Pickup_Crate"), h: 0.72 },
    props: [
      { at: [-5.9, 0, -3.6], model: { src: space("Roof_Radar"), h: 2.4 }, say: "A radar dish!" },
      { at: [5.9, 0, -3.6], model: { src: space("Roof_Antenna"), h: 3 }, say: "An antenna!" },
      { at: [-6.2, 0, -0.6], model: { src: spaceItem("Pickup_Jar"), h: 1.3 }, say: "A glowing space jar!" },
      { at: [6.2, 0, -0.8], model: { src: spaceItem("Pickup_Sphere"), h: 1.2 }, say: "A power ball!" },
      { at: [-6.3, 0, 2.4], model: { src: spaceItem("Pickup_Crate"), h: 1.2 }, say: "A space crate!" },
      { at: [6.3, 0, 2.4], model: { src: space("SolarPanel_Ground"), h: 1.4 }, say: "A solar panel!" },
      { at: [-3.7, 0, -4.1], model: { src: space("Planet_3"), h: 1.3 }, say: "A model of a planet!" },
      { at: [3.7, 0, -4.1], model: { src: space("Planet_6"), h: 1.3 }, say: "Another planet!" },
    ],
  },
};

export const WORLDS: Record<BuddyId, World> = { wizard, cowboy, doctor, astronaut };

/** What someone wandering by says, to match what is being learned. */
/** What the people and animals along the path say in the older classes' worlds. */
const SUBJECT_LINES: Partial<Record<SubjectId, string[]>> = {
  science: ["Did you know? Ice is solid water.", "Did you know? Plants need light to stay healthy.", "Did you know? Water vapour is a gas you can't see.", "Did you know? Friction slows rolling things."],
  maths: ["Maths is all around us!", "Can you count in twos? Two, four, six, eight!", "A square has four equal sides.", "Half of ten is five."],
  english: ["Every story starts with a word!", "Can you think of a word that rhymes with cat?", "Reading a little every day helps a lot.", "Names start with capital letters."],
  health: ["Wash your hands before you eat!", "Water is a great drink.", "Try a new vegetable this week!", "Moving and playing helps keep us strong."],
};

export function wandererLine({ name, kind, says = "" }: Wanderer, subject: SubjectId) {
  const thing = name.toLowerCase();
  const facts = SUBJECT_LINES[subject];
  if (facts) {
    const fact = facts[name.length % facts.length];
    return says ? `${fact} ${says}` : fact;
  }
  const lesson =
    subject === "letters"
      ? `${name[0]} is for ${name}!`
      : subject === "numbers"
        ? `Here is one ${thing}! Can you count ${kind === "rover" ? "the wheels" : kind === "person" ? "my hands" : "my legs"}?`
        : kind === "rover"
          ? "My wheels are round, like circles!"
          : `I'm a ${thing}. My eyes are round, like circles!`;
  return says ? `${lesson} ${says}` : lesson;
}
