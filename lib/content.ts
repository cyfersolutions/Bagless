// All lesson content lives here, so it can be reviewed or translated in one place.

import { conveyor, popping, type AnyGame } from "./games/engine";
import { colourOf, colourRound, letterRound, numberRound, shapeRound } from "./games/library";
import { sample, shuffle } from "./random";
import { JUNIOR_SUBJECTS, SENIOR_HEALTH, SENIOR_MATHS, SENIOR_SCHOOL } from "./school";

export { shuffle };

export type BuddyId = "wizard" | "cowboy" | "doctor" | "astronaut";
export type SubjectId = "letters" | "numbers" | "shapes" | "science" | "maths" | "english" | "health";
export type LevelId = "kg" | "junior" | "senior";
export type ShapeName = "circle" | "triangle" | "square" | "star" | "heart";

export type Buddy = { id: BuddyId; name: string; hello: string; color: string; accent: string };

export const BUDDIES: Buddy[] = [
  { id: "wizard", name: "Milo", hello: "Hi! I'm Milo the wizard. Let's learn some magic!", color: "#7b52c9", accent: "#e6dafb" },
  { id: "cowboy", name: "Cody", hello: "Howdy! I'm Cody the cowboy. Let's ride!", color: "#bd6a24", accent: "#ffe2bd" },
  { id: "doctor", name: "Ben", hello: "Hello! I'm Doctor Ben. Let's learn and stay healthy!", color: "#1f8f8a", accent: "#cdf1ee" },
  { id: "astronaut", name: "Finn", hello: "Hi! I'm Finn the astronaut. Ready for blast off?", color: "#3567c9", accent: "#d6e4ff" },
];

export const buddyById = (id: BuddyId) => BUDDIES.find((b) => b.id === id) ?? BUDDIES[0];

/** A picture. Quizzes and games are built from these so non-readers can play. */
export type Visual =
  | { kind: "glyph"; text: string }
  /** A written answer, for children who read. */
  | { kind: "text"; text: string }
  | { kind: "emoji"; emoji: string; count?: number }
  | { kind: "shape"; shape: ShapeName; color: string };

export type Question = { prompt: string; options: Visual[]; answer: number };
export type StoryPage = { visual: Visual; text: string; /** A word to learn to read, shown large. */ word?: string };

export type Game =
  | { type: "rounds"; prompt: string; rounds: Question[] }
  /** A keyboard game with the buddy: a conveyor belt or balloons. */
  | { type: "mini"; prompt: string; game: () => AnyGame }
  /** Hands-on missions in a 3D scene. `lab` names the activity. */
  | { type: "lab"; lab: string; prompt: string };

export type Lesson = {
  id: string;
  title: string;
  badge: string;
  /** The object that stands for this lesson in the village. */
  icon: Visual;
  /** The "Play" part is a hands-on experiment. */
  experiment?: boolean;
  /** The name its story videos are saved under, when it isn't the lesson's id. */
  clips?: string;
  story: StoryPage[];
  /** Built on demand so every replay is shuffled differently. */
  makeGame: () => Game;
  makeQuiz: () => Question[];
};

export type Chapter = {
  id: string;
  title: string;
  glyph: string;
  lessons: Lesson[];
};

export type Subject = {
  id: SubjectId;
  name: string;
  worldName: string;
  color: string;
  deep: string;
  floaters: string[];
  /** Writing on the signboard beside the building on the village green. Defaults to the first floater. */
  sign?: string;
  chapters: Chapter[];
};

function question(prompt: string, correct: Visual, wrong: Visual[]): Question {
  const options = shuffle([correct, ...wrong]);
  return { prompt, options, answer: options.indexOf(correct) };
}

const glyph = (text: string): Visual => ({ kind: "glyph", text });
const pic = (emoji: string, count = 1): Visual => ({ kind: "emoji", emoji, count });
const shape = (name: ShapeName, color: string): Visual => ({ kind: "shape", shape: name, color });

/* ---------- Letters ---------- */

const WORDS: [letter: string, word: string, emoji: string][] = [
  ["A", "Apple", "🍎"], ["B", "Ball", "⚽"], ["C", "Cat", "🐱"], ["D", "Duck", "🦆"], ["E", "Egg", "🥚"],
  ["F", "Fish", "🐟"], ["G", "Goat", "🐐"], ["H", "Hat", "🎩"], ["I", "Insect", "🐞"], ["J", "Juice", "🧃"],
  ["K", "Kite", "🪁"], ["L", "Lion", "🦁"], ["M", "Moon", "🌙"], ["N", "Nose", "👃"], ["O", "Orange", "🍊"],
  ["P", "Pig", "🐷"], ["Q", "Queen", "👸"], ["R", "Rabbit", "🐰"], ["S", "Sun", "☀️"], ["T", "Tree", "🌳"],
  ["U", "Umbrella", "☂️"], ["V", "Violin", "🎻"], ["W", "Whale", "🐳"], ["X", "X-ray", "🩻"], ["Y", "Yo-yo", "🪀"],
  ["Z", "Zebra", "🦓"],
];

function letterLesson(index: number): Lesson {
  const [letter, word, emoji] = WORDS[index];
  const others = WORDS.filter((w) => w[0] !== letter);
  const small = letter.toLowerCase();
  return {
    id: `letter-${small}`,
    title: `${letter} is for ${word}`,
    badge: letter,
    icon: pic(emoji),
    story: [
      { visual: glyph(letter), text: `This is the letter ${letter}.` },
      { visual: glyph(small), text: `This is little ${letter}.` },
      { visual: pic(emoji), text: `${letter} is for ${word}!`, word },
      { visual: glyph(`${letter}${small}`), text: `Big ${letter} and little ${letter} are best friends.` },
    ],
    makeGame: () => {
      const balloons = index % 2 === 0;
      return {
        type: "mini",
        prompt: balloons ? `Pop the letter ${letter}!` : `Grab the letter ${letter}!`,
        game: () => (balloons ? popping(`Letter ${letter} balloons`, [letterRound(letter, 5, "Pop")], 0.5, { big: true }) : conveyor(`Letter ${letter} factory`, [letterRound(letter, 5, "Grab")], 1, "market", true)),
      };
    },
    makeQuiz: () => [
      question(`Which one is the letter ${letter}?`, glyph(letter), sample(others, 2).map((w) => glyph(w[0]))),
      question(`Which picture starts with ${letter}?`, pic(emoji), sample(others, 2).map((w) => pic(w[2]))),
      question(`Find little ${letter}.`, glyph(small), sample(others, 2).map((w) => glyph(w[0].toLowerCase()))),
    ],
  };
}

const letterChapter = (id: string, title: string, from: number, to: number): Chapter => ({
  id,
  title,
  // The sign shows the whole range, such as "A–E".
  glyph: `${WORDS[from][0]}–${WORDS[to][0]}`,
  lessons: Array.from({ length: to - from + 1 }, (_, i) => letterLesson(from + i)),
});

/* ---------- Numbers ---------- */

const NUMBER_NAMES = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const COUNTABLES = ["🍎", "🦆", "⭐", "🐝", "🎈", "🐟", "🌸", "🥕", "🍓", "🐤"];

const otherNumbers = (n: number, count: number) =>
  sample(Array.from({ length: 10 }, (_, i) => i + 1).filter((x) => x !== n), count);

function numberLesson(n: number): Lesson {
  const name = NUMBER_NAMES[n - 1];
  const thing = COUNTABLES[n - 1];
  return {
    id: `number-${n}`,
    title: `Number ${n}`,
    badge: String(n),
    icon: pic(thing, n),
    story: [
      { visual: glyph(String(n)), text: `This is number ${name}.`, word: name },
      { visual: pic(thing, n), text: `Let's count to ${name}!` },
      { visual: pic("✋", n > 5 ? 2 : 1), text: `Can you show ${name} with your fingers?` },
      { visual: pic(thing, n), text: `${name}! Great counting!` },
    ],
    makeGame: () => {
      const belt = n % 2 === 1;
      return {
        type: "mini",
        prompt: belt ? `Grab number ${name}!` : `Pop number ${name}!`,
        game: () => (belt ? conveyor(`Number ${n} factory`, [numberRound(n, 5, "Grab")], 1, "market", true) : popping(`Number ${n} balloons`, [numberRound(n, 5, "Pop")], 0.5, { big: true })),
      };
    },
    makeQuiz: () => [
      question(`Which one is number ${name}?`, glyph(String(n)), otherNumbers(n, 2).map((x) => glyph(String(x)))),
      question(`Which group has ${name}?`, pic(thing, n), otherNumbers(n, 2).map((x) => pic(thing, x))),
      question("How many do you see? Tap the group that matches.", pic("⭐", n), otherNumbers(n, 2).map((x) => pic("⭐", x))),
    ],
  };
}

const numberChapter = (id: string, title: string, from: number, to: number): Chapter => ({
  id,
  title,
  glyph: from === to ? String(from) : `${from}–${to}`,
  lessons: Array.from({ length: to - from + 1 }, (_, i) => numberLesson(from + i)),
});

const countRound = (thing: string): Question => {
  const n = 2 + Math.floor(Math.random() * 7);
  return question(`Which group has ${NUMBER_NAMES[n - 1]}?`, pic(thing, n), [pic(thing, n - 1), pic(thing, n + 2)]);
};

function countLesson(id: string, title: string, thing: string): Lesson {
  return {
    id,
    title,
    badge: "#",
    icon: pic(thing, 3),
    story: [
      { visual: pic(thing, 1), text: "We count one thing at a time." },
      { visual: pic(thing, 3), text: "One, two, three!" },
      { visual: pic(thing, 5), text: "One, two, three, four, five!" },
      { visual: pic(thing, 7), text: "The last number tells us how many." },
    ],
    makeGame: () => ({ type: "rounds", prompt: "Count and tap!", rounds: Array.from({ length: 4 }, () => countRound(thing)) }),
    makeQuiz: () => Array.from({ length: 3 }, () => countRound(thing)),
  };
}

const compareRound = (thing: string, more: boolean): Question => {
  const small = 1 + Math.floor(Math.random() * 4);
  const big = small + 2 + Math.floor(Math.random() * 3);
  return question(
    more ? "Which group has more?" : "Which group has less?",
    pic(thing, more ? big : small),
    [pic(thing, more ? small : big)],
  );
};

function compareLesson(id: string, title: string, more: boolean): Lesson {
  const thing = more ? "🍓" : "🎈";
  return {
    id,
    title,
    badge: more ? ">" : "<",
    icon: pic(thing, more ? 6 : 2),
    story: [
      { visual: pic(thing, 2), text: "Here is a small group." },
      { visual: pic(thing, 7), text: "Here is a big group." },
      { visual: pic(thing, 7), text: "The big group has more." },
      { visual: pic(thing, 2), text: "The small group has less." },
    ],
    makeGame: () => ({
      type: "rounds",
      prompt: more ? "Tap the group with more!" : "Tap the group with less!",
      rounds: Array.from({ length: 4 }, () => compareRound(thing, more)),
    }),
    makeQuiz: () => Array.from({ length: 3 }, () => compareRound(thing, more)),
  };
}

/* ---------- Shapes & colours ---------- */

const SHAPE_COLORS = ["#ff5a6e", "#3ba9ff", "#4cc36b", "#ffc83d", "#9b5be0"];
const ALL_SHAPES: ShapeName[] = ["circle", "triangle", "square", "star", "heart"];

function shapeLesson(id: string, title: string, name: ShapeName, thing: string, fact: string, thingName: string): Lesson {
  const color = SHAPE_COLORS[ALL_SHAPES.indexOf(name)];
  const others = ALL_SHAPES.filter((s) => s !== name);
  const anyColor = () => SHAPE_COLORS[Math.floor(Math.random() * SHAPE_COLORS.length)];
  return {
    id,
    title,
    badge: { circle: "●", triangle: "▲", square: "■", star: "★", heart: "♥" }[name],
    icon: shape(name, color),
    story: [
      { visual: shape(name, color), text: `This is a ${name}.`, word: name },
      { visual: shape(name, color), text: fact },
      { visual: pic(thing), text: `${thingName} looks like a ${name}!` },
      { visual: shape(name, "#3ba9ff"), text: `A ${name} can be any colour.` },
    ],
    makeGame: () => {
      const belt = name === "triangle" || name === "heart";
      return {
        type: "mini",
        prompt: belt ? `Grab the ${name}s!` : `Pop the ${name}s!`,
        game: () => (belt ? conveyor(`The ${name} factory`, [shapeRound(name, 5, "Grab")], 1, "market", true) : popping(`The ${name} balloons`, [shapeRound(name, 5, "Pop")], 0.5, { big: true })),
      };
    },
    makeQuiz: () =>
      Array.from({ length: 3 }, () => {
        const c = anyColor();
        return question(`Which one is the ${name}?`, shape(name, c), sample(others, 2).map((s) => shape(s, c)));
      }),
  };
}

const COLOUR_HEX: Record<string, string> = { red: "#ff4d4d", blue: "#2f8fff", yellow: "#ffd12e", green: "#3fbf5f" };

function colourLesson(id: string, colour: string, thing: string, thingName: string): Lesson {
  const others = Object.keys(COLOUR_HEX).filter((c) => c !== colour);
  const label = colour[0].toUpperCase() + colour.slice(1);
  return {
    id,
    title: `The colour ${label}`,
    badge: "★",
    icon: shape("circle", COLOUR_HEX[colour]),
    story: [
      { visual: shape("circle", COLOUR_HEX[colour]), text: `This colour is ${colour}.`, word: colour },
      { visual: pic(thing), text: `${thingName} is ${colour}.` },
      { visual: shape("star", COLOUR_HEX[colour]), text: `A ${colour} star!` },
      { visual: shape("heart", COLOUR_HEX[colour]), text: `A ${colour} heart!` },
    ],
    makeGame: () => ({
      type: "mini",
      prompt: `Pop the ${colour} balloons!`,
      game: () => popping(`The ${colour} balloons`, [colourRound(colour, 6)], 0.5, { big: true, colourOf }),
    }),
    makeQuiz: () =>
      sample(ALL_SHAPES, 3).map((s) =>
        question(`Which one is ${colour}?`, shape(s, COLOUR_HEX[colour]), sample(others, 2).map((c) => shape(s, COLOUR_HEX[c]))),
      ),
  };
}

/* ---------- Science, grades 4 and 5 ---------- */

const written = (text: string): Visual => ({ kind: "text", text });

/** [question, right answer, two wrong answers] */
const WATER_QUIZ: [string, string, string, string][] = [
  ["Near sea level, at what temperature does water boil?", "100°C", "50°C", "0°C"],
  ["At what temperature does ice melt?", "0°C", "20°C", "100°C"],
  ["What state of matter is ice?", "Solid", "Liquid", "Gas"],
  ["What state of matter is water vapour?", "Gas", "Solid", "Liquid"],
  ["Drops form under a cold lid. What is this called?", "Condensation", "Melting", "Freezing"],
  ["A puddle dries on a warm day. What is this called?", "Evaporation", "Freezing", "Condensation"],
  ["What is it called when a liquid turns into a solid?", "Freezing", "Melting", "Boiling"],
  ["While ice is melting, what does its temperature do?", "Stays at 0°C", "Rises quickly", "Falls"],
  ["In which state are the particles furthest apart?", "Gas", "Solid", "Liquid"],
];

const waterLab: Lesson = {
  id: "science-water-lab",
  // Renamed when clips 1 and 2 changed places, so browsers don't show their old saved copies.
  clips: "science-water-lab-v2",
  title: "The water lab",
  badge: "💧",
  icon: pic("🧪"),
  experiment: true,
  story: [
    // These four pages match the four videos for this lesson, in order (see `clips` above).
    { visual: pic("🧪"), text: "Matter comes in three states. A solid is like the block, a liquid is like the water, and a gas is like the air around us." },
    { visual: pic("🟥"), text: "Everything around you is made of matter. A solid, like this red block, keeps its own shape." },
    { visual: pic("💧"), text: "A liquid flows. When you pour water, it takes the shape of whatever holds it, like a glass or a bowl." },
    { visual: pic("🎈"), text: "A gas spreads out and fills the space around it, like the air in a balloon. Steam is a hot gas, so always ask a grown-up near a real stove." },
  ],
  makeGame: () => ({ type: "lab", lab: "water", prompt: "Welcome to the water lab!" }),
  makeQuiz: () => sample(WATER_QUIZ, 4).map(([prompt, right, ...wrong]) => question(prompt, written(right), wrong.map(written))),
};

/* ---------- Spoken names for pictures ---------- */

const THING_NAMES: Record<string, string> = {
  ...Object.fromEntries(WORDS.map(([, word, emoji]) => [emoji, word.toLowerCase()])),
  "⭐": "star", "🐝": "bee", "🎈": "balloon", "🌸": "flower", "🥕": "carrot", "🍓": "strawberry", "🐤": "chick",
  "✋": "hand", "🍕": "pizza slice", "🎁": "present", "🍌": "banana", "💝": "heart present", "🌟": "shining star",
  "🧪": "science", "🧊": "ice", "💧": "water", "🌡️": "thermometer", "🔥": "fire", "🟥": "red block",
};

const HEX_NAMES: Record<string, string> = {
  ...Object.fromEntries(Object.entries(COLOUR_HEX).map(([name, hex]) => [hex, name])),
  "#ff5a6e": "red", "#3ba9ff": "blue", "#4cc36b": "green", "#ffc83d": "yellow", "#9b5be0": "purple",
};

/** What a picture is called, so tapping it can say it out loud. */
export function describe(visual: Visual): string {
  if (visual.kind === "text") return visual.text;
  if (visual.kind === "glyph") {
    const text = visual.text;
    if (/^\d+$/.test(text)) return `number ${text}`;
    if (text.length === 2) return `big ${text[0]} and little ${text[1]}`;
    return text === text.toLowerCase() ? `little ${text}` : `letter ${text}`;
  }
  if (visual.kind === "shape") return `${HEX_NAMES[visual.color] ?? ""} ${visual.shape}`.trim();
  const name = THING_NAMES[visual.emoji] ?? "picture";
  const count = visual.count ?? 1;
  if (count === 1) return name;
  const plural = name.endsWith("fish") ? name : name.endsWith("y") ? `${name.slice(0, -1)}ies` : `${name}s`;
  return `${count} ${plural}`;
}

/** Every lesson with where it lives, in teaching order. Give a level to see only its own. */
export function allLessons(level?: LevelId) {
  return (level ? levelById(level).subjects : LEVELS.flatMap((l) => l.subjects)).flatMap((subject) =>
    subject.chapters.flatMap((chapter, chapterIndex) =>
      chapter.lessons.map((lesson, lessonIndex) => ({ subject, chapterIndex, lessonIndex, lesson })),
    ),
  );
}

/* ---------- Worlds ---------- */

const KG_SUBJECTS: Subject[] = [
  {
    id: "letters",
    name: "Letters",
    worldName: "ABC Village",
    color: "#ff5a6e",
    deep: "#c9324a",
    floaters: ["A", "B", "C", "D", "E", "F"],
    sign: "ABC",
    chapters: [
      letterChapter("l1", "A to E", 0, 4),
      letterChapter("l2", "F to J", 5, 9),
      letterChapter("l3", "K to O", 10, 14),
      letterChapter("l4", "P to T", 15, 19),
      letterChapter("l5", "U to Z", 20, 25),
    ],
  },
  {
    id: "numbers",
    name: "Numbers",
    worldName: "Number Farm",
    color: "#3ba9ff",
    deep: "#1a76c9",
    floaters: ["1", "2", "3", "4", "5", "6"],
    sign: "123",
    chapters: [
      numberChapter("n1", "1, 2, 3", 1, 3),
      numberChapter("n2", "4, 5, 6", 4, 6),
      numberChapter("n3", "7 to 10", 7, 10),
      { id: "n4", title: "Count it!", glyph: "🍎", lessons: [countLesson("count-apples", "Count the apples", "🍎"), countLesson("count-ducks", "Count the ducks", "🦆")] },
      { id: "n5", title: "More or less", glyph: "> <", lessons: [compareLesson("compare-more", "Which has more?", true), compareLesson("compare-less", "Which has less?", false)] },
    ],
  },
  {
    id: "shapes",
    name: "Shapes",
    worldName: "Shape Kingdom",
    color: "#9b5be0",
    deep: "#6a33a8",
    floaters: ["●", "▲", "■", "★", "♥", "◆"],
    sign: "●▲■",
    chapters: [
      { id: "s1", title: "Circles", glyph: "●", lessons: [shapeLesson("shape-circle", "Round like a ball", "circle", "⚽", "It is round, with no corners.", "A ball")] },
      { id: "s2", title: "Triangles", glyph: "▲", lessons: [shapeLesson("shape-triangle", "Three pointy sides", "triangle", "🍕", "It has three sides and three corners.", "A pizza slice")] },
      { id: "s3", title: "Squares", glyph: "■", lessons: [shapeLesson("shape-square", "Boxy blocks", "square", "🎁", "It has four sides that are the same.", "A gift box")] },
      { id: "s4", title: "Colours", glyph: "🎨", lessons: [colourLesson("colour-red", "red", "🍎", "An apple"), colourLesson("colour-blue", "blue", "🐳", "A whale"), colourLesson("colour-yellow", "yellow", "🍌", "A banana")] },
      { id: "s5", title: "Hearts & stars", glyph: "♥", lessons: [shapeLesson("shape-heart", "Lovely hearts", "heart", "💝", "It has two round bumps and one point.", "This present"), shapeLesson("shape-star", "Shining stars", "star", "🌟", "It has five points.", "A twinkly light")] },
    ],
  },
];

const SCIENCE: Subject = {
  id: "science",
  name: "Science",
  worldName: "Science Valley",
  color: "#14a38b",
  deep: "#0b6f5e",
  floaters: ["H2O"],
  chapters: [
    { id: "sc1", title: "States of matter", glyph: "💧", lessons: [waterLab, SENIOR_SCHOOL.sMatter] },
    { id: "sc2", title: "Changing materials", glyph: "🔥", lessons: [SENIOR_SCHOOL.sChanges] },
    { id: "sc3", title: "Plants", glyph: "🪴", lessons: [SENIOR_SCHOOL.sPlants] },
    { id: "sc4", title: "Forces", glyph: "⇨", lessons: [SENIOR_SCHOOL.sForces] },
  ],
};

/* ---------- Levels ---------- */

/** How busy the village is. KG is kept calm; older children get the whole thing. */
export type Look = {
  /** Share of the plants and rocks that are grown, 0 to 1. */
  density: number;
  /** People or animals along the path, and on the village green. */
  wanderers: number;
  greenFriends: number;
  /** Sign carriers and market stalls along the path. */
  walkers: number;
  stalls: number;
  landmarks: number;
  /** Towers, fields and people indoors. */
  extras: boolean;
  /** Typing to the buddy, for children who can write. */
  chat: boolean;
};

export type Level = { id: LevelId; name: string; about: string; icon: string; color: string; deep: string; subjects: Subject[]; look: Look };

export const LEVELS: Level[] = [
  {
    id: "kg",
    name: "KG/Prep",
    about: "Letters, numbers and shapes",
    icon: "🧸",
    color: "#ff8a3d",
    deep: "#c75f17",
    subjects: KG_SUBJECTS,
    look: { density: 0.16, wanderers: 2, greenFriends: 1, walkers: 0, stalls: 0, landmarks: 1, extras: false, chat: false },
  },
  {
    id: "junior",
    name: "Grades 1–3",
    about: "Science, maths and English",
    icon: "🎒",
    color: "#4f8ff0",
    deep: "#2a62b8",
    subjects: JUNIOR_SUBJECTS,
    look: { density: 0.7, wanderers: 5, greenFriends: 2, walkers: 1, stalls: 1, landmarks: 4, extras: true, chat: true },
  },
  {
    id: "senior",
    name: "Grades 4–5",
    about: "Science, maths and health",
    icon: "🔬",
    color: "#14a38b",
    deep: "#0b6f5e",
    subjects: [SCIENCE, SENIOR_MATHS, SENIOR_HEALTH],
    look: { density: 1, wanderers: 8, greenFriends: 3, walkers: 2, stalls: 2, landmarks: 99, extras: true, chat: true },
  },
];

export const levelById = (id: LevelId) => LEVELS.find((l) => l.id === id) ?? LEVELS[0];
