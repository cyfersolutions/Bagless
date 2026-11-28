// Grades 4 and 5: science, maths, and health and food.

import { DOWNLOADS, LAB, animal } from "../models";
import { changing } from "./changes";
import { collecting, grouping, ordering, sorting, thingFor, type AnyActivity, type Card, type Predict, type Show, type SortItem, type SortRound, type Supply, type Thing, type Vec3 } from "./engine";
import { fairTests, rolling } from "./forces";
import { fields, fractions } from "./maths";
import { gardening, emptyPot, planted, sprouted, wilted } from "./plants";
import { foodShow, old, prop, wild } from "./props";

const stand = (id: string, show: Show, at: Vec3, turn = 0): Thing => thingFor(show, { id, at, turn });
const item = (id: string, label: string, show: Show, bin: string, why: string): SortItem => ({ id, label, show, bin, why });
const card = (text: string, width = 1.5): Show => ({ text, width });
const rock = { model: wild("rock_largeA", 0.6, 1) };

/* ---------- Science: states of matter ---------- */

const STATE_BINS = [
  { id: "solid", label: "Solid", colour: "#d8b98a" },
  { id: "liquid", label: "Liquid", colour: "#9fd3f5" },
  { id: "gas", label: "Gas", colour: "#e6dbfa" },
];

const matter = sorting("kitchen", [
  {
    id: "everyday",
    title: "Solid, liquid or gas?",
    task: "Sort each one by its state of matter.",
    learned: "A solid keeps its own shape. A liquid flows and takes the shape of its container. A gas spreads out to fill all the space it is in.",
    hint: "Does it keep its shape, pour, or spread out everywhere?",
    bins: STATE_BINS,
    items: [
      item("rock", "Rock", rock, "solid", "A rock keeps its own shape."),
      item("milk", "Milk", card("Milk"), "liquid", "Milk pours and takes the shape of the glass."),
      item("air", "Air", card("Air"), "gas", "Air spreads out to fill a room."),
      item("cheese", "Cheese", foodShow("cheese"), "solid", "Cheese keeps its shape."),
      item("honey", "The honey", foodShow("honey", 0.7), "liquid", "Honey flows, even though it flows slowly."),
      item("vapour", "Water vapour", card("Water vapour", 1.9), "gas", "Water vapour is water as a gas."),
    ],
  },
  {
    id: "tricky",
    title: "The tricky ones",
    task: "These can fool you. Think carefully, then sort them.",
    predict: { question: "Flour can be poured. Does that make it a liquid?", options: ["Yes, if it pours it is a liquid", "No, each tiny grain keeps its own shape"], answer: 1 },
    learned: "Flour and sand pour, but each tiny grain is a solid with its own shape. Thick honey is still a liquid. The bubbles in a fizzy drink are gas.",
    hint: "Look at one tiny piece. Does it keep its own shape?",
    bins: STATE_BINS,
    items: [
      item("flour", "Flour", card("Flour"), "solid", "Each grain of flour is a tiny solid."),
      item("sand", "Sand", card("Sand"), "solid", "Each grain of sand is a tiny solid."),
      item("oil", "Cooking oil", foodShow("bottle-oil", 0.6, 1), "liquid", "The oil inside flows and pours."),
      item("bubbles", "Fizz bubbles", card("Fizz bubbles", 1.9), "gas", "The bubbles are full of gas."),
      item("candle", "Candle wax", { model: prop("Candle_1", 0.8) }, "solid", "At room temperature, candle wax keeps its shape."),
      item("juice", "Juice", card("Juice"), "liquid", "Juice flows and pours."),
    ],
  },
  {
    id: "particles",
    title: "Think about particles",
    task: "Match each clue to a solid, a liquid or a gas.",
    learned: "In a solid, particles stay in place and wiggle. In a liquid, they stay close but slide past each other. In a gas, they are far apart and move quickly.",
    hint: "Use the magnifier idea: are the particles in rows, sliding, or flying?",
    bins: STATE_BINS,
    items: [
      item("rows", "Fixed rows", card("Fixed rows", 1.7), "solid", "Only solid particles stay in fixed places."),
      item("slide", "Slide past", card("Slide past", 1.7), "liquid", "Liquid particles slide past each other."),
      item("far", "Far apart", card("Far apart", 1.7), "gas", "Gas particles are far apart."),
      item("own", "Own shape", card("Own shape", 1.7), "solid", "A solid keeps its own shape."),
      item("pours", "Cup's shape", card("Cup's shape", 1.7), "liquid", "A liquid takes the shape of its cup."),
      item("fills", "Fills a room", card("Fills a room", 1.7), "gas", "A gas spreads to fill the space."),
    ],
  },
]);

const reversible = (question: string, undone: boolean): Predict => ({ question, options: ["Yes, it can be undone", "No, it can't be undone"], answer: undone ? 0 : 1 });

const materials = changing([
  {
    id: "chocolate",
    material: "chocolate",
    title: "Melt the chocolate",
    task: "Melt all the chocolate. Then try to turn it back into a solid.",
    predict: reversible("Can melted chocolate become solid again?", true),
    learned: "Cooling made the chocolate solid again. Melting is a reversible change. No new material was made.",
    hint: "Heat it until it is all liquid. Then press Cool it.",
    solve: ["heat", "wait:6", "cool", "wait:6"],
  },
  {
    id: "egg",
    material: "egg",
    title: "Cook an egg",
    task: "Cook the egg fully. Then cool it and see if it turns raw again.",
    predict: reversible("Can cooling turn a cooked egg back into a raw egg?", false),
    learned: "The egg stayed cooked. Cooking made new materials, so cooling can't undo it. This is an irreversible change.",
    hint: "Heat it until it is 100% cooked. Then cool it for a while.",
    solve: ["heat", "wait:7", "cool", "wait:5"],
  },
  {
    id: "wood",
    material: "wood",
    title: "Burn the wood",
    task: "Burn the logs until only ash is left. Then try cooling the ash.",
    predict: reversible("Can cooling turn ash back into wood?", false),
    learned: "Burning is irreversible. It made new materials: ash, smoke and gases. Fire is dangerous, so only grown-ups should light one.",
    hint: "Light the fire, wait until the wood is all burnt, then cool it.",
    solve: ["heat", "wait:8", "cool", "wait:5"],
  },
  {
    id: "salt",
    material: "salt",
    title: "Where did the salt go?",
    task: "Dissolve the salt in water. Then find a way to get the dry salt back.",
    predict: reversible("The salt will seem to vanish in water. Can you get it back?", true),
    learned: "The salt was there all along. When the water evaporated, the salt was left behind. Dissolving can be reversed.",
    hint: "Pour water, stir, then heat until all the water has gone.",
    solve: ["pour", "stir", "heat", "wait:9"],
  },
]);

/* ---------- Science: plants and forces ---------- */

const fairness = gardening([
  {
    id: "light",
    title: "A fair test for light",
    task: "Does a plant need light? Grow seeds in Pot A (sun) and Pot C (cupboard). Water both the same number of times.",
    predict: { question: "Will a seed in a dark cupboard sprout at all?", options: ["Yes, it can sprout without light", "No, nothing will happen"], answer: 0 },
    learned: "Both seeds sprouted, but only the one in light grew strong. It was a fair test because only the light was different. Everything else matched.",
    begin: () => [emptyPot(), emptyPot(), emptyPot(false)],
    done: (g) => {
      const [a, , c] = g.pots;
      return a.sunny && !c.sunny && a.growth >= 3 && c.pale >= 3 && a.waterings === c.waterings;
    },
    hint: (g) => {
      const [a, , c] = g.pots;
      if (!a.seed || !c.seed) return "Plant a seed in Pot A and in Pot C.";
      if (a.waterings !== c.waterings) return "A fair test needs the same water for both. Water the one that has had less.";
      return "Wait a day at a time. Water both together when their soil is dry.";
    },
    solve: ["pot:0", "plant", "water", "pot:2", "plant", "water", "day", "day", "pot:0", "water", "pot:2", "water", "day", "day", "pot:0", "water", "pot:2", "water", "day"],
  },
  {
    id: "water",
    title: "A fair test for water",
    task: "Does a seed need water? Plant Pot A and Pot B in the sun. Water only Pot A. Watch for at least 5 days.",
    predict: { question: "What will happen to the seed with no water?", options: ["It will grow slowly", "It will not sprout"], answer: 1 },
    learned: "Without water, the seed did not sprout. Starting to grow is called germination, and it needs water.",
    begin: () => [emptyPot(), emptyPot(), emptyPot(false)],
    done: (g) => {
      const [a, b] = g.pots;
      return a.sunny && b.sunny && a.growth >= 3 && b.seed && b.waterings === 0 && g.day >= 5;
    },
    hint: (g) => {
      const [a, b] = g.pots;
      if (!a.seed || !b.seed) return "Plant a seed in Pot A and Pot B.";
      if (b.waterings) return "Pot B was watered. Press Start again, and keep Pot B dry.";
      return a.water === 0 ? "Water Pot A only." : "Wait a day.";
    },
    solve: ["pot:0", "plant", "water", "pot:1", "plant", "pot:0", "day", "day", "water", "day", "day", "water", "day"],
  },
  {
    id: "flood",
    title: "Too much of a good thing",
    task: "Find out what happens if Pot A gets far too much water for several days.",
    predict: { question: "Is more water always better for a plant?", options: ["Yes", "No, too much can harm it"], answer: 1 },
    learned: "Roots need air as well as water. In flooded soil they can't get enough air, so the plant wilts.",
    begin: () => [planted({ soak: 2, growth: 5, water: 1, waterings: 3 }), emptyPot(), emptyPot(false)],
    done: (g) => g.pots[0].soggy >= 2,
    hint: () => "Water Pot A twice, then wait. Keep the soil flooded for two days.",
    solve: ["water", "water", "day", "day"],
  },
  {
    id: "rescue",
    title: "Plant rescue",
    task: "This plant is wilting. Rescue it and help it grow fully. Don't give it too much water.",
    learned: "A wilting plant can often recover if it gets water in time. Check the soil before watering: damp soil does not need more.",
    begin: () => [planted({ soak: 2, growth: 3, thirsty: 3, waterings: 2 }), emptyPot(), emptyPot(false)],
    done: (g) => sprouted(g.pots[0]) && !wilted(g.pots[0]) && g.pots[0].growth >= 5,
    hint: (g) => {
      const p = g.pots[0];
      if (p.water > 2) return "The soil is flooded. Wait and let it drain.";
      return p.water === 0 ? "The soil is dry. Water it once." : "The soil is damp. Wait a day.";
    },
    solve: ["water", "day", "day"],
  },
]);

const ramps = rolling([
  {
    id: "surfaces",
    title: "Test the surfaces",
    task: "Which surface lets the cart roll furthest? Keep the ramp the same, and test at least 3 surfaces.",
    predict: { question: "On which surface will the cart roll furthest?", options: ["Sand", "Carpet", "Ice"], answer: 2 },
    learned: "The cart rolled furthest on ice. Friction is a force that slows moving things. Rough surfaces like sand make more friction than smooth ones.",
    hint: "Choose one ramp height. Change only the surface, and press Let go each time.",
    done: (runs) => fairTests(runs, "height", "surface"),
    solve: ["height:2", "surface:ice", "release", "wait:4", "surface:wood", "release", "wait:4", "surface:sand", "release", "wait:4"],
  },
  {
    id: "heights",
    title: "Test the ramp",
    task: "How does ramp height change the distance? Keep the surface the same, and test all 3 heights.",
    predict: { question: "What happens when the ramp is taller?", options: ["The cart goes further", "The cart stops sooner", "Nothing changes"], answer: 0 },
    learned: "A taller ramp made the cart faster at the bottom, so it rolled further. In a fair test, we change one thing and keep the others the same.",
    hint: "Choose one surface. Test ramp 1, ramp 2 and ramp 3.",
    done: (runs) => fairTests(runs, "surface", "height"),
    solve: ["surface:wood", "height:1", "release", "wait:4", "height:2", "release", "wait:4", "height:3", "release", "wait:4"],
  },
  {
    id: "park-far",
    title: "Parking challenge 1",
    task: "Park the cart in the green zone, between 8 and 10 metres. Choose the ramp and the surface.",
    learned: "You used evidence from tests to choose. That is how engineers plan slopes, brakes and road surfaces.",
    hint: "On wood, each step of ramp height adds 3 metres.",
    target: [8, 10],
    done: (runs) => runs.some((r) => r.distance >= 8 && r.distance <= 10),
    solve: ["surface:wood", "height:3", "release", "wait:4"],
  },
  {
    id: "park-near",
    title: "Parking challenge 2",
    task: "Now park between 2.5 and 3.5 metres.",
    learned: "There was more than one answer: a low ramp with a smooth surface, or a taller ramp with a rougher one.",
    hint: "On carpet, each step of ramp height adds one and a half metres.",
    target: [2.5, 3.5],
    done: (runs) => runs.some((r) => r.distance >= 2.5 && r.distance <= 3.5),
    solve: ["surface:carpet", "height:2", "release", "wait:4"],
  },
]);

/* ---------- Maths ---------- */

const pizzaShare = fractions([
  { id: "half", title: "Make a half", task: "Cut the pizza into 4 pieces. Put one half of it on your plate.", want: [1, 2], pieces: 4, learned: "Two quarters make one half. 2/4 and 1/2 are equivalent fractions.", hint: "Half of 4 pieces is how many?" },
  { id: "three-quarters", title: "Three quarters", task: "Cut the pizza into 8 pieces. Put three quarters on your plate.", want: [3, 4], pieces: 8, learned: "3/4 is the same as 6/8. Multiply the top and the bottom by 2.", hint: "First find one quarter of 8 pieces. Then take three of those." },
  { id: "two-thirds", title: "Two thirds", task: "Cut the pizza into 6 pieces. Share out two thirds.", want: [2, 3], pieces: 6, learned: "2/3 equals 4/6. The bottom number tells how many equal parts. The top tells how many we take.", hint: "Split 6 pieces into 3 equal groups." },
  { id: "bigger", title: "Which is bigger?", task: "Which is bigger: 1/4 or 3/8? Put the bigger share on your plate.", want: [3, 8], predict: { question: "Which is the bigger share?", options: ["1/4", "3/8", "They are the same"], answer: 1 }, learned: "1/4 is the same as 2/8, so 3/8 is bigger. Making the bottom numbers match helps us compare.", hint: "Cut into 8. How many eighths make one quarter?" },
]);

const pizzaSums = fractions([
  { id: "add-quarters", title: "Add quarters", task: "Put 1/4 + 2/4 of the pizza on your plate.", want: [3, 4], learned: "1/4 + 2/4 = 3/4. When the bottom numbers match, add only the top numbers.", hint: "Cut into 4. Take one piece, then two more." },
  { id: "half-quarter", title: "A half and a quarter", task: "Put 1/2 + 1/4 of the pizza on your plate.", want: [3, 4], predict: { question: "What is 1/2 + 1/4?", options: ["2/6", "3/4", "2/4"], answer: 1 }, learned: "1/2 is 2/4, and 2/4 + 1/4 = 3/4. We make the pieces the same size before adding.", hint: "Change the half into quarters first." },
  { id: "left-over", title: "What is left?", task: "A friend ate 3/8 of a pizza. Put the amount that was left on your plate.", want: [5, 8], learned: "A whole pizza is 8/8. 8/8 − 3/8 = 5/8.", hint: "A whole pizza is 8 eighths. Take away 3." },
  { id: "simplest", title: "Fewest pieces", task: "Show 2/6 of the pizza, but cut it into as few pieces as you can: use thirds.", want: [1, 3], pieces: 3, learned: "2/6 is the same as 1/3. Dividing the top and bottom by 2 gives the simplest form.", hint: "Divide both 2 and 6 by 2." },
]);

const eachHas = (each: number, spare = 0) => (counts: number[], left: number) => {
  if (counts.some((c) => c !== counts[0])) return "The groups aren't equal yet.";
  if (counts[0] !== each) return counts[0] < each ? "Each crate can take more." : "Each crate has too many.";
  return Number.isFinite(left) && left !== spare ? "Check how many are left over." : null;
};

const deals = (n: number) => Array.from({ length: n }, () => "deal");

const crates = grouping(
  "market",
  [
    { id: "multiply", title: "Pack the order", task: "A shop orders 4 crates with 6 apples in each. Pack the order.", predict: { question: "How many apples is that altogether?", options: ["10", "24", "46"], answer: 1 }, learned: "4 × 6 = 24. Multiplication is a quick way to add equal groups.", hint: "Put 6 in each of the 4 crates.", crates: 4, item: foodShow("apple", 0.3, 0.34), judge: eachHas(6), answer: deals(6) },
    { id: "divide", title: "Share the pears", task: "Share 32 pears equally between 4 crates.", predict: { question: "How many pears will go in each crate?", options: ["6", "8", "28"], answer: 1 }, learned: "32 ÷ 4 = 8. We can check it with multiplication: 4 × 8 = 32.", hint: "Keep giving one to every crate until none are left.", crates: 4, total: 32, item: foodShow("pear", 0.3, 0.4), judge: eachHas(8), answer: deals(8), readout: ["32 pears · 4 crates"] },
    { id: "remainder", title: "Some left over", task: "Share 26 oranges equally between 4 crates. Share as many as you can.", predict: { question: "Will there be any oranges left over?", options: ["Yes", "No"], answer: 0 }, learned: "Each crate gets 6 and 2 are left over. 26 ÷ 4 = 6 remainder 2.", hint: "Stop when there aren't enough to give one to every crate.", crates: 4, total: 26, item: foodShow("orange", 0.3, 0.34), judge: eachHas(6, 2), answer: deals(6), readout: ["26 oranges · 4 crates"] },
    { id: "full-crates", title: "Full crates", task: "A crate is full with 7 tomatoes. You have 30. Fill all 4 crates with the same number, as full as you can.", learned: "4 crates of 7 use 28 tomatoes, leaving 2. 30 = 4 × 7 + 2.", hint: "Which number times 4 gets closest to 30 without going over?", crates: 4, total: 30, item: foodShow("tomato", 0.3, 0.34), judge: eachHas(7, 2), answer: deals(7), readout: ["30 tomatoes · 4 crates"] },
  ],
  prop("FarmCrate_Empty", 0.5, 1.3),
);

const farmLand = fields([
  { id: "area-12", title: "Build a field", task: "Make one field with an area of 12 squares and a fence 14 sides long.", area: 12, fence: 14, example: [4, 3], learned: "Area is the space inside, counted in squares. Perimeter is the distance around the edge. A 4 by 3 field has area 12 and perimeter 14.", hint: "Try a rectangle. Which two numbers multiply to make 12?" },
  { id: "long-fence", title: "Same space, more fence", task: "Keep the area at 12 squares, but use a fence 16 sides long.", predict: { question: "Can two fields with the same area need different lengths of fence?", options: ["Yes", "No, same area means same fence"], answer: 0 }, area: 12, fence: 16, example: [6, 2], learned: "A long thin field needed more fence than a compact one, even with the same area.", hint: "Make the field longer and thinner." },
  { id: "most-space", title: "The most space", task: "You have 16 fence sides. Make a field with an area of 16 squares.", area: 16, fence: 16, example: [4, 4], learned: "With 16 sides of fence, a 4 by 4 square holds the most space. A 7 by 1 field uses the same fence but holds only 7.", hint: "Which shape has four equal sides?" },
  { id: "least-fence", title: "Save the fence", task: "A farmer needs 9 squares of land. Fence it using only 12 sides.", area: 9, fence: 12, example: [3, 3], learned: "A 3 by 3 square needs just 12 sides. Squarer shapes waste less fence.", hint: "Make it as square as you can." },
]);

const coin = (value: number): Supply => ({ id: `c${value}`, label: `${value}`, show: { coin: value }, tags: [], value });
const COINS = [1, 2, 5, 10, 20].map(coin);

const amount = (total: number, most?: number) => (picked: Supply[]) => {
  const sum = picked.reduce((n, c) => n + (c.value ?? 0), 0);
  if (sum !== total) return sum < total ? "That is not enough yet. Work it out again." : "That is too much. Work it out again.";
  if (most && picked.length > most) return `The amount is right! Now do it with only ${most} coins.`;
  return null;
};

const counter = { label: "Counter · tap a coin to take it back", colour: "#d9b26f" };
const shop = (goods: string): Thing[] => [stand("stall", { model: prop("Stall_Empty", 2.4) }, [-4.7, 0, -1.3], 0.35), stand("goods", foodShow(goods, 1.1, 1), [4.6, 0, -1.3])];

const money = collecting("market", [
  { id: "change", title: "Give the change", task: "A pineapple costs 33. The shopper pays 50. Put their change on the counter.", learned: "50 − 33 = 17. You can count up: 33 to 40 is 7, and 40 to 50 is 10.", hint: "Count up from 33 to 50.", sign: "Price 33 · Paid 50", supplies: COINS, into: counter, judge: amount(17), answer: ["c10", "c5", "c2"], props: shop("pineapple") },
  { id: "three-lots", title: "Buy three", task: "Apples cost 8 each. Pay exactly for 3 apples.", learned: "3 × 8 = 24, so three apples cost 24.", hint: "Find 3 lots of 8.", sign: "1 apple: 8", supplies: COINS, into: counter, judge: amount(24), answer: ["c20", "c2", "c2"], props: shop("apple") },
  { id: "fewest", title: "Fewest coins", task: "Pay 38 using no more than 5 coins.", predict: { question: "What is a good way to use fewer coins?", options: ["Start with the biggest coins", "Start with the smallest coins"], answer: 0 }, learned: "20 + 10 + 5 + 2 + 1 = 38. Starting with the biggest coins uses fewer of them.", hint: "Use the 20 first, then the next biggest coin that fits.", sign: "Pay 38", supplies: COINS, into: counter, judge: amount(38, 5), answer: ["c20", "c10", "c5", "c2", "c1"], props: shop("cheese") },
  { id: "two-items", title: "A two-step problem", task: "Bread costs 14 and milk costs 9. The shopper pays 50. Give the change.", learned: "First add: 14 + 9 = 23. Then subtract: 50 − 23 = 27. Some problems need two steps.", hint: "First find the cost of both together.", sign: "14 + 9 · Paid 50", supplies: COINS, into: counter, judge: amount(27), answer: ["c20", "c5", "c2"], props: shop("loaf") },
]);

/* ---------- Health and food ---------- */

const dish = (id: string, label: string, tags: string[], model = id, width = 0.75): Supply => ({ id, label, tags, show: foodShow(model, width, 0.85) });

const PANTRY: Supply[] = [
  dish("apple", "Apple", ["produce"]),
  dish("broccoli", "Broccoli", ["produce"]),
  dish("carrot", "Carrot", ["produce"]),
  dish("banana", "Banana", ["produce"]),
  dish("bread", "Bread", ["grain"], "loaf"),
  dish("rice", "Rice ball", ["grain"], "rice-ball"),
  dish("egg", "Egg", ["protein"]),
  dish("fish", "Fish", ["protein", "meat"]),
  dish("meat", "Cooked meat", ["protein", "meat"], "meat-cooked"),
  dish("cheese", "Cheese", ["dairy"]),
  dish("water", "Water", ["water"], "glass", 0.5),
  dish("cake", "Cake", ["sometimes"]),
  dish("donut", "Donut", ["sometimes"], "donut-sprinkles"),
  dish("fries", "Fries", ["sometimes"]),
  dish("soda", "Fizzy drink", ["sometimes"], "soda-glass", 0.5),
];

type Need = { tag: string; atLeast: number; say: string };

const meal = (needs: Need[], no: { tag: string; say: string }[]) => (picked: Supply[]) => {
  const unwanted = no.find((n) => picked.some((p) => p.tags.includes(n.tag)));
  if (unwanted) return unwanted.say;
  const missing = needs.find((n) => picked.filter((p) => p.tags.includes(n.tag)).length < n.atLeast);
  return missing ? missing.say : null;
};

const NEED = {
  produce: (atLeast: number): Need => ({ tag: "produce", atLeast, say: atLeast > 1 ? `Add more fruit or vegetables. You need at least ${atLeast}.` : "Add a fruit or a vegetable." }),
  grain: { tag: "grain", atLeast: 1, say: "Add a grain food, such as bread or rice. It gives energy." },
  protein: { tag: "protein", atLeast: 1, say: "Add a protein food. It helps the body grow and repair." },
  dairy: { tag: "dairy", atLeast: 1, say: "Add a dairy food. It has calcium for bones and teeth." },
  water: { tag: "water", atLeast: 1, say: "Don't forget a drink of water." },
};
const EVERYDAY = [{ tag: "sometimes", say: "This meal is for every day. Save cakes, fries and fizzy drinks for sometimes." }];

const plate = (id: string, title: string, task: string, judge: (picked: Supply[]) => string | null, answer: string[], learned: string, hint: string, more?: { begin?: string[]; predict?: Predict; sign?: string }) => ({
  id,
  title,
  task,
  judge,
  answer,
  learned,
  hint,
  once: true,
  supplies: PANTRY,
  into: { label: "Your plate · tap food to put it back", colour: "#f4f1ea", round: false },
  ...more,
});

const plates = collecting("market", [
  plate("lunch", "Build a lunch", "Make an everyday lunch with a fruit or vegetable, a grain, a protein food and water.", meal([NEED.produce(1), NEED.grain, NEED.protein, NEED.water], EVERYDAY), ["apple", "bread", "egg", "water"], "Different food groups do different jobs. Eating a mix helps your body get what it needs.", "Choose one from each group in the task, and a drink."),
  plate("colourful", "A colourful plate", "Make a meal with at least 3 different fruits or vegetables, plus a grain, a protein food and water.", meal([NEED.produce(3), NEED.grain, NEED.protein, NEED.water], EVERYDAY), ["apple", "broccoli", "carrot", "rice", "fish", "water"], "Different colours of fruit and vegetables give different vitamins. Try to fill about half your plate with them.", "Pick three different fruits or vegetables first."),
  plate("fix", "Fix this plate", "This plate needs fixing for an everyday meal. Swap things so it has 2 fruits or vegetables, a grain, a protein food and water.", meal([NEED.produce(2), NEED.grain, NEED.protein, NEED.water], EVERYDAY), ["banana", "carrot", "bread", "egg", "water"], "Cakes and fries can be enjoyed sometimes. Everyday meals are built from foods that help you grow and stay active.", "Tap the foods on the plate to put them back. Then add what is missing.", { begin: ["fries", "soda", "donut"] }),
  plate("friend", "A meal for a friend", "Your friend doesn't eat meat or fish. Make them a meal with a vegetable or fruit, a grain, a protein food, dairy and water.", meal([NEED.produce(1), NEED.grain, NEED.protein, NEED.dairy, NEED.water], [{ tag: "meat", say: "Your friend doesn't eat meat or fish. Find another protein food." }, ...EVERYDAY]), ["broccoli", "rice", "egg", "cheese", "water"], "People eat in different ways. Eggs, dairy, beans, lentils and nuts can give protein too. Always check for allergies.", "Which protein food here is not meat or fish?", { predict: { question: "Can a meal have protein without meat or fish?", options: ["Yes", "No"], answer: 0 } }),
]);

const GROUPS = [
  { id: "produce", label: "Fruit & veg", colour: "#b8e08a" },
  { id: "grain", label: "Grains", colour: "#f2d48f" },
  { id: "protein", label: "Protein", colour: "#f0a08c" },
  { id: "dairy", label: "Dairy", colour: "#cfe6fb" },
];

const food = (id: string, label: string, bin: string, why: string, model = id) => item(id, label, foodShow(model, 0.7, 0.8), bin, why);

const GRAIN_WHY = "It is made from a grain, such as wheat or rice.";

const foodGroups: SortRound[] = [
  { id: "first", title: "Food groups", task: "Sort the foods into their food groups.", learned: "Fruit and vegetables give vitamins. Grains give energy. Protein foods help growth and repair. Dairy foods give calcium.", hint: "Think about where each food comes from.", bins: GROUPS.slice(0, 3), items: [food("apple", "Apple", "produce", "An apple is a fruit."), food("bread", "Bread", "grain", GRAIN_WHY, "loaf"), food("egg", "Egg", "protein", "Eggs are a protein food."), food("broccoli", "Broccoli", "produce", "Broccoli is a vegetable."), food("rice", "Rice", "grain", GRAIN_WHY, "rice-ball"), food("fish", "Fish", "protein", "Fish is a protein food.")] },
  { id: "four", title: "Four groups", task: "Now sort into four groups.", learned: "Milk, cheese and yoghurt are dairy foods. Their calcium helps build strong bones and teeth.", hint: "Which foods are made from milk?", bins: GROUPS, items: [food("cheese", "Cheese", "dairy", "Cheese is made from milk."), food("carrot", "Carrot", "produce", "A carrot is a vegetable."), food("cereal", "Cereal", "grain", GRAIN_WHY, "bowl-cereal"), food("meat", "Meat", "protein", "Meat is a protein food.", "meat-cooked"), item("milk", "Milk", card("Milk", 1.1), "dairy", "Milk is a dairy food."), food("grapes", "Grapes", "produce", "Grapes are a fruit.")] },
];

const groupsSort = sorting("market", foodGroups);

const steps = (list: string[], extra: string[], width = 1.65): Card[] => [...list, ...extra].map((text, i) => ({ id: `s${i}`, label: text, show: card(text, width) }));

const routine = (id: string, title: string, task: string, answer: string[], extra: string[], learned: string, hint: string, props: Thing[]) => ({ id, title, task, answer, cards: steps(answer, extra), learned, hint, props });

const SINK = stand("sink", { model: LAB.sink }, [-4.8, 0, -2]);
const FRIDGE = stand("fridge", { model: LAB.fridge }, [4.8, 0, -2.4]);

const hygiene = ordering("kitchen", [
  routine("hands", "Wash your hands", "Put the handwashing steps in order. Leave out anything that doesn't belong.", ["Wet", "Add soap", "Scrub 20 sec", "Rinse", "Dry"], ["Wipe on shirt"], "Soap and scrubbing for about 20 seconds help to remove germs. Remember backs of hands, thumbs and under nails.", "Water comes first. Soap needs scrubbing before you rinse it off.", [SINK]),
  routine("salad", "Make a safe salad", "Put the steps for making a salad safely in order.", ["Wash hands", "Wash veg", "Ask grown-up", "Cut and mix", "Chill rest"], ["Lick spoon"], "Clean hands and washed food stop many germs. Always get a grown-up's help with knives. Put leftovers in the fridge.", "Start clean. Get help before anything sharp is used.", [SINK, FRIDGE]),
  routine("sneeze", "Stop germs spreading", "You are about to cook, and you sneeze into your hands. Put what you do next in order.", ["Stop cooking", "Wash hands", "Dry hands", "Cook again"], ["Carry on"], "Germs can travel on hands to food. Washing before you touch food again helps keep everyone well.", "Don't touch the food until your hands are clean.", [SINK]),
]);

const KEEP = [
  { id: "fridge", label: "Fridge", colour: "#bfe6ff" },
  { id: "cupboard", label: "Cupboard", colour: "#e5c9a0" },
];
const BOARDS = [
  { id: "raw", label: "Raw meat board", colour: "#f3a99a" },
  { id: "ready", label: "Ready-to-eat board", colour: "#bfe39a" },
];

const safeFood = sorting("kitchen", [
  { id: "store", title: "Put the shopping away", task: "Which foods must go in the fridge, and which can stay in the cupboard?", learned: "Cold slows down germs. Fresh milk, raw meat, raw fish and cheese belong in the fridge.", hint: "Which foods would spoil quickly if they stayed warm?", bins: KEEP, items: [item("milk", "Fresh milk", card("Fresh milk"), "fridge", "Fresh milk spoils if it stays warm."), food("meat", "Raw meat", "fridge", "Raw meat must be kept cold.", "meat-raw"), food("fish", "Raw fish", "fridge", "Raw fish must be kept cold."), food("can", "Sealed can", "cupboard", "A sealed can is safe in the cupboard until it is opened."), food("cereal", "Dry cereal", "cupboard", "Dry cereal keeps well in a cupboard.", "bowl-cereal"), food("cheese", "Cheese", "fridge", "Most cheese keeps best in the fridge.")] },
  { id: "separate", title: "Keep raw meat apart", task: "Sort the foods onto two chopping boards so raw germs can't spread.", predict: { question: "Should raw meat and salad share a chopping board?", options: ["Yes", "No, keep them apart"], answer: 1 }, learned: "Raw meat and fish can carry germs that cooking kills. Keep them away from food that is eaten without more cooking.", hint: "Which food still needs cooking to be safe?", bins: BOARDS, items: [food("meat", "Raw meat", "raw", "Raw meat can carry germs.", "meat-raw"), food("tomato", "Tomato", "ready", "A washed tomato is eaten raw, so keep it apart."), food("sausage", "Raw sausage", "raw", "A raw sausage can carry germs.", "hot-dog-raw"), food("bread", "Bread", "ready", "Bread is ready to eat.", "loaf"), food("fish", "Raw fish", "raw", "Raw fish can carry germs."), food("apple", "Apple", "ready", "A washed apple is ready to eat.")] },
]);

const picture = (id: string, label: string, show: Show): Card => ({ id, label, show });
const journey = (id: string, title: string, task: string, cards: Card[], learned: string, hint: string) => ({ id, title, task, cards, answer: cards.map((c) => c.label), learned, hint });

const farmToTable = ordering("farm", [
  journey("bread", "How is bread made?", "Put the journey of bread in order, from the field to your plate.", [picture("grow", "Wheat grows", { model: wild("crops_wheatStageB", 0.9, 1.2) }), picture("cut", "Harvest", { model: { src: DOWNLOADS.hay, h: 0.8, w: 1.2 } }), picture("mill", "Mill to flour", { model: old("Mill", 1.5, 1.3) }), picture("bake", "Bake", foodShow("loaf", 1.2)), picture("eat", "Eat", foodShow("sandwich", 1.1))], "Wheat is harvested, and its grains are ground into flour. Flour is mixed into dough and baked into bread.", "The plant must grow before anything else can happen."),
  journey("milk", "Where does milk come from?", "Put the journey of milk in order.", [picture("graze", "Cow eats grass", { actor: animal("Cow"), height: 1.2 }), picture("milking", "Milking", { model: prop("Bucket_Metal", 0.9) }), picture("heat", "Heated to kill germs", foodShow("pot-stew", 1.1)), picture("pack", "Packed in cartons", foodShow("carton", 0.8, 1.1)), picture("drink", "Drink", foodShow("glass", 0.6, 0.9))], "Most shop milk is pasteurised: heated for a short time to kill harmful germs, then cooled and packed.", "Milk is made safe before it is packed."),
  journey("apples", "From blossom to snack", "Put the journey of an apple in order.", [picture("blossom", "Blossom", { model: wild("flower_redA", 0.9) }), picture("tree", "Apples grow", { model: wild("tree_oak", 1.5) }), picture("pick", "Pick", { model: prop("FarmCrate_Apple", 0.8, 1.2) }), picture("sell", "Sold at market", { model: prop("Stall_Empty", 1.4, 1.4) }), picture("wash", "Wash and eat", foodShow("apple", 0.8))], "An apple grows from a tree's blossom. Bees help by carrying pollen between flowers.", "A flower comes before its fruit."),
]);

const SOURCES = [
  { id: "plant", label: "From plants", colour: "#b8e08a" },
  { id: "animal", label: "From animals", colour: "#f6d29a" },
];

const whereFrom = sorting("farm", [
  { id: "sources", title: "Plant or animal?", task: "Does each food come from a plant or from an animal?", learned: "All our food starts with living things. Even animals depend on plants for their food.", hint: "Did it grow in soil or on a tree, or did an animal make it?", bins: SOURCES, items: [food("egg", "Egg", "animal", "Hens lay eggs."), food("apple", "Apple", "plant", "Apples grow on trees."), food("cheese", "Cheese", "animal", "Cheese is made from animals' milk."), food("bread", "Bread", "plant", "Bread is mostly made from wheat flour.", "loaf"), food("honey", "Honey", "animal", "Bees make honey from flower nectar.", "honey"), food("corn", "Corn", "plant", "Corn grows on a plant.")] },
]);

export const SENIOR_ACTIVITIES: Record<string, AnyActivity> = {
  "s-matter": matter,
  "s-changes": materials,
  "s-plants": fairness,
  "s-forces": ramps,
  "s-fraction-share": pizzaShare,
  "s-fraction-sums": pizzaSums,
  "s-crates": crates,
  "s-fields": farmLand,
  "s-money": money,
  "s-plates": plates,
  "s-food-groups": groupsSort,
  "s-hygiene": hygiene,
  "s-safe-food": safeFood,
  "s-farm": farmToTable,
  "s-sources": whereFrom,
};
