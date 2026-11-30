"use client";

// A subject's corridor, seen from one end: each classroom door is one chapter,
// with one on the left, the next on the right, and so on into the distance.

import { useFrame } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import { MathUtils, Vector3 } from "three";
import { playSound, speak } from "@/lib/audio";
import type { Buddy, Subject } from "@/lib/content";
import { chapterStatus, type Progress } from "@/lib/progress";
import type { SignColours } from "@/lib/worlds";
import { WoodBoard } from "../boards";
import { Label } from "../Label";
import type { Point } from "../layout";
import { wasDrag } from "../Scenery";
import { Walker, type Trip } from "../Walker";
import { colour } from "./colours";
import { Bunting, FairyLights, Lantern, PlayMat, Poster, Rainbow, SunWindow } from "./decor";
import { CoatCorner, Lockers, Plant, RoomLights, SchoolDoor, Slab } from "./shared";

/** From the middle of the corridor to each wall. */
export const HALF = 4.9;
const FIRST = -1.6;
/** How much further along each door is than the one before. */
const STEP = 3.3;
const NEAR = 9;

/** Doors take turns: left, right, left… */
export const sideOf = (i: number) => (i % 2 ? 1 : -1);
export const doorZ = (i: number) => FIRST - i * STEP;
/**
 * Where a door's sign hangs. Each farther sign hangs a little higher. These
 * numbers, the door spacing and the camera were worked out together, so that no
 * sign covers a door or another sign. Check them again if any of these change.
 */
const SIGN_WIDTH = 1.4;
const SIGN_OUT = 4.2;
const signY = (i: number) => 4.4 + i * 0.3;

const SIGN: SignColours = { frame: "#ff9f3d", planks: ["#fffdf3", "#fffdf3"], ink: "#16213e", shadow: "#fffdf3", side: "#d9761a" };

type Props = {
  buddy: Buddy;
  subject: Subject;
  progress: Progress;
  /** On upright screens only one door fits, so the view turns to this one. */
  focus: number;
  onFocus: (door: number) => void;
  tall: boolean;
  onEnter: (chapter: number) => void;
};

export function Corridor({ buddy, subject, progress, focus, onFocus, tall, onEnter }: Props) {
  const count = subject.chapters.length;
  const end = doorZ(count - 1) - 3.4;
  const [trip, setTrip] = useState<Trip | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  // The buddy looks down the corridor, then turns to the door and its sign.
  const [facing, setFacing] = useState(Math.PI);
  const target = useRef<number | null>(null);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const next = subject.chapters.findIndex((c) => chapterStatus(c, progress).state !== "completed");

  const choose = (i: number) => {
    if (open !== null) return;
    target.current = i;
    onFocus(i);
    setFacing((sideOf(i) * Math.PI) / 2);
    speak(`Class ${subject.chapters[i].title}. Let's go in!`);
    setTrip((t) => ({ id: (t?.id ?? 0) + 1, to: [sideOf(i) * (HALF - 1.35), doorZ(i)] }));
  };

  const arrive = () => {
    const i = target.current;
    if (i === null) return;
    target.current = null;
    playSound("door");
    setOpen(i);
    timer.current = window.setTimeout(() => onEnter(i), 1100);
  };

  /** Down the middle first, then across to the door, never through a wall. */
  const plan = (from: Point, to: Point): Point[] => [[0, from[1]], [0, to[1] + 0.9], to];

  const length = NEAR - end;
  const middle = (NEAR + end) / 2;

  return (
    <>
      <color attach="background" args={["#d0ebff"]} />
      <RoomLights />
      <CorridorCamera tall={tall} focus={focus} />
      <PlayMat width={HALF * 2} depth={length} z={middle} />

      {/* Two side walls, painted in two colours */}
      {[-1, 1].map((side) => (
        <group key={side}>
          <Slab at={[side * (HALF + 0.15), 3.4, middle]} size={[0.3, 6.8, length]} colour={side < 0 ? "#ffe3e3" : "#d3f9d8"} />
          <Slab at={[side * (HALF - 0.02), 0.55, middle]} size={[0.06, 1.1, length]} colour={side < 0 ? "#ff8787" : "#69db7c"} />
          <Slab at={[side * (HALF - 0.04), 1.16, middle]} size={[0.08, 0.12, length]} colour="#ffffff" />
          <FairyLights from={[side * (HALF - 0.12), 6.6, 4]} to={[side * (HALF - 0.12), 6.6, end + 0.3]} sag={0} count={26} start={side + 2} />
        </group>
      ))}

      {/* The far end: a rainbow over a sunny window */}
      <Slab at={[0, 3.4, end - 0.15]} size={[HALF * 2 + 0.6, 6.8, 0.3]} colour="#d0ebff" />
      <Rainbow at={[0, 2.5, end + 0.03]} radius={3.5} />
      <SunWindow at={[0, 1.9, end + 0.06]} width={2.9} height={2.4} />
      <Plant at={[-2.6, 0, end + 0.8]} tint={6} />
      <CoatCorner at={[2.8, 0, end + 0.8]} />

      {subject.chapters.map((chapter, i) => {
        const side = sideOf(i);
        const z = doorZ(i);
        const { rating, finished } = chapterStatus(chapter, progress);
        return (
          <group key={chapter.id}>
            {/* Built facing forwards, then turned to look into the corridor */}
            <group position={[side * HALF, 0, z]} rotation-y={(-side * Math.PI) / 2}>
              <SchoolDoor at={[0, 0, 0.15]} colour={colour(i * 2)} open={open === i} onTap={() => choose(i)} />
            </group>
            {/* The sign sticks out from the wall and faces the child, so it is easy to read. */}
            <group
              onClick={(e) => {
                e.stopPropagation();
                if (!wasDrag(e)) choose(i);
              }}
            >
              <WoodBoard text={chapter.glyph} position={[side * SIGN_OUT, signY(i), z]} width={SIGN_WIDTH} colours={SIGN} />
            </group>
            {/* The bracket holding the sign */}
            <Slab at={[side * (HALF - 0.1), signY(i), z - 0.1]} size={[0.25, 0.1, 0.1]} colour="#d9761a" />
            <Label position={[side * (HALF - 0.75), 0.25, z + 0.35]} zIndexRange={[10 - i, 0]}>
              <button type="button" className={`door-note ${i === next ? "door-note-next" : ""}`} aria-label={`Class ${chapter.title}. Go in. ${finished} of ${chapter.lessons.length} lessons done.`} onClick={() => choose(i)}>
                Go in {"★".repeat(rating)}
                {"☆".repeat(3 - rating)}
              </button>
            </Label>
          </group>
        );
      })}

      {/* Lockers fill the wall between one door and the next on the same side. */}
      {Array.from({ length: count }, (_, i) => {
        const side = sideOf(i);
        const z = doorZ(i) - STEP;
        if (z < end + 1.5) return null;
        return (
          <group key={i} position={[side * (HALF - 0.42), 0, z]} rotation-y={(-side * Math.PI) / 2}>
            <Lockers x={0} z={0} count={3} colours={[colour(i), colour(i + 3), colour(i + 5)]} />
          </group>
        );
      })}

      {/* Flags and lamps hang at the far end, where they frame the view instead of blocking it. */}
      <Bunting from={[-HALF, 6.2, end + 2.4]} to={[HALF, 6.2, end + 2.4]} sag={0.45} count={18} />
      <Bunting from={[-HALF, 6.7, end + 1.2]} to={[HALF, 6.7, end + 1.2]} sag={0.4} count={18} start={3} />
      {[-3.1, 3.1].map((x, i) => (
        <Lantern key={x} at={[x, 4.5, end + 1.2]} tint={colour(i * 3 + 2)} size={0.34} drop={1.4} />
      ))}
      <Poster at={[-HALF + 0.03, 3.3, doorZ(1)]} text="ABC" turn={Math.PI / 2} />
      <Poster at={[HALF - 0.03, 3.3, doorZ(2)]} text="123" turn={-Math.PI / 2} />

      <Walker buddy={buddy} start={[0, -1.7]} facing={Math.PI} rest={facing} trip={trip} plan={plan} onArrive={arrive} onTap={() => {}} />
    </>
  );
}

/** Looks down the corridor. Narrow screens turn to face one door at a time. */
function CorridorCamera({ tall, focus }: { tall: boolean; focus: number }) {
  const eye = useRef<{ at: Vector3; look: Vector3 } | null>(null);
  const goal = useRef({ at: new Vector3(), look: new Vector3() });
  useFrame(({ camera, size }, delta) => {
    const dt = Math.min(delta, 0.05);
    const aspect = size.width / size.height;
    if (tall) {
      const side = sideOf(focus);
      goal.current.at.set(-side * 2.6, 4.2 + focus * 0.15, doorZ(focus) + 9.8);
      goal.current.look.set(side * (HALF - 0.9), 2.9 + focus * 0.15, doorZ(focus));
    } else {
      // A squarer screen steps back, so both walls stay in view.
      const back = MathUtils.clamp(5.3 / (0.306 * aspect) - 10, 0, 9);
      goal.current.at.set(0, 6 + back * 0.18, 8 + back);
      goal.current.look.set(0, 2.4, -4);
    }
    const now = (eye.current ??= { at: goal.current.at.clone(), look: goal.current.look.clone() });
    const k = 1 - Math.exp(-4 * dt);
    now.at.lerp(goal.current.at, k);
    now.look.lerp(goal.current.look, k);
    camera.position.copy(now.at);
    camera.lookAt(now.look);
  });
  return null;
}
