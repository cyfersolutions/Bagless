// The school: which subjects have classrooms, who sits in them, and what a
// letter says when it comes alive.

import type { BuddyId, Lesson, Subject, SubjectId, Visual } from "./content";
import { BUDDY_MODELS, character } from "./models";

/**
 * Subjects taught in the school's classrooms. The doors of other subjects still
 * lead to their village path. Add a subject here once its classroom is ready.
 */
export const SCHOOL_SUBJECTS: ReadonlySet<SubjectId> = new Set<SubjectId>(["letters"]);

/** The class that learns in the school. Other classes keep the village. */
export const hasSchool = (level: string) => level === "kg";

/** Where the child is in the school. */
export type SchoolAt =
  | { room: "outside" }
  | { room: "hall" }
  | { room: "corridor"; subject: SubjectId }
  | { room: "class"; subject: SubjectId; chapter: number; /** A lesson to begin straight away. */ lesson?: number };

/** The living character standing beside each subject's door. */
export const DOOR_MASCOTS: Partial<Record<SubjectId, string>> = { letters: "A", numbers: "1", shapes: "●" };

/**
 * Other children in the class: the buddies not chosen, then people from the
 * character pack. The frog astronaut has no sitting animation, so it isn't one.
 */
export function classmates(chosen: BuddyId): string[] {
  const buddies = (Object.keys(BUDDY_MODELS) as BuddyId[]).filter((id) => id !== chosen && id !== "astronaut").map((id) => BUDDY_MODELS[id]);
  const others = ["Casual_Female", "Casual2_Male", "Casual2_Female", "Casual3_Male", "Casual3_Female", "Casual_Bald"].map(character);
  // Mixed, so the same sort of person doesn't fill one side of the room.
  return [others[0], buddies[0], others[1], others[2], buddies[1], others[3], others[4], ...buddies.slice(2), others[5]];
}

export const TEACHER = character("Suit_Female");

export const canSit = (buddy: BuddyId) => buddy !== "astronaut";

/** One thing a living letter says, and what it does while saying it. */
export type Act = {
  say: string;
  /** The shape the character takes, such as "A" or "a". */
  show: string;
  move: "jump" | "wave" | "spin" | "talk";
  /** A picture that appears beside it. */
  prop?: Visual;
};

const BADGE = /^[A-Z]$/;

/**
 * What a lesson's character says when it comes alive. Letters have their own
 * script, in their own voice. Other lessons read their story pages.
 */
export function actsFor(lesson: Lesson, subject: Subject["id"]): Act[] {
  const letter = lesson.badge;
  const picture = lesson.story.find((page) => page.word);
  if (subject === "letters" && BADGE.test(letter) && picture?.word) {
    const small = letter.toLowerCase();
    const word = picture.word;
    return [
      { say: `Hi! I am the letter ${letter}!`, show: letter, move: "jump" },
      { say: `With me, you can say ${word}. ${letter} is for ${word}!`, show: letter, move: "wave", prop: picture.visual },
      { say: `Now look! I am the small letter, ${letter}.`, show: small, move: "spin" },
      { say: `Big ${letter}, and small ${letter}. Say it with me: ${letter}!`, show: `${letter}${small}`, move: "jump", prop: picture.visual },
    ];
  }
  return lesson.story.map((page) => ({ say: page.text, show: letter, move: "talk" as const, prop: page.visual }));
}
