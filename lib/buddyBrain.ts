// The buddy's replies. They are written in advance and chosen on this device:
// what a child types is never sent anywhere, stored, or repeated back.

import { allLessons, describe, type Buddy, type LevelId } from "./content";
import { homeworkDone, homeworkLeft, streak, today, totalStars, type Progress } from "./progress";

export type Reply = { text: string; action?: "homework" | "attendance" };

export const SUGGESTIONS: Record<LevelId, string[]> = {
  kg: ["Hello!", "My homework", "Tell me a joke", "What is B for?", "Count to 5", "My stars"],
  junior: ["Hello!", "My homework", "Tell me a joke", "Why does ice melt?", "Count to 10", "My stars"],
  senior: ["Hello!", "My homework", "Tell me a joke", "Why does water boil?", "What is evaporation?", "My stars"],
};

/** [words that ask about it, the answer] */
const SCIENCE_FACTS: [string[], string][] = [
  [["evaporate", "evaporates", "evaporation", "dry", "dries"], "Evaporation is liquid water leaving a surface as a gas. It happens even far below 100°C, like when a puddle dries."],
  [["condense", "condenses", "condensation"], "Condensation is water vapour cooling and turning back into liquid drops, like under a cold lid."],
  [["boil", "boils", "boiling"], "Near sea level, water boils at 100°C. Bubbles of water vapour form all through the water."],
  [["melt", "melts", "melting"], "Ice melts at 0°C. It stays at 0°C until all of it has turned into water."],
  [["freeze", "freezes", "freezing"], "Water freezes into solid ice at 0°C. You can melt it again."],
  [["matter", "solid", "liquid", "gas"], "Solids keep their shape. Liquids flow and take the shape of their cup. Gases spread out to fill any space."],
];

const JOKES = [
  "Why did the cow cross the road? To get to the udder side!",
  "What do you call a sleeping bull? A bull dozer!",
  "Why do ducks have tail feathers? To cover their butt quacks!",
  "What letter loves a cup of tea? T!",
];

const NUMBERS = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];

const SHAPES: Record<string, string> = {
  circle: "A circle is round. It has no corners!",
  triangle: "A triangle has three sides and three corners.",
  square: "A square has four sides that are all the same.",
  star: "A star has five points. Twinkle, twinkle!",
  heart: "A heart has two round bumps and one point.",
};

const has = (text: string, ...words: string[]) => words.some((w) => new RegExp(`\\b${w}\\b`).test(text));

export function reply(message: string, buddy: Buddy, progress: Progress, pick = Math.random()): Reply {
  const text = message.toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();

  // Anything worrying gets a pointer to a real grown-up, never a chatty answer.
  if (has(text, "hurt", "hurts", "scared", "afraid", "help me", "hit", "pain", "sick", "crying")) {
    return { text: "I'm sorry you feel that way. Please go and tell a grown-up you trust, right now. They can help you." };
  }
  if (has(text, "homework", "task", "tasks")) {
    const left = homeworkLeft(progress);
    return {
      text: left ? `You have ${left} homework ${left === 1 ? "lesson" : "lessons"} today. Let's look!` : "All your homework is done. Amazing!",
      action: "homework",
    };
  }
  if (has(text, "attendance", "class", "stamp", "calendar")) {
    const here = progress.days.includes(today());
    return {
      text: here ? `You are checked in! You have come ${progress.days.length} days.` : "Tap I'm here to get today's stamp!",
      action: "attendance",
    };
  }
  if (has(text, "star", "stars") && has(text, "my", "how many")) {
    const stars = totalStars(progress);
    return { text: stars ? `You have ${stars} stars. Well done!` : "No stars yet. Finish a quiz to win some!" };
  }
  const letter = (/\b(?:what is|whats|what s) ([a-z]) for\b/.exec(text) ?? /\bletter ([a-z])\b/.exec(text) ?? /^([a-z]) is for\b/.exec(text))?.[1];
  if (letter) {
    const found = allLessons().find((l) => l.lesson.id === `letter-${letter}`);
    if (found) return { text: `${letter.toUpperCase()} is for ${describe(found.lesson.icon)}!` };
  }
  const fact = SCIENCE_FACTS.find(([words]) => has(text, ...words));
  if (fact) return { text: fact[1] };
  if (has(text, "count")) {
    const upTo = Math.min(10, Math.max(1, Number(/\d+/.exec(text)?.[0] ?? 5)));
    return { text: `${NUMBERS.slice(0, upTo).join(", ")}! Great counting!` };
  }
  const shape = Object.keys(SHAPES).find((s) => has(text, s, `${s}s`));
  if (shape) return { text: SHAPES[shape] };
  if (has(text, "joke", "funny", "laugh")) return { text: JOKES[Math.floor(pick * JOKES.length) % JOKES.length] };
  if (has(text, "your name", "who are you")) return { text: `I'm ${buddy.name}, your village buddy!` };
  if (has(text, "how are you")) return { text: "I feel great, because you are here! How about we learn something?" };
  if (has(text, "sad", "bored", "tired", "angry")) return { text: "It's okay to feel like that. We can take a little break, or hear a joke. You can also tell a grown-up." };
  if (has(text, "thank", "thanks")) return { text: "You're welcome, friend!" };
  if (has(text, "bye", "goodbye")) return { text: "Bye bye! Come back soon!" };
  if (has(text, "hello", "hi", "hey", "salam", "assalam")) return { text: buddy.hello };
  if (has(text, "play", "learn", "lesson")) {
    const next = (progress.homework?.ids ?? []).find((id) => !homeworkDone(progress, id));
    const lesson = allLessons().find((l) => l.lesson.id === next);
    return { text: lesson ? `Let's try ${lesson.lesson.title} in ${lesson.subject.worldName}!` : "Walk up the path and go into a house to learn!" };
  }
  const days = streak(progress.days);
  return {
    text: days > 1 ? `You've come ${days} days in a row! Ask me about letters, counting, shapes or a joke.` : "I'm still learning! Ask me about letters, counting, shapes or a joke.",
  };
}
