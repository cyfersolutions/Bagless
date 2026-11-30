"use client";

// The school hall: one door for each subject, with a living character beside it.

import { useEffect, useRef, useState } from "react";
import { playSound, speak } from "@/lib/audio";
import type { Buddy, Subject } from "@/lib/content";
import { SCHOOL } from "@/lib/models";
import { DOOR_MASCOTS } from "@/lib/schoolhouse";
import { Fit } from "../Fit";
import type { Point } from "../layout";
import { Mascot } from "../Mascot";
import { Safe } from "../Model";
import { Hitbox, wasDrag } from "../Scenery";
import { Walker, type Trip } from "../Walker";
import { Bunting, FairyLights, Lantern } from "./decor";
import { CoatCorner, Lockers, Plant, Room, RoomCamera, RoomLights, SchoolDoor } from "./shared";

const BACK = -4;
const APART = 5;
const straight = (_: Point, to: Point) => [to];
const LOCKER_COLOURS = ["#ff7a59", "#3ba9ff", "#ffc83d", "#4cc36b"];

export function Hall({ buddy, subjects, onEnter }: { buddy: Buddy; subjects: Subject[]; onEnter: (subject: Subject) => void }) {
  const [trip, setTrip] = useState<Trip | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const [speaking, setSpeaking] = useState<number | null>(null);
  const target = useRef<number | null>(null);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const doorX = (i: number) => (i - (subjects.length - 1) / 2) * APART - 0.7;

  const choose = (i: number) => {
    if (open !== null) return;
    target.current = i;
    speak(`${subjects[i].name}. Let's go in!`);
    setTrip((t) => ({ id: (t?.id ?? 0) + 1, to: [doorX(i), BACK + 1.2] }));
  };

  /** The buddy has reached a door: it swings open, then they go through. */
  const arrive = () => {
    const i = target.current;
    if (i === null) return;
    target.current = null;
    playSound("door");
    setOpen(i);
    timer.current = window.setTimeout(() => onEnter(subjects[i]), 1100);
  };

  const greet = (i: number) => {
    playSound("magic");
    setSpeaking(i);
    const mascot = DOOR_MASCOTS[subjects[i].id] ?? "";
    speak(subjects[i].id === "letters" ? `Hi! I am the letter ${mascot}. Come and learn your letters with me!` : `Hello! Come into the ${subjects[i].name} class with me!`, "narrator", {
      onEnd: () => setSpeaking(null),
      onCancel: () => setSpeaking(null),
    });
  };

  return (
    <>
      <RoomLights />
      <RoomCamera width={16.5} lookY={2} lookZ={-2.5} rise={0.3} nearest={15} />
      <Room width={22} back={BACK} wall="#ffe7b3" lower="#f3a65a" />

      {subjects.map((subject, i) => (
        <group key={subject.id}>
          <SchoolDoor at={[doorX(i), 0, BACK + 0.15]} colour={subject.color} label={subject.name} open={open === i} onTap={() => choose(i)} />
          <group
            position={[doorX(i) + 1.85, 0, BACK + 1.15]}
            onClick={(e) => {
              e.stopPropagation();
              if (!wasDrag(e)) greet(i);
            }}
          >
            <Safe>
              <Mascot text={DOOR_MASCOTS[subject.id] ?? subject.name[0]} colour={subject.color} height={2.15} move={speaking === i ? "talk" : "wave"} talking={speaking === i} />
            </Safe>
            <Hitbox size={2} y={1.1} />
          </group>
        </group>
      ))}

      <Lockers x={-8.9} z={BACK + 0.45} count={3} colours={LOCKER_COLOURS} />
      <CoatCorner at={[8.4, 0, BACK + 0.8]} />
      <Plant at={[-7.2, 0, 1.4]} tint={0} />
      <Plant at={[7.4, 0, 1.4]} tint={4} />
      <Fit model={{ ...SCHOOL.bench, colors: { wood: "#4dabf7" } }} position={[-9, 0, 0.4]} turn={Math.PI / 2} />
      <Fit model={{ ...SCHOOL.bin, colors: { metal: "#69db7c", metalDark: "#2f9e44" } }} position={[9.3, 0, 0.2]} />

      <Bunting from={[-10, 5.9, BACK + 0.35]} to={[0, 5.9, BACK + 0.35]} />
      <Bunting from={[0, 5.9, BACK + 0.35]} to={[10, 5.9, BACK + 0.35]} start={3} />
      <FairyLights from={[-10, 5.15, BACK + 0.3]} to={[10, 5.15, BACK + 0.3]} sag={0.2} count={34} />
      {[-2.9, 2.2].map((x, i) => (
        <Lantern key={x} at={[x, 4.45, BACK + 0.7]} tint={i ? "#ffd43b" : "#f783ac"} size={0.3} />
      ))}

      <Walker buddy={buddy} start={[0, 1.5]} facing={Math.PI} rest={Math.PI} trip={trip} plan={straight} onArrive={arrive} onTap={() => {}} />
    </>
  );
}
