"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Lightbulb, Search, X } from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { playSound, speak } from "@/lib/audio";
import type { Buddy } from "@/lib/content";
import { CHANGE_NAMES, START, act, isEmpty, step, type Action, type Mission, type Water } from "@/lib/labs/water";
import type { Station } from "../three/LabScene";
import { Loading } from "../ui/Loading";
import { GuessCard, LearnedCard } from "./Cards";
import { Magnifier } from "./Magnifier";
import { STATIONS, stationInfo } from "./stations";

const LabScene = dynamic(() => import("../three/LabScene"), { ssr: false, loading: () => <Loading /> });

const TICK = 0.1;

/** Each mission goes: guess, try, then see what was learned. "free" is play after the last one. */
type Phase = "predict" | "doing" | "result" | "free";

type Lab = { sim: Water; mission: number; phase: Phase; guess: number | null; /** The latest thing that happened. */ note: string };

const opening = (mission: Mission): Phase => (mission.predict ? "predict" : "doing");

/** Moves on to the result as soon as the mission's goal is reached. */
const judge = (missions: Mission[], lab: Lab): Lab => (lab.phase === "doing" && missions[lab.mission].done(lab.sim) ? { ...lab, phase: "result" } : lab);

export function WaterLab({ missions, buddy, onDone }: { missions: Mission[]; buddy: Buddy; onDone: () => void }) {
  const [lab, setLab] = useState<Lab>(() => ({ sim: START, mission: 0, phase: opening(missions[0]), guess: null, note: "" }));
  const [station, setStation] = useState<Station | null>(null);
  const [magnify, setMagnify] = useState(false);
  const { sim, phase, guess } = lab;
  const mission = missions[lab.mission];
  const last = lab.mission === missions.length - 1;
  const running = phase === "doing" || phase === "free";

  // Time only passes while the child is experimenting, so nothing boils away while they read.
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setLab((now) => judge(missions, { ...now, sim: step(now.sim, TICK) })), TICK * 1000);
    return () => window.clearInterval(timer);
  }, [running, missions]);

  useEffect(() => {
    if (phase === "predict") speak(`Make a guess. ${mission.predict!.question}`);
    else if (phase === "doing") speak(mission.task);
    else if (phase === "result") {
      playSound("correct");
      speak(mission.learned);
    }
  }, [phase, mission]);

  const run = (action: Action) => {
    const outcome = act(sim, action);
    if (!outcome.ok) playSound("wrong");
    else if (action.type === "fill" || action.type === "wet" || action.type === "empty") playSound("splash");
    else playSound("tap");
    speak(outcome.say);
    setLab((now) => judge(missions, { ...now, sim: act(now.sim, action).state, note: outcome.say }));
  };

  const choose = (id: Station) => {
    setStation(id);
    setLab((now) => ({ ...now, note: "" }));
    const info = stationInfo(id, sim);
    speak(`${info.name}. ${info.fact}`);
  };

  const guessNow = (index: number) => {
    playSound("tap");
    setLab((now) => ({ ...now, guess: index, phase: "doing", note: "" }));
  };

  const next = () => {
    setStation(null);
    if (last) {
      setLab((now) => ({ ...now, phase: "free", note: "" }));
      onDone();
      return;
    }
    setLab((now) => {
      const index = now.mission + 1;
      const setup = missions[index].setup;
      return { sim: setup ? setup(now.sim) : now.sim, mission: index, phase: opening(missions[index]), guess: null, note: "" };
    });
  };

  const info = station ? stationInfo(station, sim) : null;
  // The action card moves aside so it never covers what is being used.
  const cardLeft = station === "cloth" || station === "sun";

  return (
    <div className="stage bg-[#bfe9ff] text-[#2b2350]">
      <div className="absolute inset-0">
        <LabScene buddy={buddy} sim={sim} selected={station} cheer={phase === "result"} onTap={choose} />
      </div>

      {/* The mission */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-30 flex justify-center p-2 sm:p-3">
        <div className="pointer-events-auto flex w-full max-w-3xl items-center gap-2 rounded-3xl bg-white/95 px-4 py-2 shadow-lg">
          <div className="min-w-0 flex-1">
            <small className="block font-semibold text-[#0b6f5e]">
              {phase === "free" ? "Free play" : `Mission ${lab.mission + 1} of ${missions.length} · ${mission.title}`}
            </small>
            <p data-speak className="text-lg leading-tight font-semibold sm:text-2xl">
              {phase === "free" ? "Your missions are done! Keep experimenting, or go on to the quiz." : mission.task}
            </p>
          </div>
          {phase === "doing" && (
            <button
              type="button"
              aria-label="Give me a hint"
              onClick={() => {
                const hint = mission.hint(sim);
                setLab((now) => ({ ...now, note: hint }));
                speak(hint);
              }}
              className="lab-round bg-[#ffc83d]"
            >
              <Lightbulb className="size-6" />
              <span>Hint</span>
            </button>
          )}
        </div>
      </header>

      {/* Instruments */}
      <aside className="absolute top-[8.75rem] left-2 z-30 flex flex-col items-start gap-2 sm:top-[6.5rem] sm:left-3">
        <Thermometer temp={isEmpty(sim) ? null : sim.temp} />
        <button type="button" aria-label={magnify ? "Close the magnifier" : "Open the magnifier"} aria-pressed={magnify} onClick={() => setMagnify((m) => !m)} className={`lab-round ${magnify ? "bg-[#3ba9ff] text-white" : "bg-white"}`}>
          <Search className="size-6" />
          <span>Magnify</span>
        </button>
        {magnify && (
          <div className="w-[min(15rem,55vw)] rounded-3xl bg-white/95 p-2 shadow-lg">
            <Magnifier sim={sim} />
          </div>
        )}
      </aside>

      {/* What is happening, and what the child just did */}
      <div className="pointer-events-none absolute inset-x-0 top-[8.5rem] z-20 flex flex-col items-center gap-2 px-24 sm:top-[6.25rem]" aria-live="polite">
        {sim.change && <p className="rounded-full bg-[#2b2350] px-4 py-1 text-center text-base font-semibold text-white shadow-md">{CHANGE_NAMES[sim.change]}</p>}
        {lab.note && running && <p className="max-w-xl rounded-2xl bg-[#fff3c4] px-4 py-2 text-center text-base font-semibold shadow-md">{lab.note}</p>}
      </div>

      {/* On tall screens the camera shows one thing at a time, so these buttons move between them. */}
      {!info && (
        <nav aria-label="Things in the lab" className="lab-bar">
          {STATIONS.map((id) => (
            <button key={id} type="button" onClick={() => choose(id)}>
              {stationInfo(id, sim).name}
            </button>
          ))}
        </nav>
      )}

      {info && running && (
        <motion.section key={station} initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} aria-label={info.name} className={`parchment absolute inset-x-2 bottom-2 z-30 flex flex-col gap-2 p-3 sm:bottom-3 sm:w-96 ${cardLeft ? "sm:right-auto sm:left-3" : "sm:right-3 sm:left-auto"}`}>
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 data-speak className="text-2xl leading-tight font-bold">{info.name}</h2>
              <p data-speak className="text-base leading-snug font-medium">{info.fact}</p>
            </div>
            <button type="button" aria-label="Close" onClick={() => setStation(null)} className="grid size-10 shrink-0 place-items-center rounded-full bg-white shadow">
              <X className="size-5" strokeWidth={3} />
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {info.choices.map((choice) => (
              <button key={choice.label} type="button" aria-pressed={choice.on} onClick={() => run(choice.action)} className={`lab-choice ${choice.on ? "lab-choice-on" : ""}`}>
                {choice.label}
              </button>
            ))}
          </div>
        </motion.section>
      )}

      <AnimatePresence>
        {phase === "predict" && mission.predict && <GuessCard key={`guess-${mission.id}`} predict={mission.predict} onGuess={guessNow} />}
        {phase === "result" && <LearnedCard key={`learned-${mission.id}`} predict={mission.predict} guess={guess} learned={mission.learned} last={last} onNext={next} />}
      </AnimatePresence>
    </div>
  );
}

const LOWEST = -20;
const HIGHEST = 110;
const height = (temp: number) => `${((temp - LOWEST) / (HIGHEST - LOWEST)) * 100}%`;

/** The temperature of what is in the pot. */
function Thermometer({ temp }: { temp: number | null }) {
  const reading = temp === null ? "nothing to measure" : `${Math.round(temp)} degrees Celsius`;
  return (
    <div data-say={`Thermometer: ${reading}`} className="flex flex-col items-center gap-1 rounded-3xl bg-white/95 px-3 py-2 shadow-lg" aria-label={`Thermometer: ${reading}`} role="img">
      <strong className="min-w-16 text-center text-xl tabular-nums">{temp === null ? "–" : `${Math.round(temp)}°C`}</strong>
      <div className="relative h-32 w-16">
        <div className="absolute inset-y-0 left-2 w-4 overflow-hidden rounded-full border-2 border-[#2b2350] bg-white">
          <div className="absolute inset-x-0 bottom-0 transition-[height] duration-100" style={{ height: temp === null ? "0%" : height(temp), background: temp !== null && temp <= 0 ? "#3ba9ff" : "#ff4d4d" }} />
        </div>
        {[100, 0].map((mark) => (
          <span key={mark} className="absolute left-7 translate-y-1/2 text-xs font-bold whitespace-nowrap" style={{ bottom: height(mark) }}>
            – {mark}°
          </span>
        ))}
      </div>
    </div>
  );
}
