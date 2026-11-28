"use client";

import { motion } from "framer-motion";
import { ArrowRight, Check, Gift } from "lucide-react";
import { useEffect } from "react";
import { playSound, speak } from "@/lib/audio";
import { allLessons } from "@/lib/content";
import { homeworkDone, homeworkLeft, type Progress } from "@/lib/progress";
import { Celebrate } from "./Celebrate";
import { Panel } from "./Panel";
import { Picture } from "./Picture";

export type HomeworkItem = ReturnType<typeof allLessons>[number];

/** Today's homework: one lesson from each world. A chest opens when all are done. */
export function HomeworkPanel({ progress, onGo, onClose }: { progress: Progress; onGo: (item: HomeworkItem) => void; onClose: () => void }) {
  const lessons = allLessons();
  const items = (progress.homework?.ids ?? []).flatMap((id) => lessons.filter((l) => l.lesson.id === id));
  const left = homeworkLeft(progress);
  const allDone = items.length > 0 && left === 0;
  const message = allDone ? "You finished all your homework! Open your treasure!" : `You have ${left} homework ${left === 1 ? "lesson" : "lessons"} today.`;

  useEffect(() => {
    speak(message);
  }, [message]);

  return (
    <Panel title="My Homework" onClose={onClose}>
      <div className="flex items-center gap-3">
        <div className="h-5 flex-1 overflow-hidden rounded-full border-2 border-[#8a6a3a] bg-white/70">
          <motion.div className="h-full bg-[#3f9c4c]" initial={{ width: 0 }} animate={{ width: `${items.length ? ((items.length - left) / items.length) * 100 : 0}%` }} />
        </div>
        <motion.button
          type="button"
          aria-label={allDone ? "Open your treasure" : "Finish all homework to open the treasure"}
          disabled={!allDone}
          animate={allDone ? { rotate: [0, -12, 12, -8, 0], scale: [1, 1.15, 1] } : {}}
          transition={{ duration: 1, repeat: Infinity, repeatDelay: 0.6 }}
          onClick={() => {
            playSound("celebrate");
            speak("Wow! You are a super learner!");
          }}
          className={`grid size-16 shrink-0 place-items-center rounded-2xl border-4 ${allDone ? "border-[#e9b93a] bg-[#ffd45c]" : "border-[#c9b48a] bg-white/60 opacity-60"}`}
        >
          <Gift className="size-9" />
        </motion.button>
      </div>
      <p data-speak className="text-center text-xl font-medium">{message}</p>
      {allDone && <Celebrate name="confetti" />}
      <ul className="grid gap-3 sm:grid-cols-3">
        {items.map((item) => {
          const done = homeworkDone(progress, item.lesson.id);
          return (
            <li key={item.lesson.id} className={`flex items-center gap-3 rounded-3xl border-4 p-3 sm:flex-col sm:text-center ${done ? "border-[#3f9c4c] bg-[#e4f4dd]" : "border-[#d3b883] bg-white"}`}>
              <span className="grid size-24 shrink-0 place-items-center">
                <Picture visual={item.lesson.icon} size="5.5rem" />
              </span>
              <span className="min-w-0 flex-1">
                <small className="block font-semibold" style={{ color: item.subject.deep }}>
                  {item.subject.name}
                </small>
                <strong data-speak className="text-lg leading-tight">{item.lesson.title}</strong>
              </span>
              {done ? (
                <span className="grid size-14 place-items-center rounded-full bg-[#3f9c4c] text-white" aria-label="Done">
                  <Check className="size-9" strokeWidth={4} />
                </span>
              ) : (
                <button type="button" onClick={() => onGo(item)} className="flex items-center gap-1 rounded-full bg-[#3f9c4c] px-5 py-3 text-xl font-semibold text-white shadow-[0_4px_0_#276b32]">
                  Go <ArrowRight className="size-6" strokeWidth={3} />
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
