// Grades 1 to 3: science, maths and English.

import { animal } from "../models";
import { collecting, grouping, ordering, sorting, thingFor, type AnyActivity, type Card, type Show, type SortItem, type Supply, type Thing, type Vec3 } from "./engine";
import { GROWN, emptyPot, gardening, planted, sprouted } from "./plants";
import { beast, foodShow, prop, wild } from "./props";

const FARM = "#b8d977";
const FOREST = "#5f8f4a";

/** A model standing beside an activity, just to look at or to give a clue. */
const stand = (id: string, show: Show, at: Vec3, turn = 0): Thing => thingFor(show, { id, at, turn });

/* ---------- Science ---------- */

const plants = gardening([
  {
    id: "sow",
    title: "Sow a seed",
    task: "Put a seed in the pot. Then give it some water.",
    learned: "A seed needs water to wake up and sprout. Inside the seed is a tiny new plant and some food for it.",
    begin: () => [emptyPot()],
    done: (g) => g.pots[0].seed && g.pots[0].water > 0,
    hint: (g) => (g.pots[0].seed ? "Tap Water." : "Tap Plant a seed."),
    solve: ["plant", "water"],
  },
  {
    id: "grow",
    title: "Help it grow",
    task: "Look after your seed until the plant is fully grown. Wait a day at a time and check the soil.",
    predict: { question: "What will help your plant grow big and strong?", options: ["Water and sunlight", "Only darkness", "Lots and lots of water every minute"], answer: 0 },
    learned: "Your plant grew with water, air and sunlight. Its green leaves use sunlight to make the plant's own food.",
    begin: () => [planted({ water: 2, waterings: 1 })],
    done: (g) => g.pots[0].growth >= GROWN,
    hint: (g) => {
      const p = g.pots[0];
      if (!p.sunny) return "Move the pot into the sun.";
      if (p.water > 2) return "The soil is flooded. Wait and let it drain.";
      return p.water === 0 ? "The soil is dry. Give it water." : "The soil is damp. Wait one day.";
    },
    solve: Array.from({ length: 4 }, () => ["day", "day", "water"]).flat().concat("day", "day"),
  },
  {
    id: "dark",
    title: "The dark cupboard",
    task: "Grow a second seed in Pot B, inside the dark cupboard. Water it and watch what happens.",
    predict: { question: "What will the plant look like if it grows in the dark?", options: ["Big and dark green", "Pale and weak", "Exactly the same"], answer: 1 },
    learned: "The seed sprouted in the dark, but the plant turned pale and weak. It stretched to find light. Plants need light to stay healthy.",
    begin: () => [planted({ soak: 2, growth: GROWN, water: 2 }), emptyPot(false)],
    done: (g) => !g.pots[1].sunny && g.pots[1].pale >= 3,
    hint: (g) => {
      const p = g.pots[1];
      if (g.picked !== 1) return "Tap Pot B first.";
      if (!p.seed) return "Plant a seed in Pot B.";
      if (p.sunny) return "Put Pot B in the cupboard.";
      return p.water === 0 ? "Give Pot B some water." : sprouted(p) ? "Wait and watch its colour." : "Wait for it to sprout.";
    },
    solve: ["pot:1", "plant", "water", "day", "day", "water", "day", "day", "water", "day"],
  },
]);

const living = (id: string, label: string, bin: string, why: string, height = 1): SortItem => ({ id, label, show: beast(label, height), bin, why });

const homes = sorting("forest", [
  {
    id: "farm-forest",
    title: "Farm or forest?",
    task: "Help each animal home. Tap an animal, then tap where it usually lives.",
    learned: "Farm animals are cared for by people. Wild animals, like deer and foxes, find their own food and shelter in places such as forests.",
    hint: "Think about which animals a farmer looks after.",
    bins: [
      { id: "farm", label: "Farm", colour: FARM },
      { id: "forest", label: "Forest", colour: FOREST },
    ],
    items: [
      living("cow", "Cow", "farm", "Farmers keep cows for milk."),
      living("fox", "Fox", "forest", "A fox is a wild animal.", 0.75),
      living("horse", "Horse", "farm", "Farmers and riders look after horses.", 1.25),
      living("deer", "Deer", "forest", "A deer is a wild animal."),
    ],
  },
  {
    id: "who-cares",
    title: "Who looks after them?",
    task: "Sort the animals: which are looked after by people, and which are wild?",
    predict: { question: "Does a wild animal get its food from a person?", options: ["Yes, every day", "No, it finds its own"], answer: 1 },
    learned: "Pets and farm animals depend on people for food and care. Wild animals look after themselves, so we should not disturb their homes.",
    hint: "Would a farmer or a family feed this animal?",
    bins: [
      { id: "people", label: "Cared for by people", colour: "#ffd98a" },
      { id: "wild", label: "Wild", colour: FOREST },
    ],
    items: [
      { id: "dog", label: "Pet dog", show: { actor: animal("ShibaInu"), height: 0.8 }, bin: "people", why: "A pet dog lives with a family." },
      living("wolf", "Wolf", "wild", "Wolves live in the wild.", 0.9),
      living("donkey", "Donkey", "people", "Donkeys help people on farms."),
      living("stag", "Stag", "wild", "A stag is a male deer that lives in the wild.", 1.25),
      living("alpaca", "Alpaca", "people", "People keep alpacas for their soft wool.", 1.1),
      living("fox", "Fox", "wild", "A fox hunts for its own food.", 0.75),
    ],
  },
  {
    id: "food-eaten",
    title: "What do they eat?",
    task: "Sort the animals by what they eat: plants, meat, or both.",
    predict: { question: "Do all animals eat the same food?", options: ["Yes", "No, different animals eat different things"], answer: 1 },
    learned: "Plant eaters are called herbivores. Meat eaters are carnivores. Animals that eat both, like foxes, are omnivores.",
    hint: "Cows, horses and deer chew grass and leaves. A wolf hunts. A fox eats berries and small animals.",
    bins: [
      { id: "plants", label: "Plants", colour: FARM },
      { id: "meat", label: "Meat", colour: "#f0a08c" },
      { id: "both", label: "Both", colour: "#ffd98a" },
    ],
    items: [
      living("cow", "Cow", "plants", "Cows eat grass."),
      living("wolf", "Wolf", "meat", "Wolves mostly hunt other animals.", 0.9),
      living("fox", "Fox", "both", "Foxes eat small animals and also berries.", 0.75),
      living("deer", "Deer", "plants", "Deer eat leaves and grass."),
      living("horse", "Horse", "plants", "Horses eat grass and hay.", 1.25),
    ],
  },
]);

/* ---------- Maths ---------- */

const coin = (value: number): Supply => ({ id: `c${value}`, label: `${value}`, show: { coin: value }, tags: [], value });
const COINS = [1, 2, 5, 10].map(coin);
export const worth = (picked: Supply[]) => picked.reduce((n, c) => n + (c.value ?? 0), 0);

const pay = (price: number, coins?: number) => (picked: Supply[]) => {
  const total = worth(picked);
  if (total !== price) return total < price ? "That isn't enough money yet. Count your coins again." : "That is too much money. Take a coin back.";
  if (coins && picked.length !== coins) return `The money is right! Now pay with exactly ${coins} coins.`;
  return null;
};

const stall = (item: string): Thing[] => [
  stand("stall", { model: prop("Stall_Empty", 2.4) }, [-4.6, 0, -1.2], 0.35),
  stand("goods", foodShow(item, 1.1, 1), [4.4, 0, -1.2]),
];

const market = collecting("market", [
  {
    id: "apple",
    title: "Buy an apple",
    task: "The apple costs 3. Tap coins to pay exactly 3.",
    learned: "You can make 3 in different ways: 2 and 1, or 1, 1 and 1.",
    hint: "Try a 2 coin and one more.",
    sign: "Apple: 3",
    supplies: COINS,
    into: { label: "Pay here", colour: "#d9b26f" },
    judge: pay(3),
    answer: ["c2", "c1"],
    props: stall("apple"),
  },
  {
    id: "bread",
    title: "Buy some bread",
    task: "Bread costs 8. Pay exactly 8.",
    learned: "8 can be 5 and 2 and 1. Adding the biggest coins first is a quick way.",
    hint: "Start with the 5 coin. How much more do you need?",
    sign: "Bread: 8",
    supplies: COINS,
    into: { label: "Pay here", colour: "#d9b26f" },
    judge: pay(8),
    answer: ["c5", "c2", "c1"],
    props: stall("loaf"),
  },
  {
    id: "cake",
    title: "A cake for a friend",
    task: "The cake costs 14. Pay exactly 14.",
    learned: "10 and 2 and 2 make 14. Ten is a helpful number to start with.",
    hint: "Start with a 10. What is 14 take away 10?",
    sign: "Cake: 14",
    supplies: COINS,
    into: { label: "Pay here", colour: "#d9b26f" },
    judge: pay(14),
    answer: ["c10", "c2", "c2"],
    props: stall("cake"),
  },
  {
    id: "three-coins",
    title: "The coin puzzle",
    task: "Pay 9 using exactly 3 coins.",
    predict: { question: "Can 9 be made with just 3 coins?", options: ["Yes", "No, it needs more"], answer: 0 },
    learned: "5 and 2 and 2 make 9. The same amount can be paid in many ways, using more or fewer coins.",
    hint: "Use one 5 coin. Then make 4 with two coins.",
    sign: "9 with 3 coins",
    supplies: COINS,
    into: { label: "Pay here", colour: "#d9b26f" },
    judge: pay(9, 3),
    answer: ["c5", "c2", "c2"],
    props: stall("honey"),
  },
]);

const APPLE: Supply = { id: "apple", label: "Take an apple", show: foodShow("apple", 0.6, 0.65), tags: [] };

/** A basket that must end with a certain number of apples. The child does the counting. */
const basket = (id: string, title: string, task: string, begin: number, want: number, learned: string, hint: string, extra: Thing[] = []) => ({
  id,
  title,
  task,
  learned,
  hint,
  supplies: [APPLE],
  into: { label: "Basket · tap an apple to take it out", colour: "#c9955a" },
  begin: Array.from({ length: begin }, () => "apple"),
  judge: (picked: Supply[]) => (picked.length === want ? null : picked.length < want ? "Count again. You need more apples." : "Count again. There are too many apples."),
  answer: Array.from({ length: want }, () => "apple"),
  props: [stand("crate", { model: prop("FarmCrate_Apple", 1) }, [-4.6, 0, -1.3]), ...extra],
});

const adding = collecting("farm", [
  basket("add", "Put them together", "Put 5 apples in the basket. Then add 3 more.", 0, 8, "5 add 3 makes 8. We write it as 5 + 3 = 8.", "First count 5 apples. Then count on: 6, 7, 8."),
  basket("take", "Take some away", "There are 9 apples. A goat eats 4. Take those 4 out.", 9, 5, "9 take away 4 leaves 5. We write 9 − 4 = 5.", "Tap apples in the basket to take them out. Take out four.", [stand("goat", beast("Alpaca", 1.3), [4.6, 0, -0.8], -0.6)]),
  basket("story", "A story sum", "Sam picks 7 apples and then 6 more. Put the right number in the basket.", 0, 13, "7 + 6 = 13. You can make ten first: 7 and 3 is 10, then 3 more is 13.", "Start with 7 apples, then add 6 more."),
  {
    ...basket("missing", "How many more?", "The basket has 8 apples, but we need 15. Add the ones that are missing.", 8, 15, "8 + 7 = 15. Finding the missing number is the same as 15 − 8 = 7.", "Count on from 8 until you reach 15."),
    predict: { question: "How many more apples do you think you will need?", options: ["5", "7", "9"], answer: 1 },
  },
]);

const deals = (n: number) => Array.from({ length: n }, () => "deal");

const same = (each: number) => (counts: number[], left: number) => {
  if (counts.some((c) => c !== counts[0])) return "The crates don't match yet. Equal groups have the same number in each.";
  if (counts[0] !== each) return counts[0] < each ? "Each crate needs more." : "Each crate has too many.";
  return left > 0 && Number.isFinite(left) ? "Some are still left over. Share them all out." : null;
};

const groups = grouping(
  "farm",
  [
    {
      id: "three-twos",
      title: "Make equal groups",
      task: "Make 3 groups with 2 carrots in each crate.",
      learned: "3 groups of 2 is 6. Equal groups always have the same number in each.",
      hint: "Put 2 carrots in every crate.",
      crates: 3,
      item: foodShow("carrot", 0.35, 0.45),
      judge: same(2),
      answer: deals(2),
    },
    {
      id: "four-threes",
      title: "Pack the apples",
      task: "Fill 4 crates with 3 apples each.",
      predict: { question: "How many apples will you use altogether?", options: ["7", "12", "34"], answer: 1 },
      learned: "4 groups of 3 makes 12. We can write 3 + 3 + 3 + 3 = 12, or 4 × 3 = 12.",
      hint: "Each crate needs 3 apples.",
      crates: 4,
      item: foodShow("apple", 0.32, 0.36),
      judge: same(3),
      answer: deals(3),
    },
    {
      id: "share-twelve",
      title: "Share fairly",
      task: "Share 12 strawberries equally between 3 crates. Use them all.",
      predict: { question: "How many will each crate get?", options: ["3", "4", "6"], answer: 1 },
      learned: "12 shared between 3 gives 4 each. This is division: 12 ÷ 3 = 4.",
      hint: "Give one to every crate again and again until none are left.",
      crates: 3,
      total: 12,
      item: foodShow("strawberry", 0.32, 0.36),
      judge: same(4),
      answer: deals(4),
    },
  ],
  prop("FarmCrate_Empty", 0.5, 1.3),
);

/* ---------- English ---------- */

const letters = (word: string, extra: string): Card[] => [...word, ...extra].map((letter, i) => ({ id: `l${i}`, label: letter, show: { text: letter, width: 1 } }));

const spell = (word: string, extra: string, clue: Show, learned: string, hint: string) => ({
  id: `spell-${word.toLowerCase()}`,
  title: "Build the word",
  task: "Look at the picture in 3D. Tap the letters in order to spell its name.",
  learned,
  hint,
  cards: letters(word, extra),
  answer: [...word],
  props: [stand("clue", clue, [-4.6, 0, -2.2], 0.5), stand("clue-2", clue, [4.6, 0, -2.2], -0.5)],
});

const words = ordering("library", [
  spell("COW", "AT", beast("Cow", 1.6), "C, O, W spells COW. Say each sound, then blend them together.", "The word starts with the sound at the start of 'cat'."),
  spell("EGG", "AO", foodShow("egg", 1, 1.4), "E, G, G spells EGG. Two letter g's together make one sound.", "It starts with E, and the next two letters are the same."),
  spell("FISH", "TE", foodShow("fish", 1.9, 1.2), "F, I, S, H spells FISH. The letters s and h together make the 'sh' sound.", "It ends with two letters that say 'sh'."),
  spell("BREAD", "OT", foodShow("loaf", 1.9, 1.2), "B, R, E, A, D spells BREAD. Here the letters e and a make a short 'e' sound.", "It starts with B and R, and ends with a D."),
]);

const sentence = (id: string, text: string, extra: string[], props: Thing[], learned: string) => {
  const parts = text.split(" ");
  return {
    id,
    title: "Build a sentence",
    task: "Look at the scene. Put the word cards in order to make a sentence about it.",
    learned,
    hint: "A sentence starts with a capital letter and ends with a full stop.",
    cards: [...parts, ...extra].map((word, i): Card => ({ id: `w${i}`, label: word, show: { text: word, width: 1.6 } })),
    answer: parts,
    props,
  };
};

const sentences = ordering("library", [
  sentence("cow-run", "The cow can run.", ["fly."], [stand("a", beast("Cow", 1.7), [-4.8, 0, -2], 1)], "A sentence begins with a capital letter and ends with a full stop."),
  sentence("eat-apple", "I can eat an apple.", ["a"], [stand("a", foodShow("apple", 1.3, 1.5), [-4.8, 0, -2])], "We use 'an' before a word that starts with a vowel sound, like apple."),
  sentence("fox-forest", "The fox is in the forest.", ["are"], [stand("a", beast("Fox", 1.1), [-4.8, 0, -2], 1), stand("b", { model: wild("tree_pineTallA", 3) }, [4.8, 0, -2.4])], "One fox 'is' in the forest. Two foxes 'are' in the forest."),
  sentence("two-horses", "Two horses are on the farm.", ["is", "horse"], [stand("a", beast("Horse", 1.7), [-4.8, 0, -2], 1), stand("b", beast("Horse", 1.5), [4.8, 0, -2], -1)], "When there is more than one, we add s to horse and use the word 'are'."),
]);

const thing = (id: string, label: string, show: Show): Supply => ({ id, label, show, tags: [] });

const clue = (id: string, text: string, supplies: Supply[], want: string[], learned: string, hint: string) => ({
  id,
  title: "Read and find",
  task: want.length > 1 ? "Read the yellow clue. Find all the right things, then check." : "Read the yellow clue. Find the right thing, then check.",
  learned,
  hint,
  // The clue is written, not read out, so the child reads it. Tapping the words reads them aloud.
  readout: () => [text],
  once: true,
  supplies,
  into: { label: "My answer", colour: "#bfe3ff" },
  judge: (picked: Supply[]) => {
    const wrong = picked.find((p) => !want.includes(p.id));
    if (wrong) return `Not the ${wrong.label.toLowerCase()}. Read the clue again, word by word.`;
    return picked.length === want.length ? null : "Read the clue again. Something is missing.";
  },
  answer: want,
});

const clues = collecting("library", [
  clue("tree-fruit", "It is round. It is red. It grows on a tree.", [thing("apple", "Apple", foodShow("apple")), thing("tomato", "Tomato", foodShow("tomato")), thing("banana", "Banana", foodShow("banana")), thing("egg", "Egg", foodShow("egg")), thing("carrot", "Carrot", foodShow("carrot"))], ["apple"], "Good reading! All three clues matter. A tomato is red and round, but it grows on a small plant, not a tree.", "Check all three: round, red, and from a tree."),
  clue("milk-maker", "This animal gives us milk. It says moo.", [thing("fox", "Fox", beast("Fox", 0.8)), thing("cow", "Cow", beast("Cow", 1.1)), thing("horse", "Horse", beast("Horse", 1.2)), thing("wolf", "Wolf", beast("Wolf", 0.9))], ["cow"], "You used both sentences to find the cow.", "Which animal says moo?"),
  clue("peel", "It is long and yellow. You peel it to eat it.", [thing("corn", "Corn", foodShow("corn")), thing("banana", "Banana", foodShow("banana")), thing("cheese", "Cheese", foodShow("cheese")), thing("carrot", "Carrot", foodShow("carrot")), thing("pear", "Pear", foodShow("pear"))], ["banana"], "Long, yellow and peeled: a banana. Describing words help us picture things.", "Which one has a skin you pull off with your hand?"),
  clue("two-orange", "Find two things: one is a long orange vegetable. One is white inside with a shell.", [thing("carrot", "Carrot", foodShow("carrot")), thing("egg", "Egg", foodShow("egg")), thing("orange", "Orange", foodShow("orange")), thing("bread", "Bread", foodShow("loaf")), thing("pumpkin", "Pumpkin", foodShow("pumpkin")), thing("grapes", "Grapes", foodShow("grapes"))], ["carrot", "egg"], "You read carefully and found both: the carrot and the egg.", "One grows under the ground. The other comes from a hen."),
]);

export const JUNIOR_ACTIVITIES: Record<string, AnyActivity> = {
  "j-plant": plants,
  "j-homes": homes,
  "j-market": market,
  "j-adding": adding,
  "j-groups": groups,
  "j-words": words,
  "j-sentences": sentences,
  "j-clues": clues,
};
