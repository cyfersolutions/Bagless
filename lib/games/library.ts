// Every game, with what each one teaches.

import type { LevelId } from "../content";
import { foodShow } from "../activities/props";
import type { AnyGame, Round, Token } from "./engine";
import { conveyor, popping } from "./engine";
import { quest, type Obstacle } from "./quest";

const card = (text: string, name = text, width = 1.15): Token => ({ name, show: { text, width } });
const cards = (list: string[], width?: number) => list.map((t) => card(t, t, width));
const thing = (name: string, model: string, w = 0.9): Token => ({ name, show: foodShow(model, w, 1) });

/* ---------- KG: letters, numbers, shapes and colours ---------- */

const ALPHABET = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];

/** A few other letters, spread through the alphabet, never the one being learned. */
const otherLetters = (letter: string) => [5, 9, 14, 18, 22].map((step) => ALPHABET[(ALPHABET.indexOf(letter) + step) % 26]);

export function letterRound(letter: string, goal: number, verb: "Grab" | "Pop"): Round {
  const small = letter.toLowerCase();
  return {
    ask: `${verb} the letter ${letter}!`,
    good: [card(letter), card(small, `little ${letter}`)],
    other: otherLetters(letter).map((l) => card(l)),
    goal,
  };
}

const NUMBER_WORDS = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];

export function numberRound(n: number, goal: number, verb: "Grab" | "Pop"): Round {
  const dots = (x: number) => "●".repeat(x);
  const others = [1, 3, 4, 6].map((step) => ((n - 1 + step) % 10) + 1);
  return {
    ask: `${verb} number ${NUMBER_WORDS[n - 1]}!`,
    // Small numbers also come as groups of dots, to practise counting.
    good: [card(String(n), `number ${n}`), ...(n <= 5 ? [card(dots(n), `${n} dots`, 1.4)] : [])],
    other: others.map((x) => card(String(x), `number ${x}`)),
    goal,
  };
}

const SHAPE_SIGNS: Record<string, string> = { circle: "●", triangle: "▲", square: "■", star: "★", heart: "♥" };

export function shapeRound(shape: string, goal: number, verb: "Grab" | "Pop"): Round {
  return {
    ask: `${verb} the ${shape}s!`,
    good: [card(SHAPE_SIGNS[shape], shape)],
    other: Object.entries(SHAPE_SIGNS).filter(([name]) => name !== shape).map(([name, sign]) => card(sign, name)),
    goal,
  };
}

export const BALLOON_COLOURS: Record<string, string> = { red: "#ff3b30", blue: "#1e88ff", yellow: "#ffd400", green: "#2ebd4e" };
const plain = (name: string): Token => ({ name, show: { text: "" } });

export function colourRound(colour: string, goal: number): Round {
  return {
    ask: `Pop the ${colour} balloons!`,
    good: [plain(colour)],
    other: Object.keys(BALLOON_COLOURS).filter((c) => c !== colour).map(plain),
    goal,
  };
}

export const colourOf = (name: string) => BALLOON_COLOURS[name];

/* ---------- Grades 1 to 3 ---------- */

const answerRound = (sum: string, answer: number, wrong: number[], verb = "Grab"): Round => ({
  ask: `${verb} the answer: ${sum}`,
  good: [card(String(answer))],
  other: cards(wrong.map(String)),
  goal: 3,
});

const spelling = (word: string, extra: string): Round => ({
  ask: `Spell ${word}:`,
  good: cards([...word]),
  other: cards([...extra]),
  goal: word.length,
  ordered: true,
});

/* ---------- Grades 4 and 5 ---------- */

const equalTo = (fraction: string, good: string[], other: string[]): Round => ({ ask: `Grab fractions equal to ${fraction}`, good: cards(good), other: cards(other), goal: 4 });

const multiples = (n: number): Round => ({
  ask: `Pop multiples of ${n}`,
  good: cards([2, 3, 4, 6, 7, 9].map((k) => String(k * n))),
  other: cards([2, 3, 4, 5, 6, 8].map((k) => String(k * n + (k % 2 ? 1 : -1)))),
  goal: 5,
});

const FRUIT_VEG = [thing("apple", "apple"), thing("carrot", "carrot", 1), thing("broccoli", "broccoli"), thing("banana", "banana", 1), thing("pear", "pear")];
const GRAINS = [thing("bread", "loaf", 1.1), thing("rice", "rice-ball"), thing("cereal", "bowl-cereal"), thing("pancakes", "pancakes")];
const PROTEIN = [thing("egg", "egg", 0.65), thing("fish", "fish", 1.1), thing("cooked meat", "meat-cooked"), thing("cheese", "cheese")];

const foodRound = (ask: string, good: Token[], other: Token[]): Round => ({ ask, good, other, goal: 4 });

/* ---------- Adventures ---------- */

const obstacle = (kind: Obstacle["kind"], story: string, ask: string, choices: Obstacle["choices"], answer: number, results: Obstacle["results"]): Obstacle => ({ kind, story, ask, choices, answer, results });

const waterAdventure = () =>
  quest({
    title: "The Water Adventure",
    setting: "open",
    intro: "A friend is waiting at the end of the path. Use what you know about water to get there!",
    ending: "You reached your friend! You are a water hero!",
    obstacles: [
      obstacle("river", "A deep river is in the way!", "How can you make a path across?", ["Heat the water", "Freeze the water", "Pour in more water"], 1, ["Warm water is still liquid.", "The water froze into solid ice. Walk across!", "That only makes the river bigger."]),
      obstacle("icewall", "Brrr! A wall of ice blocks the path.", "What will get rid of the ice?", ["Make it colder", "Give it a push", "Warm it up"], 2, ["Cold keeps ice frozen.", "The wall is too heavy to push.", "The ice melted into water!"]),
      obstacle("puddle", "A big, slippery puddle covers the path.", "What will dry it up?", ["Warm sunshine", "A freezer wind", "A bucket of water"], 0, ["The sun warmed the puddle and the water evaporated!", "That would turn it into slippery ice.", "That makes the puddle bigger."]),
      obstacle("chasm", "There is a gap, and a sleepy seed in a pot.", "What will wake the seed so it grows a bridge?", ["Salt", "Water and sunlight", "A dark box"], 1, ["Salt can harm plants.", "The seed grew into a leafy bridge! In real life it takes many days.", "In the dark the plant would be weak."]),
    ],
  });

const matterQuest = () =>
  quest({
    title: "Quest of the Three States",
    setting: "open",
    intro: "Cross the wild valley using solids, liquids and gases.",
    ending: "Quest complete! You mastered the states of matter!",
    obstacles: [
      obstacle("river", "An icy-cold river blocks your way.", "At which temperature will fresh water freeze?", ["20°C", "100°C", "−5°C"], 2, ["At 20°C water stays liquid.", "At 100°C water boils.", "Below 0°C the water freezes solid. Cross the ice!"]),
      obstacle("icewall", "A glacier wall towers over the path.", "What change do you need, and what causes it?", ["Melting, by adding heat", "Freezing, by adding heat", "Condensation, by cooling"], 0, ["Heat melted the solid ice into liquid water!", "Freezing happens when things cool.", "Condensation turns a gas into a liquid."]),
      obstacle("puddle", "Meltwater has made a wide puddle. You may not boil it.", "How can it leave without boiling?", ["It can't", "Evaporation in warm, moving air", "By freezing"], 1, ["Water can leave without boiling.", "It evaporated, far below 100°C!", "Freezing would leave ice behind."]),
      obstacle("icehill", "A smooth icy hill! Your feet keep sliding.", "What will give you more grip?", ["Pour water on it", "Sprinkle sand on it", "Polish the ice"], 1, ["Water makes ice even more slippery.", "Sand adds friction, so your feet grip!", "Smoother ice has even less friction."]),
      obstacle("gate", "The last gate opens when a cold lid collects drops.", "What turns water vapour into drops?", ["Condensation", "Melting", "Dissolving"], 0, ["Cooling vapour condenses into drops. The gate opens!", "Melting turns a solid into a liquid.", "Dissolving mixes something into a liquid."]),
    ],
  });

const healthQuest = () =>
  quest({
    title: "The Healthy Hero",
    setting: "open",
    intro: "Make wise choices to reach the picnic.",
    ending: "You made it to the picnic, healthy hero!",
    obstacles: [
      obstacle("germs", "Germs guard the kitchen gate!", "What removes germs from your hands?", ["Wipe them on your shirt", "Soap, water and 20 seconds of scrubbing", "Blow on them"], 1, ["That spreads germs to your shirt.", "Clean hands! The germs are gone.", "Blowing does not remove germs."]),
      obstacle("gate", "The gatekeeper has a long walk ahead.", "Which drink is best for every day?", ["Water", "Fizzy drink", "Syrup"], 0, ["Water is a great everyday drink. The gate opens!", "Fizzy drinks are for sometimes.", "Syrup is mostly sugar."]),
      obstacle("river", "To cross, build a meal for the picnic.", "Which meal has the most food groups?", ["Cake and a fizzy drink", "Only bread", "Rice, vegetables and egg"], 2, ["That is a sometimes meal.", "Bread is just one group.", "A great mix! The way is open."]),
      obstacle("gate", "Last stop: the picnic food has been in the sun.", "Where should fresh milk and raw meat be kept?", ["On a sunny step", "In the fridge", "In a school bag"], 1, ["Warmth helps germs grow.", "The cold slows germs down. Through you go!", "A bag soon gets warm."]),
    ],
  });

const numberQuest = (title: string, list: [Obstacle["kind"], string, string, Obstacle["choices"], number, string][]) => () =>
  quest({
    title,
    setting: "open",
    intro: "Every gate and obstacle needs a right answer.",
    ending: "You solved them all. Brilliant!",
    obstacles: list.map(([kind, story, ask, choices, answer, win]) =>
      obstacle(kind, story, ask, choices, answer, choices.map((_, i) => (i === answer ? win : "Not quite. Work it out again.")) as Obstacle["results"]),
    ),
  });

const sumQuest = numberQuest("The Number Trail", [
  ["gate", "A gate has a number lock.", "What is 6 + 7?", ["12", "13", "14"], 1, "13 is right. The gate opens!"],
  ["river", "Stepping stones appear for the right answer.", "What is 15 − 8?", ["7", "8", "23"], 0, "7 is right. Hop across!"],
  ["chasm", "A bridge needs 3 planks, then 3 more, then 3 more.", "How many planks is that?", ["6", "12", "9"], 2, "3 + 3 + 3 = 9. The bridge is built!"],
  ["gate", "Share the treasure fairly!", "12 coins for 4 friends. How many each?", ["3", "4", "8"], 0, "3 each. Well shared!"],
]);

const wordQuest = numberQuest("The Word Trail", [
  ["gate", "The gate wants a rhyme.", "Which word rhymes with 'cat'?", ["Dog", "Hat", "Cup"], 1, "Cat and hat rhyme!"],
  ["river", "A bridge appears for the right spelling.", "Which is spelled correctly?", ["Frend", "Freind", "Friend"], 2, "Friend is correct!"],
  ["icewall", "A wall of ice has a riddle.", "Which word means the opposite of 'hot'?", ["Cold", "Warm", "Red"], 0, "Cold is the opposite of hot!"],
  ["gate", "Finish the sentence to pass.", "The birds ___ flying.", ["is", "are", "am"], 1, "The birds are flying!"],
]);

const mathsQuest = numberQuest("The Maths Mountain", [
  ["gate", "A lock with a times table.", "What is 8 × 7?", ["54", "56", "64"], 1, "56 is right!"],
  ["river", "Choose the plank that fits.", "Which fraction equals 3/4?", ["6/8", "3/8", "4/3"], 0, "6/8 equals 3/4!"],
  ["chasm", "A garden bridge needs fencing.", "Perimeter of a 7 by 3 rectangle?", ["21", "10", "20"], 2, "7 + 3 + 7 + 3 = 20!"],
  ["icehill", "Sand bags cost 15 each.", "You pay 100 for 6. What is your change?", ["10", "15", "90"], 0, "100 − 90 = 10. Up the hill you go!"],
  ["gate", "The final gate!", "What is the remainder of 47 ÷ 5?", ["9", "2", "7"], 1, "47 = 5 × 9 + 2. You did it!"],
]);

/* ---------- The list ---------- */

export type GameInfo = {
  id: string;
  level: LevelId;
  title: string;
  about: string;
  emoji: string;
  kind: "Conveyor" | "Balloon pop" | "Adventure";
  make: () => AnyGame;
};

const info = (id: string, level: LevelId, kind: GameInfo["kind"], emoji: string, title: string, about: string, make: () => AnyGame): GameInfo => ({ id, level, kind, emoji, title, about, make });

const belt = (title: string, rounds: Round[], speed: number) => () => conveyor(title, rounds, speed);
const balloons = (title: string, rounds: Round[], speed: number) => () => popping(title, rounds, speed);
// KG games have large writing.
const bigBelt = (title: string, rounds: Round[], speed: number) => () => conveyor(title, rounds, speed, "market", true);
const bigBalloons = (title: string, rounds: Round[], speed: number, colours?: boolean) => () => popping(title, rounds, speed, { big: true, colourOf: colours ? colourOf : undefined });

export const GAMES: GameInfo[] = [
  info("kg-letters-belt", "kg", "Conveyor", "🔤", "Letter Factory", "Grab A, B and C", bigBelt("Letter Factory", ["A", "B", "C"].map((l) => letterRound(l, 3, "Grab")), 1)),
  info("kg-letters-pop", "kg", "Balloon pop", "🎈", "Letter Balloons", "Pop M, S and T", bigBalloons("Letter Balloons", ["M", "S", "T"].map((l) => letterRound(l, 3, "Pop")), 0.5)),
  info("kg-numbers-belt", "kg", "Conveyor", "🔢", "Number Factory", "Grab 1, 2 and 3", bigBelt("Number Factory", [1, 2, 3].map((n) => numberRound(n, 3, "Grab")), 1)),
  info("kg-numbers-pop", "kg", "Balloon pop", "5️⃣", "Number Balloons", "Pop 4, 5 and 6", bigBalloons("Number Balloons", [4, 5, 6].map((n) => numberRound(n, 3, "Pop")), 0.5)),
  info("kg-shapes-belt", "kg", "Conveyor", "🔺", "Shape Factory", "Grab the shapes", bigBelt("Shape Factory", ["circle", "triangle", "star"].map((s) => shapeRound(s, 3, "Grab")), 1)),
  info("kg-colours-pop", "kg", "Balloon pop", "🌈", "Colour Pop", "Pop the colours", bigBalloons("Colour Pop", ["red", "blue", "yellow"].map((c) => colourRound(c, 4)), 0.5, true)),

  info("j-water-quest", "junior", "Adventure", "💧", "The Water Adventure", "Freeze, melt and dry your way along", waterAdventure),
  info("j-number-quest", "junior", "Adventure", "➕", "The Number Trail", "Sums open the way", sumQuest),
  info("j-word-quest", "junior", "Adventure", "📖", "The Word Trail", "Words open the way", wordQuest),
  info("j-sums-belt", "junior", "Conveyor", "🏭", "Sum Factory", "Grab the right answers", belt("Sum Factory", [answerRound("3 + 4", 7, [6, 8, 5, 9]), answerRound("9 − 5", 4, [3, 5, 14, 6]), answerRound("6 + 6", 12, [10, 11, 13, 66])], 1.35)),
  info("j-spell-pop", "junior", "Balloon pop", "🔤", "Spelling Balloons", "Pop the letters in order", balloons("Spelling Balloons", [spelling("CAT", "OBSM"), spelling("SUN", "ZAPE"), spelling("FISH", "TOLM")], 0.62)),
  info("j-sums-pop", "junior", "Balloon pop", "🎯", "Answer Balloons", "Pop the right answers", balloons("Answer Balloons", [answerRound("5 + 5", 10, [9, 11, 55, 8], "Pop"), answerRound("3 groups of 2", 6, [5, 32, 8, 4], "Pop")], 0.62)),

  info("s-matter-quest", "senior", "Adventure", "🧊", "Quest of the Three States", "Science hurdles: solid, liquid, gas", matterQuest),
  info("s-health-quest", "senior", "Adventure", "🥗", "The Healthy Hero", "Beat germs and choose well", healthQuest),
  info("s-maths-quest", "senior", "Adventure", "⛰️", "Maths Mountain", "Solve your way to the top", mathsQuest),
  info("s-fraction-belt", "senior", "Conveyor", "🍕", "Fraction Factory", "Grab equal fractions", belt("Fraction Factory", [equalTo("1/2", ["2/4", "3/6", "4/8", "5/10"], ["1/3", "2/3", "3/4", "2/5"]), equalTo("1/3", ["2/6", "3/9", "4/12", "5/15"], ["1/2", "2/3", "3/6", "1/4"]), equalTo("3/4", ["6/8", "9/12", "12/16", "15/20"], ["3/8", "2/4", "4/5", "4/3"])], 1.5)),
  info("s-multiples-pop", "senior", "Balloon pop", "✖️", "Multiple Blaster", "Pop the times tables", balloons("Multiple Blaster", [multiples(3), multiples(6), multiples(7)], 0.75)),
  info("s-food-belt", "senior", "Conveyor", "🥕", "Food Sorting Factory", "Grab the right food group", belt("Food Sorting Factory", [foodRound("Grab fruit and vegetables", FRUIT_VEG, [...GRAINS, ...PROTEIN]), foodRound("Grab grain foods", GRAINS, [...FRUIT_VEG, ...PROTEIN]), foodRound("Grab protein foods", PROTEIN, [...FRUIT_VEG, ...GRAINS])], 1.5)),
];

export const gamesFor = (level: LevelId) => GAMES.filter((g) => g.level === level);
export const gameById = (id: string) => GAMES.find((g) => g.id === id);

