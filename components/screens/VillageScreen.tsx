"use client";

import { DoorOpen, Home } from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { speak } from "@/lib/audio";
import type { Buddy, Lesson, Look, Subject } from "@/lib/content";
import { chapterStatus, type Progress } from "@/lib/progress";
import type { Place } from "../three/VillageScene";
import { ChunkyButton } from "../ui/ChunkyButton";
import { Loading } from "../ui/Loading";

const VillageScene = dynamic(() => import("../three/VillageScene"), { ssr: false, loading: () => <Loading /> });

type Props = {
  subject: Subject;
  buddy: Buddy;
  look: Look;
  progress: Progress;
  place: Place;
  onPlace: (place: Place) => void;
  onOpenLesson: (chapter: number, lesson: number, content: Lesson) => void;
  onHome: () => void;
};

export function VillageScreen({ subject, buddy, look, progress, place, onPlace, onOpenLesson, onHome }: Props) {
  const [leaving, setLeaving] = useState(0);
  const house = place.inside === null ? null : subject.chapters[place.inside];
  const finished = subject.chapters.filter((c) => chapterStatus(c, progress).state === "completed").length;

  useEffect(() => {
    speak(house ? `This is the ${house.title} house. Tap a picture to learn!` : `Welcome to ${subject.worldName}!`);
  }, [house, subject.worldName]);

  return (
    <main className="fixed inset-0">
      <VillageScene subject={subject} buddy={buddy} look={look} progress={progress} place={place} leaving={leaving} onPlace={onPlace} onOpenLesson={onOpenLesson} />
      {/* A short fade each time the buddy goes through a door */}
      <div key={String(place.inside)} className="door-fade" aria-hidden />

      <header className="pointer-events-none absolute inset-x-0 top-0 z-40 flex items-start justify-between gap-3 p-3 pr-20 sm:p-5 sm:pr-24">
        {house ? (
          <ChunkyButton color="#8a5a32" deep="#573719" className="pointer-events-auto" onClick={() => setLeaving((n) => n + 1)}>
            <DoorOpen className="size-8" /> Go outside
          </ChunkyButton>
        ) : (
          <ChunkyButton round light label="Back to the village green" className="pointer-events-auto" onClick={onHome}>
            <Home className="size-8" strokeWidth={2.75} />
          </ChunkyButton>
        )}
        <div data-speak className="pill pointer-events-auto max-sm:hidden" style={{ background: subject.color, boxShadow: `0 6px 0 ${subject.deep}` }}>
          {house ? `${house.title} house` : subject.worldName}
          {!house && (
            <span className="rounded-full bg-white/25 px-3 text-lg">
              {finished}/{subject.chapters.length}
            </span>
          )}
        </div>
      </header>

      <p className="hint">{house ? "Tap a picture to learn · Use the door to leave" : "Swipe down to go up the path · Tap a house to go in"}</p>
    </main>
  );
}
