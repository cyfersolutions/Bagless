"use client";

import { AnimatePresence } from "framer-motion";
import { Lightbulb, RotateCcw } from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import type { AnyActivity } from "@/lib/activities/engine";
import { playSound, speak } from "@/lib/audio";
import type { Buddy } from "@/lib/content";
import { Loading } from "../ui/Loading";
import { GuessCard, LearnedCard } from "./Cards";

const ActivityScene = dynamic(() => import("../three/ActivityScene"), { ssr: false, loading: () => <Loading /> });

const TICK = 0.1;

type Phase = "predict" | "doing" | "result" | "free";

type Run = {
  /** The activity's own state. */
  data: unknown;
  mission: number;
  phase: Phase;
  guess: number | null;
  note: string;
};

function begin(activity: AnyActivity, mission: number, previous: unknown): Run {
  const next = activity.missions[mission];
  return { data: next.setup(previous), mission, phase: next.predict ? "predict" : "doing", guess: null, note: "" };
}

/** Moves on to the result as soon as the mission's goal is reached. */
const judge = (activity: AnyActivity, run: Run): Run => (run.phase === "doing" && activity.missions[run.mission].done(run.data) ? { ...run, phase: "result" } : run);

/** Plays any activity: guess, try, then see what was learned, one mission at a time. */
export function MissionLab({ activity, buddy, onDone }: { activity: AnyActivity; buddy: Buddy; onDone: () => void }) {
  const [run, setRun] = useState<Run>(() => begin(activity, 0, activity.start));
  const { data, phase, guess } = run;
  const mission = activity.missions[run.mission];
  const last = run.mission === activity.missions.length - 1;
  const trying = phase === "doing" || phase === "free";

  // Time only passes while the child is trying things.
  useEffect(() => {
    if (!trying || !activity.step) return;
    const timer = window.setInterval(() => setRun((now) => judge(activity, { ...now, data: activity.step!(now.data, TICK) })), TICK * 1000);
    return () => window.clearInterval(timer);
  }, [trying, activity]);

  useEffect(() => {
    if (phase === "predict") speak(`Make a guess. ${mission.predict!.question}`);
    else if (phase === "doing") speak(mission.task);
    else if (phase === "result") {
      playSound("correct");
      speak(mission.learned);
    }
  }, [phase, mission]);

  const command = (id: string) => {
    if (!trying) return;
    const outcome = activity.act(data, id);
    if (outcome.sound) playSound(outcome.sound);
    if (outcome.say) speak(outcome.say);
    setRun((now) => judge(activity, { ...now, data: activity.act(now.data, id).state, note: outcome.say ?? "" }));
  };

  const next = () => {
    if (last) {
      setRun((now) => ({ ...now, phase: "free", note: "" }));
      onDone();
    } else setRun((now) => begin(activity, now.mission + 1, now.data));
  };

  const facts = activity.readout?.(data) ?? [];

  return (
    <div className="stage bg-[#bfe9ff] text-[#2b2350]">
      <div className="absolute inset-0">
        <ActivityScene activity={activity} state={data} buddy={buddy} cheer={phase === "result"} onTap={command} />
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-0 z-30 flex flex-col items-center gap-2 p-2 sm:p-3">
        <header className="pointer-events-auto flex w-full max-w-3xl items-center gap-2 rounded-3xl bg-white/95 px-4 py-2 shadow-lg">
          <div className="min-w-0 flex-1">
            <small className="block font-semibold text-[#0b6f5e]">
              {phase === "free" ? "All missions done" : `Mission ${run.mission + 1} of ${activity.missions.length} · ${mission.title}`}
            </small>
            <p data-speak className="text-lg leading-tight font-semibold sm:text-2xl">
              {phase === "free" ? "Well done! Go on to the quiz, or play the last one again." : mission.task}
            </p>
          </div>
          {phase === "doing" && (
            <button
              type="button"
              aria-label="Give me a hint"
              onClick={() => {
                const hint = mission.hint(data);
                setRun((now) => ({ ...now, note: hint }));
                speak(hint);
              }}
              className="lab-round bg-[#ffc83d]"
            >
              <Lightbulb className="size-6" />
              <span>Hint</span>
            </button>
          )}
        </header>
        {facts.length > 0 && (
          <ul className="flex max-w-3xl flex-wrap justify-center gap-2" aria-label="What you can see">
            {facts.map((fact) => (
              <li key={fact} data-speak className="pointer-events-auto rounded-2xl border-3 border-[#e0b64a] bg-[#fff3c4] px-3 py-1 text-base font-semibold shadow sm:text-lg">
                {fact}
              </li>
            ))}
          </ul>
        )}
        <p aria-live="polite" className={run.note && trying ? "max-w-xl rounded-2xl bg-[#2b2350] px-4 py-2 text-center text-base font-semibold text-white shadow-md" : "sr-only"}>
          {trying ? run.note : ""}
        </p>
      </div>

      {trying && (
        <nav aria-label="What you can do" className="mission-bar">
          {phase === "free" ? (
            <button type="button" className="lab-choice flex items-center gap-2" onClick={() => setRun((now) => ({ ...begin(activity, now.mission, now.data), phase: "doing" }))}>
              <RotateCcw className="size-5" /> Play again
            </button>
          ) : (
            activity.buttons(data).map((b) => (
              <button key={b.id} type="button" aria-pressed={b.on} onClick={() => command(b.id)} className={`lab-choice ${b.on ? "lab-choice-on" : ""} ${b.main ? "lab-choice-main" : ""}`}>
                {b.label}
              </button>
            ))
          )}
        </nav>
      )}

      <AnimatePresence>
        {phase === "predict" && mission.predict && (
          <GuessCard
            key={`guess-${mission.id}`}
            predict={mission.predict}
            onGuess={(index) => {
              playSound("tap");
              setRun((now) => ({ ...now, guess: index, phase: "doing", note: "" }));
            }}
          />
        )}
        {phase === "result" && <LearnedCard key={`learned-${mission.id}`} predict={mission.predict} guess={guess} learned={mission.learned} last={last} onNext={next} />}
      </AnimatePresence>
    </div>
  );
}
