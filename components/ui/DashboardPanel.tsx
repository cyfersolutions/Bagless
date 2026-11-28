"use client";

import { Check, Flame, Star } from "lucide-react";
import { useEffect } from "react";
import { speak } from "@/lib/audio";
import { allLessons, type Level } from "@/lib/content";
import { PART_COUNT, homeworkLeft, streak, type Progress } from "@/lib/progress";
import { Panel } from "./Panel";

/** The three parts of every lesson, in order. */
const PARTS = ["Story", "Play", "Quiz"];
const MAX_STARS = 3;

/** How the child is doing in their class: stars, lessons finished, days attended, and each subject in turn. */
export function DashboardPanel({ progress, level, onClose }: { progress: Progress; level: Level; onClose: () => void }) {
  const lessons = allLessons(level.id);
  const record = (id: string) => progress.lessons[id] ?? { done: 0, stars: 0 };
  const finished = lessons.filter((l) => record(l.lesson.id).done >= PART_COUNT).length;
  const stars = lessons.reduce((sum, l) => sum + record(l.lesson.id).stars, 0);
  const row = streak(progress.days);
  const left = homeworkLeft(progress);
  const message = `You have ${stars} ${stars === 1 ? "star" : "stars"} and you finished ${finished} of ${lessons.length} lessons.`;

  useEffect(() => {
    speak(message);
  }, [message]);

  const facts = [
    { label: "Stars", value: `${stars} / ${lessons.length * MAX_STARS}`, icon: <Star className="size-6 fill-[#ffc83d] text-[#e0912a]" /> },
    { label: "Lessons done", value: `${finished} / ${lessons.length}`, icon: <Check className="size-6 text-[#3f9c4c]" strokeWidth={4} /> },
    { label: "Days in a row", value: String(row), icon: <Flame className="size-6 fill-[#ff8a2a] text-[#d9600a]" /> },
    { label: "Days attended", value: String(progress.days.length), icon: <span aria-hidden>📅</span> },
  ];

  return (
    <Panel title="My Dashboard" onClose={onClose}>
      <p data-speak className="text-center text-xl font-medium">
        {progress.name}, here is how you are doing in {level.name}.
      </p>

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {facts.map((fact) => (
          <li key={fact.label} data-say={`${fact.label}: ${fact.value}`} className="flex flex-col items-center gap-1 rounded-3xl border-4 border-[#d3b883] bg-white p-3 text-center">
            <span className="flex items-center gap-2 text-3xl font-bold">
              {fact.icon} {fact.value}
            </span>
            <small className="text-base font-semibold opacity-70">{fact.label}</small>
          </li>
        ))}
      </ul>

      <p data-speak className="rounded-full bg-white px-4 py-2 text-center text-lg font-semibold">
        {left === 0 ? "Today's homework is done. Well done!" : `${left} homework ${left === 1 ? "lesson" : "lessons"} left today.`}
      </p>

      {level.subjects.map((subject) => {
        const mine = lessons.filter((l) => l.subject.id === subject.id);
        const done = mine.filter((l) => record(l.lesson.id).done >= PART_COUNT).length;
        return (
          <section key={subject.id} aria-label={subject.name} className="flex flex-col gap-2 rounded-3xl border-4 bg-white/60 p-3" style={{ borderColor: subject.color }}>
            <div className="flex items-center justify-between gap-3">
              <h3 data-speak className="text-2xl font-bold" style={{ color: subject.deep }}>
                {subject.name}
              </h3>
              <span className="text-lg font-semibold">
                {done} / {mine.length} lessons
              </span>
            </div>
            <div className="h-4 overflow-hidden rounded-full border-2 border-[#8a6a3a] bg-white/70" role="progressbar" aria-valuemin={0} aria-valuemax={mine.length} aria-valuenow={done} aria-label={`${subject.name} lessons finished`}>
              <div className="h-full" style={{ width: `${mine.length ? (done / mine.length) * 100 : 0}%`, background: subject.color }} />
            </div>
            <ul className="flex flex-col gap-2">
              {subject.chapters.flatMap((chapter) =>
                chapter.lessons.map((lesson) => {
                  const r = record(lesson.id);
                  return (
                    <li key={lesson.id} className="flex items-center gap-3 rounded-2xl bg-white px-3 py-2">
                      <span className="min-w-0 flex-1">
                        <small className="block font-semibold opacity-70">{chapter.title}</small>
                        <strong className="leading-tight">{lesson.title}</strong>
                      </span>
                      <span className="flex gap-1" aria-label={`${r.done} of ${PART_COUNT} parts done`}>
                        {PARTS.map((part, i) => (
                          <span key={part} title={part} className={`grid size-7 place-items-center rounded-full text-xs font-bold ${i < r.done ? "bg-[#3f9c4c] text-white" : "bg-[#e6dcc4] text-[#8a6a3a]"}`}>
                            {i < r.done ? <Check className="size-4" strokeWidth={4} /> : part[0]}
                          </span>
                        ))}
                      </span>
                      <span className="flex w-16 justify-end" aria-label={`${r.stars} of ${MAX_STARS} stars`}>
                        {Array.from({ length: MAX_STARS }, (_, i) => (
                          <Star key={i} className={`size-5 ${i < r.stars ? "fill-[#ffc83d] text-[#e0912a]" : "fill-black/10 text-transparent"}`} />
                        ))}
                      </span>
                    </li>
                  );
                }),
              )}
            </ul>
          </section>
        );
      })}
    </Panel>
  );
}
