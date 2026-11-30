"use client";

import { ArrowRight } from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { playSound, speak, startAmbience } from "@/lib/audio";
import { LEVELS, buddyById, type BuddyId, type Level, type LevelId } from "@/lib/content";
import { WORLDS } from "@/lib/worlds";
import { ChunkyButton } from "../ui/ChunkyButton";
import { Loading } from "../ui/Loading";

const BuddyPickerScene = dynamic(() => import("../three/BuddyPickerScene"), { ssr: false, loading: () => <Loading /> });

export function NameScreen({ onDone }: { onDone: (name: string) => void }) {
  const [name, setName] = useState("");
  return (
    <main className="welcome">
      <h1 className="text-5xl font-bold sm:text-7xl">Little Worlds</h1>
      <p className="text-2xl font-medium">What is your name?</p>
      <form
        className="flex flex-col items-center gap-6"
        onSubmit={(e) => {
          e.preventDefault();
          startAmbience();
          onDone(name.trim() || "friend");
        }}
      >
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={16}
          autoComplete="off"
          aria-label="Your name"
          placeholder="Type your name"
          className="w-[min(22rem,85vw)] rounded-full border-4 border-white bg-white/95 px-6 py-4 text-center text-3xl font-semibold shadow-lg outline-none focus:border-[#ffc83d]"
        />
        <button type="submit" className="chunky" style={{ ["--c" as string]: "#4cc36b", ["--d" as string]: "#2a8c45" }}>
          Let’s go <ArrowRight className="size-8" strokeWidth={3} />
        </button>
      </form>
    </main>
  );
}

export function ChooseLevel({ name, selected, onChoose }: { name: string; selected: LevelId | null; onChoose: (id: LevelId) => void }) {
  useEffect(() => {
    speak(`Which class are you in, ${name}?`);
  }, [name]);
  return (
    <main className="welcome">
      <h1 className="text-center font-bold" style={{ fontSize: "clamp(2.25rem, 5vw, 5.5rem)", lineHeight: 1.1 }}>
        Which class are you in, {name}?
      </h1>
      <ul className="mt-8 flex flex-wrap items-stretch justify-center gap-8 sm:mt-12 sm:gap-10">
        {LEVELS.map((level) => (
          <li key={level.id}>
            <button
              type="button"
              aria-pressed={level.id === selected}
              data-say={`${level.name}. ${level.about}.`}
              onClick={() => {
                startAmbience();
                playSound("tap");
                speak(`${level.name}. ${level.about}.`);
                onChoose(level.id);
              }}
              className={`level-card ${level.id === selected ? "level-card-on" : ""}`}
              style={{ background: level.color, ["--d" as string]: level.deep }}
            >
              <span className="text-7xl" aria-hidden>
                {level.icon}
              </span>
              <strong>{level.name}</strong>
              <small>{level.about}</small>
            </button>
          </li>
        ))}
      </ul>
    </main>
  );
}

type BuddyProps = { name: string; level: Level; selected: BuddyId | null; onChoose: (id: BuddyId) => void; onChangeLevel?: () => void; onSignOut?: () => void };

export function ChooseBuddy({ name, level, selected, onChoose, onChangeLevel, onSignOut }: BuddyProps) {
  const [picked, setPicked] = useState<BuddyId>(selected ?? "wizard");
  const [wave, setWave] = useState(0);
  const buddy = buddyById(picked);

  const pick = (id: BuddyId) => {
    startAmbience();
    playSound("tap");
    speak(buddyById(id).hello, id);
    setPicked(id);
    setWave((n) => n + 1);
  };

  return (
    <main className="fixed inset-0">
      <BuddyPickerScene look={level.look} picked={picked} wave={wave} onPick={pick} />
      <div className="absolute top-3 left-3 z-50 flex gap-2 sm:top-5 sm:left-5">
        {onChangeLevel && (
          <button type="button" className="rounded-full bg-white px-4 py-2 text-lg font-semibold shadow-lg" onClick={onChangeLevel}>
            ← {level.name} · Change class
          </button>
        )}
        {onSignOut && (
          <button type="button" className="rounded-full bg-white px-4 py-2 text-lg font-semibold shadow-lg" onClick={onSignOut}>
            ← {level.name} · Sign out
          </button>
        )}
      </div>
      <header className="pointer-events-none absolute inset-x-0 top-0 z-40 flex flex-col items-center gap-2 p-3 pt-24 text-center sm:pt-4">
        <h1 className="pointer-events-auto rounded-full bg-white px-6 py-2 text-3xl font-bold shadow-lg sm:text-4xl">Pick your buddy, {name}!</h1>
        <p data-speak className="pointer-events-auto rounded-3xl bg-white/95 px-5 py-2 text-lg font-medium shadow-md sm:text-2xl">“{buddy.hello}”</p>
        <p className="rounded-full bg-black/45 px-4 py-1 text-base font-medium text-white">{WORLDS[picked].name}</p>
      </header>
      <div className="absolute inset-x-0 bottom-4 z-40 flex justify-center">
        <ChunkyButton color="#3f9c4c" deep="#276b32" onClick={() => onChoose(picked)}>
          Go with {buddy.name} <ArrowRight className="size-8" strokeWidth={3} />
        </ChunkyButton>
      </div>
    </main>
  );
}
