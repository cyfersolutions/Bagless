"use client";

import { motion } from "framer-motion";
import { ArrowRight, BookOpen, Gamepad2, Lock, Puzzle, RotateCcw, Star, Trophy, X } from "lucide-react";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { playSound, speak } from "@/lib/audio";
import type { Buddy, Lesson, Subject } from "@/lib/content";
import { PART_COUNT, type LessonProgress } from "@/lib/progress";
import { ChoiceRounds } from "../lesson/ChoiceRounds";
import { GamePart } from "../lesson/GamePart";
import { Story } from "../lesson/Story";
import { Celebrate } from "../ui/Celebrate";
import { ChunkyButton } from "../ui/ChunkyButton";

const BuddyStage = dynamic(() => import("../three/BuddyStage"), { ssr: false });

const PARTS = [
  { name: "Story", color: "#ffc83d", deep: "#d99a0b", Icon: BookOpen },
  { name: "Play", color: "#4cc36b", deep: "#2a8c45", Icon: Gamepad2 },
  { name: "Quiz", color: "#ff5a6e", deep: "#c9324a", Icon: Trophy },
];

type Props = {
  subject: Subject;
  lesson: Lesson;
  buddy: Buddy;
  record: LessonProgress | undefined;
  /** Which part to open at, when the child chose one. */
  startPart?: number;
  /** What the child goes back to. */
  place?: "house" | "classroom";
  onPass: (partIndex: number, stars?: number) => void;
  onClose: () => void;
};

export function LessonScreen({ subject, lesson, buddy, record, startPart, place = "house", onPass, onClose }: Props) {
  const done = record?.done ?? 0;
  // Resume where the child left off; a finished lesson replays from the start.
  const [part, setPart] = useState(() => startPart ?? (done >= PART_COUNT ? 0 : done));
  const [result, setResult] = useState<number | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [justPassed, setJustPassed] = useState(false);
  const passed = done > part;
  const parts = lesson.experiment ? PARTS.map((p, i) => (i === 1 ? { ...p, name: "Missions", Icon: Puzzle } : p)) : PARTS;
  // Games and missions need the whole height until they are finished.
  const roomy = part === 1 && result === null && !passed;

  const go = (index: number) => {
    setPart(index);
    setResult(null);
    setJustPassed(false);
    setAttempt((a) => a + 1);
  };

  const finishPart = useCallback(() => {
    onPass(part);
    setJustPassed(true);
    playSound("celebrate");
    speak("Great job!");
  }, [onPass, part]);

  const finishQuiz = (mistakes: number) => {
    const stars = mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
    onPass(2, stars);
    setResult(stars);
    playSound("celebrate");
  };

  useEffect(() => {
    if (result !== null) speak(`Super job! You won ${result} ${result === 1 ? "star" : "stars"}!`);
  }, [result]);

  return (
    <motion.main
      initial={{ y: "100%" }}
      animate={{ y: 0 }}
      transition={{ type: "spring", stiffness: 120, damping: 18 }}
      className="fixed inset-0 flex flex-col gap-3 p-3 sm:p-5"
      style={{ background: `linear-gradient(160deg, ${subject.color}, ${subject.deep})` }}
    >
      <header className="flex flex-wrap items-center gap-3">
        <ChunkyButton round light label={`Back to the ${place}`} onClick={onClose}>
          <X className="size-8" strokeWidth={3} />
        </ChunkyButton>
        <div className="flex min-w-0 flex-1 items-center gap-3 rounded-full bg-white py-2 pr-5 pl-2">
          <span className="lesson-badge grid size-12 shrink-0 place-items-center rounded-full text-2xl font-bold text-white" style={{ background: subject.color }}>
            {lesson.badge}
          </span>
          <h1 className="lesson-title truncate text-xl font-semibold sm:text-3xl">{lesson.title}</h1>
        </div>
        <nav aria-label="Lesson parts" className="flex w-full items-center justify-center md:w-auto">
          {parts.map(({ name, color, Icon }, i) => {
            const locked = i > done;
            const complete = done > i;
            const active = i === part && result === null;
            return (
              <div key={name} className="flex items-center">
                {i > 0 && <span className="w-6 border-t-[6px] border-dotted border-white/80" />}
                <button
                  type="button"
                  disabled={locked}
                  aria-current={active ? "step" : undefined}
                  aria-label={`${name}${locked ? ", locked" : complete ? ", done" : ""}`}
                  onClick={() => go(i)}
                  className={`step ${active ? "step-active" : ""}`}
                  style={{ background: locked ? "#cfc8e0" : complete ? "#ffc83d" : color }}
                >
                  {locked ? <Lock className="size-7" /> : complete ? <Star className="size-8 fill-white" /> : <Icon className="size-8" />}
                  <span>{name}</span>
                </button>
              </div>
            );
          })}
        </nav>
      </header>

      <section className="relative min-h-0 flex-1">
        {result !== null ? (
          <Result stars={result} title={lesson.title} onReplay={() => go(0)} />
        ) : part === 0 ? (
          <Story key={attempt} lesson={lesson} buddy={buddy} onDone={finishPart} />
        ) : part === 1 ? (
          <GamePart key={attempt} lesson={lesson} buddy={buddy} onDone={finishPart} />
        ) : (
          <Quiz key={attempt} lesson={lesson} onDone={finishQuiz} />
        )}
        {justPassed && result === null && <Celebrate name="confetti" />}
      </section>

      {!roomy && (
      <footer className="flex h-24 shrink-0 items-center justify-between gap-4">
        <div className="h-24 w-24 overflow-hidden rounded-full border-4 border-white bg-white/90">
          <BuddyStage buddy={buddy} portrait clip={justPassed || result !== null ? "happy" : "idle"} />
        </div>
        {result !== null ? (
          <ChunkyButton color="#4cc36b" deep="#2a8c45" onClick={onClose}>
            Back to the {place} <ArrowRight className="size-8" strokeWidth={3} />
          </ChunkyButton>
        ) : (
          part < 2 && (
            // The next part opens only once this one has been passed.
            <ChunkyButton color={parts[part + 1].color} deep={parts[part + 1].deep} disabled={!passed} className={justPassed ? "invite" : ""} onClick={() => go(part + 1)}>
              {passed ? null : <Lock className="size-6" />}
              Next: {parts[part + 1].name} <ArrowRight className="size-8" strokeWidth={3} />
            </ChunkyButton>
          )
        )}
      </footer>
      )}
    </motion.main>
  );
}

function Quiz({ lesson, onDone }: { lesson: Lesson; onDone: (mistakes: number) => void }) {
  const [questions] = useState(lesson.makeQuiz);
  return <ChoiceRounds questions={questions} tint="#fff0f2" onDone={onDone} />;
}

function Result({ stars, title, onReplay }: { stars: number; title: string; onReplay: () => void }) {
  return (
    <div className="stage flex flex-col items-center justify-center gap-5 bg-[#ffc83d] p-5 text-center">
      <Celebrate name="confetti" />
      <div className="flex items-end gap-2" aria-label={`${stars} of 3 stars`}>
        {[0, 1, 2].map((i) => (
          <motion.span key={i} initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: 0.2 + i * 0.25, type: "spring" }}>
            <Star className={`${i === 1 ? "size-32" : "size-24"} ${i < stars ? "fill-white text-white" : "fill-black/15 text-transparent"}`} />
          </motion.span>
        ))}
      </div>
      <h2 className="text-5xl font-bold sm:text-6xl">Super job!</h2>
      <p data-speak className="text-2xl font-medium">You finished “{title}”</p>
      <ChunkyButton light onClick={onReplay}>
        <RotateCcw className="size-7" /> Play again
      </ChunkyButton>
    </div>
  );
}
