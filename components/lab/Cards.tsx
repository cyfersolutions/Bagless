"use client";

import { motion } from "framer-motion";
import { ArrowRight, Volume2 } from "lucide-react";
import type { ReactNode } from "react";
import { speak } from "@/lib/audio";
import { Celebrate } from "../ui/Celebrate";
import { ChunkyButton } from "../ui/ChunkyButton";

type Predict = { question: string; options: string[]; answer: number };

function Card({ children }: { children: ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-40 grid place-items-center bg-[#14243a]/30 p-3">
      <motion.section initial={{ y: 40, scale: 0.92 }} animate={{ y: 0, scale: 1 }} className="parchment flex max-h-full w-full max-w-lg flex-col items-center gap-3 overflow-y-auto p-4 text-center sm:p-5">
        {children}
      </motion.section>
    </motion.div>
  );
}

/** Asks for a guess before the child tries something. */
export function GuessCard({ predict, onGuess }: { predict: Predict; onGuess: (index: number) => void }) {
  return (
    <Card>
      <small className="text-lg font-semibold text-[#0b6f5e]">Guess first. What do you think?</small>
      <h2 data-speak className="text-2xl font-bold sm:text-3xl">{predict.question}</h2>
      <button type="button" onClick={() => speak(predict.question)} aria-label="Hear the question" className="flex items-center gap-2 rounded-full bg-white px-4 py-1 font-semibold shadow">
        <Volume2 className="size-5" /> Hear it
      </button>
      <div className="flex w-full flex-col gap-2">
        {predict.options.map((option, i) => (
          <button key={option} type="button" data-say={option} onClick={() => onGuess(i)} className="lab-answer">
            {option}
          </button>
        ))}
      </div>
    </Card>
  );
}

/** Says what was learned, and how the guess turned out. */
export function LearnedCard({ predict, guess, learned, last, onNext }: { predict?: Predict; guess: number | null; learned: string; last: boolean; onNext: () => void }) {
  return (
    <Card>
      <Celebrate name="star-burst" />
      <h2 data-speak className="text-3xl font-bold">You did it!</h2>
      {predict && guess !== null && (
        <p data-speak className={`w-full rounded-2xl px-4 py-2 text-lg font-semibold ${guess === predict.answer ? "bg-[#d9f5df]" : "bg-[#fff3c4]"}`}>
          {guess === predict.answer ? `Your guess was right: ${predict.options[guess]}.` : `You guessed "${predict.options[guess]}". The answer is: ${predict.options[predict.answer]}. Trying things is how we find out!`}
        </p>
      )}
      <p data-speak className="text-lg leading-snug font-medium sm:text-xl">{learned}</p>
      <ChunkyButton color="#4cc36b" deep="#2a8c45" onClick={onNext}>
        {last ? "Finish" : "Next mission"} <ArrowRight className="size-7" strokeWidth={3} />
      </ChunkyButton>
    </Card>
  );
}
