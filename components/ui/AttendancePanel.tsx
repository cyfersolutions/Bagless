"use client";

import { motion } from "framer-motion";
import { Check, Flame, Lock } from "lucide-react";
import { useEffect, useState } from "react";
import { playSound, speak } from "@/lib/audio";
import type { Buddy } from "@/lib/content";
import { streak, today, type Progress } from "@/lib/progress";
import { Celebrate } from "./Celebrate";
import { Panel } from "./Panel";

/** Rewards count every day attended, so missing a day never takes one away. */
const REWARDS = [
  { days: 1, emoji: "🌱", name: "Little Seed" },
  { days: 3, emoji: "🌼", name: "Bright Flower" },
  { days: 5, emoji: "🦋", name: "Butterfly" },
  { days: 10, emoji: "🛡️", name: "Brave Shield" },
  { days: 20, emoji: "👑", name: "Golden Crown" },
];

const DAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function AttendancePanel({ progress, buddy, onCheckIn, onClose }: { progress: Progress; buddy: Buddy; onCheckIn: () => void; onClose: () => void }) {
  const here = progress.days.includes(today());
  const total = progress.days.length;
  const row = streak(progress.days);
  const [stamped, setStamped] = useState(false);
  const next = REWARDS.find((r) => r.days > total);
  // The last seven days, ending today.
  const week = Array.from({ length: 7 }, (_, i) => today(i - 6));

  useEffect(() => {
    if (!stamped) speak(here ? "You are here today. Great job!" : "Tap I'm here to get your stamp!", buddy.id);
  }, [here, stamped, buddy.id]);

  const stamp = () => {
    onCheckIn();
    setStamped(true);
    playSound("stamp");
    const won = REWARDS.find((r) => r.days === total + 1);
    speak(won ? `Hooray! You won the ${won.name}!` : `Hooray! That is ${total + 1} days!`, buddy.id);
  };

  return (
    <Panel title="My Adventure Trail" onClose={onClose}>
      {stamped && <Celebrate name="confetti" />}
      <div className="flex flex-wrap items-center justify-center gap-3 text-xl font-semibold">
        <span data-speak className="rounded-full bg-white px-4 py-2">{total} {total === 1 ? "day" : "days"} attended</span>
        <span data-speak className="flex items-center gap-1 rounded-full bg-white px-4 py-2">
          <Flame className="size-6 fill-[#ff8a2a] text-[#d9600a]" /> {row} in a row
        </span>
      </div>

      <ol className="grid grid-cols-7 gap-1 sm:gap-2" aria-label="The last seven days">
        {week.map((date) => {
          const came = progress.days.includes(date);
          const isToday = date === today();
          const day = DAY[new Date(`${date}T12:00:00`).getDay()];
          return (
            <li key={date} data-say={`${isToday ? "Today" : day}, ${came ? "you came" : "no stamp"}`} className={`flex flex-col items-center gap-1 rounded-2xl border-3 py-2 ${isToday ? "border-[#e0912a] bg-white" : "border-[#d3b883] bg-white/60"}`}>
              <small className="font-semibold">{day}</small>
              {came ? (
                <motion.span initial={isToday && stamped ? { scale: 3, rotate: -40, opacity: 0 } : false} animate={{ scale: 1, rotate: -8, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 14 }} className="grid size-9 place-items-center rounded-full bg-[#c0392b] text-white sm:size-11">
                  <Check className="size-6" strokeWidth={4} />
                </motion.span>
              ) : (
                <span className="size-9 rounded-full border-2 border-dashed border-[#c9b48a] sm:size-11" />
              )}
            </li>
          );
        })}
      </ol>

      <button type="button" disabled={here} onClick={stamp} className={`mx-auto rounded-full px-10 py-4 text-3xl font-bold text-white ${here ? "bg-[#9db59a]" : "invite bg-[#c0392b] shadow-[0_6px_0_#7c2218]"}`}>
        {here ? "Stamped today!" : "I’m here!"}
      </button>

      <p data-speak className="text-center text-lg font-medium">
        {next ? `${next.days - total} more ${next.days - total === 1 ? "day" : "days"} to win the ${next.name}!` : "You have won every treasure!"}
      </p>
      <ul className="flex flex-wrap justify-center gap-2">
        {REWARDS.map((r) => {
          const won = total >= r.days;
          return (
            <li key={r.name} data-say={won ? `You won the ${r.name}!` : `${r.name}. Come ${r.days} days to win it.`} className={`flex w-24 flex-col items-center rounded-2xl border-3 p-2 text-center ${won ? "border-[#e9b93a] bg-[#fff3c4]" : "border-[#d3b883] bg-white/60"}`}>
              <span className="text-4xl" aria-hidden>
                {won ? r.emoji : <Lock className="size-9 text-[#a8905f]" />}
              </span>
              <small className="leading-tight font-semibold">{r.name}</small>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
