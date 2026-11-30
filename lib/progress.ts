"use client";

import { useCallback, useEffect, useState } from "react";
import { BUDDIES, LEVELS, allLessons, levelById, type BuddyId, type Chapter, type LevelId } from "./content";

export const PART_COUNT = 3;

/** `done` is how many parts have been passed (0–3). Part i is open when i <= done. */
export type LessonProgress = { done: number; stars: number; /** Day the quiz was last passed. */ last?: string };

export type Homework = { date: string; level: LevelId; ids: string[] };

export type Progress = {
  name: string;
  /** The child's class. Each class has its own lessons, stars and homework. */
  level: LevelId | null;
  buddy: BuddyId | null;
  muted: boolean;
  lessons: Record<string, LessonProgress>;
  /** Days the child checked in, as YYYY-MM-DD. */
  days: string[];
  homework: Homework | null;
};

const KEY = "little-worlds:v1";
const EMPTY: Progress = { name: "", level: null, buddy: null, muted: false, lessons: {}, days: [], homework: null };

/** A signed-in child: their class and name come from their account. */
export type Learner = { id: string; name: string; level: LevelId };

/** Each account keeps its own stars and homework, even on a shared computer. */
const keyFor = (learner?: Learner) => (learner ? `${KEY}:${learner.id}` : KEY);

function load(learner?: Learner): Progress {
  const mine = learner ? { name: learner.name, level: learner.level } : null;
  try {
    const raw = window.localStorage.getItem(keyFor(learner));
    if (!raw) return { ...EMPTY, ...mine };
    const saved: Progress = { ...EMPTY, ...JSON.parse(raw), ...mine };
    // A buddy or class saved by another version may be gone; the child picks again and keeps their stars.
    return {
      ...saved,
      buddy: BUDDIES.some((b) => b.id === saved.buddy) ? saved.buddy : null,
      level: LEVELS.some((l) => l.id === saved.level) ? saved.level : null,
    };
  } catch {
    return { ...EMPTY, ...mine };
  }
}

/** Browser-only: the game is loaded with `ssr: false`. */
export function useProgress(learner?: Learner) {
  const [progress, setProgress] = useState<Progress>(() => load(learner));
  const key = keyFor(learner);

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(progress));
    } catch {
      // Storage can be full or blocked; the game still works for this visit.
    }
  }, [key, progress]);

  const update = useCallback((patch: Partial<Progress>) => setProgress((p) => ({ ...p, ...patch })), []);

  const passPart = useCallback((lessonId: string, partIndex: number, stars?: number) => {
    setProgress((p) => {
      const old = p.lessons[lessonId] ?? { done: 0, stars: 0 };
      return {
        ...p,
        lessons: {
          ...p.lessons,
          [lessonId]: {
            done: Math.max(old.done, partIndex + 1),
            stars: Math.max(old.stars, stars ?? 0),
            last: partIndex === PART_COUNT - 1 ? today() : old.last,
          },
        },
      };
    });
  }, []);

  const checkIn = useCallback(() => {
    setProgress((p) => (p.days.includes(today()) ? p : { ...p, days: [...p.days, today()] }));
  }, []);

  /** Gives out a new set of homework on the first visit of each day, or after a change of class. */
  const refreshHomework = useCallback(() => {
    setProgress((p) => (!p.level || (p.homework?.date === today() && p.homework.level === p.level) ? p : { ...p, homework: makeHomework(p, p.level) }));
  }, []);

  return { progress, update, passPart, checkIn, refreshHomework };
}

export type ChapterState = "unlocked" | "in_progress" | "completed";

export function chapterStatus(chapter: Chapter, progress: Progress) {
  const records = chapter.lessons.map((l) => progress.lessons[l.id] ?? { done: 0, stars: 0 });
  const finished = records.filter((r) => r.done >= PART_COUNT).length;
  const state: ChapterState =
    finished === records.length ? "completed" : records.some((r) => r.done > 0) ? "in_progress" : "unlocked";
  // Three-star rating for the sign: share of all stars available in the chapter.
  const earned = records.reduce((sum, r) => sum + r.stars, 0);
  const rating = earned === 0 ? 0 : Math.max(1, Math.floor(earned / records.length));
  return { state, rating, finished };
}

/** Stars won in the child's current class. */
export const totalStars = (progress: Progress) =>
  allLessons(progress.level ?? undefined).reduce((sum, { lesson }) => sum + (progress.lessons[lesson.id]?.stars ?? 0), 0);

/** The date on this device, not UTC, so a new day starts at the child's midnight. */
export function today(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** One lesson per world: the next unfinished one, or a review if the world is done. */
function makeHomework(progress: Progress, level: LevelId): Homework {
  const lessons = allLessons(level);
  const ids = levelById(level).subjects.map((subject) => {
    const mine = lessons.filter((l) => l.subject.id === subject.id);
    const next = mine.find((l) => (progress.lessons[l.lesson.id]?.done ?? 0) < PART_COUNT);
    return (next ?? mine[new Date().getDate() % mine.length]).lesson.id;
  });
  return { date: today(), level, ids };
}

export const homeworkDone = (progress: Progress, id: string) => progress.lessons[id]?.last === today();

export const homeworkLeft = (progress: Progress) => (progress.homework?.ids ?? []).filter((id) => !homeworkDone(progress, id)).length;

/** Days in a row up to today. Yesterday still counts until today is over. */
export function streak(days: string[]) {
  const set = new Set(days);
  let offset = set.has(today()) ? 0 : -1;
  let count = 0;
  while (set.has(today(offset))) {
    count += 1;
    offset -= 1;
  }
  return count;
}
