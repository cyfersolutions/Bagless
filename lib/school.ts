// Lessons for Grades 1 to 5. Each has a short story, hands-on missions (see
// lib/activities), and a quiz picked from a few questions.

import type { Lesson, Subject, Visual } from "./content";
import { sample, shuffle } from "./random";

/** [question, right answer, wrong answers…] */
type Row = [string, string, ...string[]];

const written = (text: string): Visual => ({ kind: "text", text });

type Plan = {
  id: string;
  title: string;
  /** A small picture for the lesson. */
  emoji: string;
  /** Which activity to play. */
  lab: string;
  welcome: string;
  /** [picture, words] */
  story: [string, string][];
  quiz: Row[];
};

export function school({ id, title, emoji, lab, welcome, story, quiz }: Plan): Lesson {
  return {
    id,
    title,
    badge: emoji,
    icon: { kind: "emoji", emoji },
    experiment: true,
    story: story.map(([picture, text]) => ({ visual: { kind: "emoji", emoji: picture }, text })),
    makeGame: () => ({ type: "lab", lab, prompt: welcome }),
    makeQuiz: () =>
      sample(quiz, 4).map(([prompt, answer, ...wrong]) => {
        const options = shuffle([answer, ...wrong]);
        return { prompt, options: options.map(written), answer: options.indexOf(answer) };
      }),
  };
}

const chapter = (id: string, title: string, glyph: string, ...lessons: Lesson[]) => ({ id, title, glyph, lessons });

/* ============ Grades 1 to 3 ============ */

const jPlant = school({
  id: "j-plant",
  title: "Grow a plant",
  emoji: "🌱",
  lab: "j-plant",
  welcome: "Welcome to your little garden!",
  story: [
    ["🌰", "A seed is small, but a tiny new plant is waiting inside it."],
    ["💧", "Water wakes the seed up, and it starts to sprout."],
    ["☀️", "A young plant needs sunlight, air and water to grow strong."],
    ["🌻", "Let's grow a plant and see for ourselves!"],
  ],
  quiz: [
    ["What does a seed need to sprout?", "Water", "A hat", "Music"],
    ["What do green leaves use to make food?", "Sunlight", "Darkness", "Sand"],
    ["What happens to a plant kept in the dark?", "It turns pale and weak", "It grows extra green", "It turns into a seed"],
    ["Which part of a plant drinks water from the soil?", "Roots", "Flowers", "Petals"],
    ["What does a plant do when it has no water?", "It wilts", "It flies", "It gets bigger"],
  ],
});

const jWater = school({
    id: "j-water",
    title: "Melt and freeze",
    emoji: "🧊",
    lab: "water-junior",
    welcome: "Welcome to the water lab!",
    story: [
      ["💧", "Water is all around us. We drink it and wash with it."],
      ["🧊", "When water gets very cold, it turns into hard ice."],
      ["☀️", "When ice gets warm, something happens. Can you guess?"],
      ["🔥", "Let's find out! Real stoves are hot, so always ask a grown-up."],
    ],
    quiz: [
      ["What is ice made of?", "Water", "Glass", "Sugar"],
      ["What does ice do when it gets warm?", "It melts", "It freezes", "It grows"],
      ["What happens to water in a freezer?", "It turns into ice", "It catches fire", "It turns into milk"],
      ["Where will a wet sock dry fastest?", "In the sun", "In the fridge", "In a closed bag"],
      ["Ice is a…", "Solid", "Liquid", "Gas"],
    ],
});

const jHomes = school({
  id: "j-homes",
  title: "Animal homes",
  emoji: "🦊",
  lab: "j-homes",
  welcome: "Let's visit the animals!",
  story: [
    ["🏡", "Animals need a place to live, with food, water and shelter."],
    ["🐄", "Some animals live on farms, where people look after them."],
    ["🌲", "Wild animals find their own food and homes."],
    ["🔍", "Let's work out where each animal belongs!"],
  ],
  quiz: [
    ["Which animal usually lives on a farm?", "Cow", "Wolf", "Fox"],
    ["Which animal is wild?", "Deer", "Pet dog", "Farm horse"],
    ["What do plant eaters eat?", "Plants", "Only meat", "Stones"],
    ["An animal that eats plants and meat is an…", "Omnivore", "Herbivore", "Carnivore"],
    ["What do all animals need?", "Food and water", "Shoes", "A television"],
  ],
});

const jMarket = school({
  id: "j-market",
  title: "The market shop",
  emoji: "🪙",
  lab: "j-market",
  welcome: "Welcome to the market!",
  story: [
    ["🛒", "At the market, things have a price."],
    ["🪙", "We pay with coins. Each coin has a number on it."],
    ["➕", "We add the coins to find how much we have."],
    ["🍎", "Let's go shopping!"],
  ],
  quiz: [
    ["What is 5 + 2?", "7", "6", "8"],
    ["What is 10 + 2 + 2?", "14", "12", "13"],
    ["Which two coins make 6?", "5 and 1", "5 and 2", "2 and 2"],
    ["You have 10 and spend 4. How much is left?", "6", "4", "14"],
    ["How many 2 coins make 8?", "4", "2", "8"],
  ],
});

const jAdding = school({
  id: "j-adding",
  title: "Add and take away",
  emoji: "🧺",
  lab: "j-adding",
  welcome: "Welcome to the apple farm!",
  story: [
    ["🍎", "When we put things together, we add."],
    ["➖", "When some go away, we take away."],
    ["🔢", "Counting carefully helps us check."],
    ["🧺", "Let's fill the apple basket!"],
  ],
  quiz: [
    ["What is 5 + 3?", "8", "7", "9"],
    ["What is 9 − 4?", "5", "6", "13"],
    ["What is 7 + 6?", "13", "12", "11"],
    ["8 + __ = 15", "7", "6", "23"],
    ["There are 12 birds. 5 fly away. How many stay?", "7", "17", "5"],
  ],
});

const jGroups = school({
  id: "j-groups",
  title: "Equal groups",
  emoji: "📦",
  lab: "j-groups",
  welcome: "Let's pack some crates!",
  story: [
    ["📦", "Equal groups have the same number in each."],
    ["🥕", "2 groups of 3 carrots is 6 carrots."],
    ["🤝", "Sharing fairly means everyone gets the same."],
    ["🍓", "Let's pack and share!"],
  ],
  quiz: [
    ["What is 3 groups of 2?", "6", "5", "32"],
    ["4 groups of 3 makes…", "12", "7", "9"],
    ["Share 10 equally between 2. Each gets…", "5", "8", "4"],
    ["Which shows equal groups?", "3, 3 and 3", "1, 3 and 5", "2, 3 and 4"],
    ["5 + 5 + 5 is the same as…", "3 × 5", "5 × 5", "3 + 5"],
  ],
});

const jWords = school({
  id: "j-words",
  title: "Build words",
  emoji: "🔤",
  lab: "j-words",
  welcome: "Welcome to the word library!",
  story: [
    ["🔤", "Words are made from letters."],
    ["👂", "Each letter, or group of letters, makes a sound."],
    ["🧩", "We blend the sounds together to make a word."],
    ["📚", "Let's build some words!"],
  ],
  quiz: [
    ["How do you spell this animal that says moo?", "COW", "KOW", "COU"],
    ["Which word starts like 'fish'?", "Fun", "Van", "Sun"],
    ["Which word rhymes with 'cat'?", "Hat", "Cow", "Dog"],
    ["Which two letters say 'sh'?", "s and h", "c and h", "t and h"],
    ["Which is spelled correctly?", "Bread", "Bred loaf", "Braed"],
  ],
});

const jSentences = school({
  id: "j-sentences",
  title: "Make sentences",
  emoji: "✏️",
  lab: "j-sentences",
  welcome: "Let's write with word cards!",
  story: [
    ["💬", "A sentence tells a whole idea."],
    ["🔠", "It starts with a capital letter."],
    ["⏺️", "A telling sentence ends with a full stop."],
    ["🧩", "Let's put words in order!"],
  ],
  quiz: [
    ["Which is a correct sentence?", "The dog can run.", "the dog can run", "Run the can dog."],
    ["What does a sentence start with?", "A capital letter", "A full stop", "A number"],
    ["Choose the word: I eat ___ orange.", "an", "a", "are"],
    ["Choose the word: Two cats ___ asleep.", "are", "is", "am"],
    ["What comes at the end of a telling sentence?", "A full stop", "A capital letter", "A space only"],
  ],
});

const jClues = school({
  id: "j-clues",
  title: "Read and find",
  emoji: "🔎",
  lab: "j-clues",
  welcome: "Be a reading detective!",
  story: [
    ["🔎", "Good readers look for clues in every sentence."],
    ["🎨", "Words can tell us colour, shape and size."],
    ["🧠", "Read all the clues before you choose."],
    ["🕵️", "Ready, detective?"],
  ],
  quiz: [
    ["It is cold, white and falls from the sky. What is it?", "Snow", "Sand", "A leaf"],
    ["It has pages and we read it. What is it?", "A book", "A cup", "A shoe"],
    ["Which word describes size?", "Tiny", "Run", "Apple"],
    ["It flies and has feathers. What is it?", "A bird", "A fish", "A cow"],
    ["You wear it on your foot. What is it?", "A shoe", "A hat", "A glove"],
  ],
});

export const JUNIOR_SUBJECTS: Subject[] = [
  {
    id: "science",
    name: "Science",
    worldName: "Nature Valley",
    color: "#14a38b",
    deep: "#0b6f5e",
    floaters: ["🌱"],
    chapters: [chapter("jsc1", "Plants", "🌱", jPlant), chapter("jsc2", "Water", "💧", jWater), chapter("jsc3", "Animals", "🦊", jHomes)],
  },
  {
    id: "maths",
    name: "Maths",
    worldName: "Market Town",
    color: "#e8892b",
    deep: "#b3630f",
    floaters: ["+"],
    chapters: [chapter("jma1", "Money", "🪙", jMarket), chapter("jma2", "Add & take away", "±", jAdding), chapter("jma3", "Equal groups", "×", jGroups)],
  },
  {
    id: "english",
    name: "English",
    worldName: "Story Village",
    color: "#7b5cd6",
    deep: "#53399f",
    floaters: ["Aa"],
    chapters: [chapter("jen1", "Words", "Aa", jWords), chapter("jen2", "Sentences", "✏️", jSentences), chapter("jen3", "Reading", "🔎", jClues)],
  },
];

/* ============ Grades 4 and 5 ============ */

const sMatter = school({
  id: "s-matter",
  title: "Solid, liquid or gas?",
  emoji: "🧱",
  lab: "s-matter",
  welcome: "Let's sort matter!",
  story: [
    // These four pages match the four videos for this lesson, in order (public/videos/s-matter-1 to 4).
    ["🧊", "Ice melts into water when it gets warm. When water gets very hot, it turns into steam."],
    ["🔬", "Everything is made of tiny particles. In a solid, the particles are packed tightly together."],
    ["🎈", "A solid keeps its own shape, like a ball. A liquid flows, like juice. A gas spreads out, like the air in a balloon."],
    ["🌧️", "Water changes state again and again. Heat lifts it up as vapour, it makes clouds, and it falls as rain or snow."],
  ],
  quiz: [
    ["Which one is a liquid?", "Cooking oil", "Sand", "Rock"],
    ["Which one spreads to fill a whole room?", "A gas", "A solid", "A liquid"],
    ["Why is sand a solid?", "Each grain keeps its shape", "It can be poured", "It is yellow"],
    ["What are the bubbles in a fizzy drink?", "Gas", "Solid", "Liquid"],
    ["In which state do particles stay in fixed places?", "Solid", "Liquid", "Gas"],
    ["Does air take up space?", "Yes", "No", "Only when it is cold"],
  ],
});

const sChanges = school({
  id: "s-changes",
  title: "Can it change back?",
  emoji: "🍫",
  lab: "s-changes",
  welcome: "Welcome to the changes lab!",
  story: [
    ["🔄", "Some changes can be undone. These are reversible changes."],
    ["🚫", "Others make new materials and can't be undone. These are irreversible."],
    ["🌡️", "Heating and cooling can cause both kinds of change."],
    ["🔥", "Let's test them. Only do real heating with a grown-up."],
  ],
  quiz: [
    ["Which change is reversible?", "Melting chocolate", "Burning paper", "Cooking an egg"],
    ["Which change is irreversible?", "Burning wood", "Freezing water", "Dissolving salt"],
    ["How can you get salt back from salty water?", "Let the water evaporate", "Stir it faster", "Freeze it and eat it"],
    ["When salt dissolves, it…", "is still there in the water", "is destroyed", "turns into water"],
    ["What shows that a new material may have formed?", "It can't be changed back", "It got warm for a moment", "It moved"],
    ["Cooling melted butter makes it solid. This change is…", "reversible", "irreversible", "burning"],
  ],
});

const sPlants = school({
  id: "s-plants",
  title: "Fair tests with plants",
  emoji: "🪴",
  lab: "s-plants",
  welcome: "Welcome to the plant lab!",
  story: [
    ["🌱", "Scientists ask questions and test them fairly."],
    ["⚖️", "In a fair test, we change only one thing."],
    ["👀", "Everything else stays the same, so we can compare."],
    ["🪴", "Let's find out what plants need!"],
  ],
  quiz: [
    ["In a fair test about light, what should change?", "Only the light", "Light and water", "Everything"],
    ["Starting to grow from a seed is called…", "germination", "evaporation", "pollination"],
    ["Can most seeds sprout in the dark?", "Yes, with water and warmth", "No, never", "Only if they have leaves"],
    ["Green plants make food using…", "light, water and air", "only soil", "only darkness"],
    ["Why can too much water harm a plant?", "Its roots can't get enough air", "Water is too heavy for leaves", "It stops sunlight"],
    ["The process by which leaves make food is…", "photosynthesis", "digestion", "condensation"],
  ],
});

const sForces = school({
  id: "s-forces",
  title: "Push, slope and friction",
  emoji: "🛒",
  lab: "s-forces",
  welcome: "Welcome to the test track!",
  story: [
    ["👐", "A force is a push or a pull."],
    ["⛰️", "Gravity pulls things down, so a cart speeds up on a slope."],
    ["🛑", "Friction is a force that slows things sliding or rolling over surfaces."],
    ["🛒", "Let's test carts and collect results!"],
  ],
  quiz: [
    ["Which force pulls things towards the ground?", "Gravity", "Friction", "Magnetism"],
    ["Which force slows a rolling cart?", "Friction", "Light", "Heat"],
    ["Which surface usually gives the least friction?", "Ice", "Sand", "Carpet"],
    ["A taller ramp makes the cart…", "go faster at the bottom", "go slower at the bottom", "stop sooner"],
    ["Why repeat a test?", "To check the result", "To make it unfair", "To change everything"],
    ["Why do shoes have rough soles?", "For more grip", "To slide more", "To be lighter"],
  ],
});

const sShare = school({
  id: "s-fraction-share",
  title: "Share the pizza",
  emoji: "🍕",
  lab: "s-fraction-share",
  welcome: "Welcome to the pizza kitchen!",
  story: [
    ["🍕", "A fraction is part of a whole."],
    ["⬇️", "The bottom number says how many equal parts there are."],
    ["⬆️", "The top number says how many parts we have."],
    ["👩‍🍳", "Let's cut and share!"],
  ],
  quiz: [
    ["Which is equal to 1/2?", "4/8", "2/3", "1/4"],
    ["Which is equal to 3/4?", "6/8", "3/8", "4/3"],
    ["Which is bigger?", "1/2", "1/3", "1/8"],
    ["Which is bigger?", "3/8", "1/4", "1/8"],
    ["In 2/5, what does the 5 tell us?", "The number of equal parts", "How many we took", "The size of the plate"],
    ["Which is equal to 2/3?", "4/6", "2/6", "3/2"],
  ],
});

const sSums = school({
  id: "s-fraction-sums",
  title: "Add and compare fractions",
  emoji: "➗",
  lab: "s-fraction-sums",
  welcome: "More pizza puzzles!",
  story: [
    ["➕", "Fractions with the same bottom number are easy to add."],
    ["🔁", "Equivalent fractions let us make bottom numbers match."],
    ["1️⃣", "A whole can be written as 4/4 or 8/8."],
    ["🍕", "Let's solve pizza puzzles!"],
  ],
  quiz: [
    ["What is 2/7 + 3/7?", "5/7", "5/14", "6/7"],
    ["What is 1 − 2/5?", "3/5", "2/5", "1/5"],
    ["What is 1/2 + 1/8?", "5/8", "2/10", "2/8"],
    ["What is 4/12 in its simplest form?", "1/3", "1/4", "2/6"],
    ["What is 3/4 − 1/4?", "1/2", "1/4", "3/8"],
    ["How many eighths make one whole?", "8", "4", "1"],
  ],
});

const sCrates = school({
  id: "s-crates",
  title: "Pack the crates",
  emoji: "📦",
  lab: "s-crates",
  welcome: "Welcome to the packing shed!",
  story: [
    ["✖️", "Multiplication adds equal groups quickly."],
    ["➗", "Division shares into equal groups."],
    ["🔗", "Multiplication and division undo each other."],
    ["📦", "Sometimes there is a remainder. Let's pack!"],
  ],
  quiz: [
    ["What is 7 × 8?", "56", "54", "63"],
    ["What is 72 ÷ 9?", "8", "7", "9"],
    ["What is the remainder of 29 ÷ 4?", "1", "7", "3"],
    ["Which fact helps to find 42 ÷ 6?", "6 × 7 = 42", "6 + 7 = 13", "42 − 6 = 36"],
    ["5 boxes hold 12 pens each. How many pens?", "60", "17", "50"],
    ["38 children sit 5 to a table. How many tables are needed for all?", "8", "7", "3"],
  ],
});

const sFields = school({
  id: "s-fields",
  title: "Fence the field",
  emoji: "🚜",
  lab: "s-fields",
  welcome: "Welcome to the farm, builder!",
  story: [
    ["🟩", "Area is how much flat space is inside a shape."],
    ["📏", "We can count it in squares."],
    ["🪵", "Perimeter is the distance all the way around."],
    ["🚜", "Let's design fields for a farmer!"],
  ],
  quiz: [
    ["What is the area of a 5 by 3 rectangle?", "15 squares", "16 squares", "8 squares"],
    ["What is the perimeter of a 5 by 3 rectangle?", "16", "15", "8"],
    ["What is the perimeter of a square with sides of 6?", "24", "36", "12"],
    ["Area is measured in…", "square units", "plain length units", "degrees"],
    ["Which rectangle has an area of 18?", "3 by 6", "4 by 5", "9 by 9"],
    ["Can two shapes with equal area have different perimeters?", "Yes", "No", "Only circles"],
  ],
});

const sMoney = school({
  id: "s-money",
  title: "Market problems",
  emoji: "💰",
  lab: "s-money",
  welcome: "Welcome to the market!",
  story: [
    ["🧾", "Shopping uses adding, subtracting and multiplying."],
    ["💵", "Change is the money given back."],
    ["🪜", "Some problems take two steps."],
    ["💰", "Read carefully, then work it out!"],
  ],
  quiz: [
    ["You pay 100 for something costing 64. What is the change?", "36", "46", "34"],
    ["4 pencils cost 9 each. What is the total?", "36", "13", "32"],
    ["A book costs 45 and a pen 18. What is the total?", "63", "53", "27"],
    ["6 equal mangoes cost 48. What does one cost?", "8", "6", "42"],
    ["You have 80. You buy two items costing 25 each. What is left?", "30", "55", "50"],
  ],
});

const sGroups = school({
  id: "s-food-groups",
  title: "Food groups",
  emoji: "🥦",
  lab: "s-food-groups",
  welcome: "Welcome to the food market!",
  story: [
    ["🍎", "Fruit and vegetables give vitamins, minerals and fibre."],
    ["🍞", "Grain foods give the body energy."],
    ["🥚", "Protein foods help the body grow and repair."],
    ["🧀", "Dairy foods give calcium. Let's sort!"],
  ],
  quiz: [
    ["Which food is a grain food?", "Rice", "Egg", "Carrot"],
    ["Which group helps the body grow and repair?", "Protein foods", "Fizzy drinks", "Sweets"],
    ["Which mineral in milk helps build strong bones?", "Calcium", "Sand", "Chalk dust"],
    ["Which is a vegetable?", "Broccoli", "Cheese", "Bread"],
    ["What do fruit and vegetables give us?", "Vitamins and fibre", "Only salt", "Nothing"],
  ],
});

const sPlates = school({
  id: "s-plates",
  title: "Build a balanced plate",
  emoji: "🍽️",
  lab: "s-plates",
  welcome: "You are the chef today!",
  story: [
    ["🍽️", "A balanced meal has foods from different groups."],
    ["🥕", "Colourful fruit and vegetables are a big part of it."],
    ["💧", "Water is a great everyday drink."],
    ["🤝", "People eat differently, and that's okay. Let's cook up some plans!"],
  ],
  quiz: [
    ["Which is the best everyday drink?", "Water", "Fizzy drink", "Syrup"],
    ["Which meal has the most food groups?", "Rice, vegetables and egg", "Only bread", "Only cake"],
    ["What should fill a good part of your plate?", "Vegetables and fruit", "Sweets", "Salt"],
    ["Why eat different colours of vegetables?", "They give different nutrients", "To make the plate heavy", "There is no reason"],
    ["Who should you tell about a food allergy?", "A grown-up", "Nobody", "Only a pet"],
  ],
});

const sHygiene = school({
  id: "s-hygiene",
  title: "Beat the germs",
  emoji: "🧼",
  lab: "s-hygiene",
  welcome: "Welcome to the clean kitchen!",
  story: [
    ["🦠", "Germs are living things too small to see. Some can make us ill."],
    ["🖐️", "They can travel from hands to food."],
    ["🧼", "Washing with soap helps to remove them."],
    ["👩‍🍳", "Let's make the kitchen safe!"],
  ],
  quiz: [
    ["About how long should you scrub your hands?", "20 seconds", "1 second", "1 hour"],
    ["When should you wash your hands?", "Before touching food", "Only on Fridays", "Never"],
    ["What helps to remove germs from hands?", "Soap and water", "Wiping on clothes", "Blowing on them"],
    ["Who should help with sharp knives?", "A grown-up", "A baby", "Nobody"],
    ["Can you see most germs with your eyes?", "No", "Yes", "Only blue ones"],
  ],
});

const sSafe = school({
  id: "s-safe-food",
  title: "Store food safely",
  emoji: "🧊",
  lab: "s-safe-food",
  welcome: "Time to put the shopping away!",
  story: [
    ["🛍️", "Some foods spoil quickly if they get warm."],
    ["❄️", "Cold slows germs down, but doesn't kill them all."],
    ["🥩", "Raw meat must stay away from food that's ready to eat."],
    ["🔍", "Let's check every item!"],
  ],
  quiz: [
    ["Where should fresh milk be kept?", "In the fridge", "In the sun", "In a school bag"],
    ["What does a fridge do to germs?", "Slows them down", "Feeds them heat", "Makes them visible"],
    ["After cutting raw meat, the board should be…", "washed well with soap", "used for salad at once", "left in the sun"],
    ["Which food must be cooked before eating?", "Raw sausage", "A washed apple", "Bread"],
    ["Food smells bad and looks mouldy. What should you do?", "Tell a grown-up and don't eat it", "Taste it", "Hide it in your bag"],
  ],
});

const sFarm = school({
  id: "s-farm",
  title: "Farm to table",
  emoji: "🌾",
  lab: "s-farm",
  welcome: "Let's follow our food!",
  story: [
    ["🌾", "Food has a journey before it reaches us."],
    ["🚜", "Farmers grow crops and care for animals."],
    ["🏭", "Some food is changed, for example wheat into flour."],
    ["🚚", "Then it travels to shops and to our table."],
  ],
  quiz: [
    ["What is flour often made from?", "Wheat", "Milk", "Stones"],
    ["Why is milk heated before it is sold?", "To kill harmful germs", "To turn it into juice", "To make it blue"],
    ["What forms before an apple grows?", "A blossom", "A loaf", "A root vegetable"],
    ["Which animal helps pollinate flowers?", "Bee", "Cow", "Fish"],
    ["Who grows the crops we eat?", "Farmers", "Only shop workers", "Nobody"],
  ],
});

const sSources = school({
  id: "s-sources",
  title: "Where food begins",
  emoji: "🥚",
  lab: "s-sources",
  welcome: "Plant or animal?",
  story: [
    ["🌿", "Many foods come from plants: fruit, vegetables and grains."],
    ["🐔", "Some come from animals: eggs, milk and honey."],
    ["☀️", "Plants make their own food using sunlight."],
    ["🔗", "Animals depend on plants too. Let's sort!"],
  ],
  quiz: [
    ["Which food comes from an animal?", "Egg", "Rice", "Corn"],
    ["Which food comes from a plant?", "Bread", "Cheese", "Honey"],
    ["What do bees use to make honey?", "Nectar from flowers", "Milk", "Sand"],
    ["Which living things make their own food from sunlight?", "Green plants", "Cows", "People"],
    ["Which is the start of most food chains?", "Plants", "Foxes", "Plates"],
  ],
});

/** Science sits in content.ts, beside the water lab. */
export const SENIOR_SCHOOL = { sMatter, sChanges, sPlants, sForces };

export const SENIOR_MATHS: Subject = {
  id: "maths",
  name: "Maths",
  worldName: "Number City",
  color: "#e8892b",
  deep: "#b3630f",
  floaters: ["½"],
  chapters: [
    chapter("sma1", "Fractions", "½", sShare, sSums),
    chapter("sma2", "Multiply & divide", "×", sCrates),
    chapter("sma3", "Area & perimeter", "▦", sFields),
    chapter("sma4", "Money problems", "💰", sMoney),
  ],
};

export const SENIOR_HEALTH: Subject = {
  id: "health",
  name: "Health & Food",
  worldName: "Healthy Harbour",
  color: "#d9534f",
  deep: "#a52f2c",
  floaters: ["🍎"],
  chapters: [
    chapter("she1", "Balanced plate", "🍽️", sGroups, sPlates),
    chapter("she2", "Clean & safe food", "🧼", sHygiene, sSafe),
    chapter("she3", "Farm to table", "🌾", sFarm, sSources),
  ],
};
