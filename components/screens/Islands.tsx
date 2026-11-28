"use client";

import { ArrowLeft, Star } from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect } from "react";
import { speak } from "@/lib/audio";
import type { Buddy, Level, Subject } from "@/lib/content";
import { ChunkyButton } from "../ui/ChunkyButton";
import { Loading } from "../ui/Loading";

const IslandsScene = dynamic(() => import("../three/IslandsScene"), { ssr: false, loading: () => <Loading /> });

type Props = {
  name: string;
  level: Level;
  buddy: Buddy;
  stars: number;
  homeworkLeft: number;
  checkedIn: boolean;
  onPick: (subject: Subject) => void;
  onHomework: () => void;
  onAttendance: () => void;
  onBack: () => void;
};

export function Islands({ name, buddy, stars, onBack, ...scene }: Props) {
  useEffect(() => {
    speak(`Which world shall we visit, ${name}?`, buddy.id);
  }, [name, buddy.id]);
  return (
    <main className="fixed inset-0">
      <IslandsScene buddy={buddy} {...scene} />
      <header className="pointer-events-none absolute inset-x-0 top-0 z-40 flex items-start justify-between gap-3 p-3 pr-20 sm:p-5 sm:pr-24">
        <ChunkyButton round light label="Change buddy" className="pointer-events-auto" onClick={onBack}>
          <ArrowLeft className="size-8" strokeWidth={3} />
        </ChunkyButton>
        <h1 className="hidden rounded-full bg-white px-6 py-3 text-center text-2xl font-semibold shadow-md md:block">Which world, {name}?</h1>
        <div className="pill bg-white text-[#2b2350]! [text-shadow:none]!" aria-label={`${stars} stars collected`}>
          <Star className="size-8 fill-[#ffc83d] text-[#d99a0b]" /> {stars}
        </div>
      </header>
    </main>
  );
}
