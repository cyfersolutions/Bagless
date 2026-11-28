"use client";

import { motion } from "framer-motion";
import { Volume2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { playSound, speak } from "@/lib/audio";
import { describe, type Question } from "@/lib/content";
import { isBright } from "@/lib/look";
import { Celebrate } from "../ui/Celebrate";
import { Picture } from "../ui/Picture";

type Props = { questions: Question[]; tint: string; onDone: (mistakes: number) => void };

/** One question at a time with picture answers. Used by the quiz and counting games. */
export function ChoiceRounds({ questions, tint, onDone }: Props) {
  const [index, setIndex] = useState(0);
  const [wrong, setWrong] = useState<number[]>([]);
  const [right, setRight] = useState(false);
  const mistakes = useRef(0);
  const timer = useRef(0);
  const q = questions[index];

  useEffect(() => {
    speak(q.prompt);
  }, [q.prompt, index]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const choose = (i: number) => {
    if (right || wrong.includes(i)) return;
    if (i !== q.answer) {
      mistakes.current += 1;
      playSound("wrong");
      setWrong((w) => [...w, i]);
      return;
    }
    playSound("correct");
    setRight(true);
    timer.current = window.setTimeout(() => {
      if (index === questions.length - 1) onDone(mistakes.current);
      else {
        setIndex(index + 1);
        setWrong([]);
        setRight(false);
      }
    }, 1200);
  };

  return (
    <div className="stage flex flex-col items-center justify-center gap-6 overflow-y-auto p-4" style={{ background: tint }}>
      {right && <Celebrate name="star-burst" />}
      <button type="button" onClick={() => speak(q.prompt)} className="flex items-center gap-3 rounded-full bg-white px-6 py-3 text-center text-2xl font-semibold text-[#2b2350] shadow-md sm:text-4xl">
        <Volume2 className="size-8 shrink-0 text-[#3ba9ff]" aria-hidden />
        {q.prompt}
      </button>
      <div className="flex w-full max-w-4xl justify-center gap-3 sm:gap-6">
        {q.options.map((option, i) => (
          <motion.button
            key={`${index}-${i}`}
            type="button"
            data-correct={i === q.answer}
            data-say={describe(option)}
            onClick={() => choose(i)}
            initial={{ opacity: 0, y: 30 }}
            animate={wrong.includes(i) ? { opacity: 0.4, y: 0, x: [0, -14, 14, -10, 10, 0] } : { opacity: 1, x: 0, y: 0, scale: right && i === q.answer ? 1.1 : 1 }}
            transition={{ duration: 0.4 }}
            className={`answer ${right && i === q.answer ? "answer-right" : ""}`}
          >
            <Picture visual={option} size={isBright() ? "min(29vw, 42vh, 32rem)" : "min(24vw, 28vh, 12rem)"} />
          </motion.button>
        ))}
      </div>
      <div className="flex gap-2" aria-label={`Question ${index + 1} of ${questions.length}`}>
        {questions.map((_, i) => (
          <span key={i} className={`size-4 rounded-full ${i < index || (i === index && right) ? "bg-[#4cc36b]" : i === index ? "bg-[#ffc83d]" : "bg-white"}`} />
        ))}
      </div>
    </div>
  );
}
