"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef, useState } from "react";
import { MathUtils, type Group, type Mesh, type PointLight } from "three";
import { playSound, speak } from "@/lib/audio";
import type { Buddy, Chapter, Lesson } from "@/lib/content";
import { isBright } from "@/lib/look";
import { town } from "@/lib/models";
import type { Model, World } from "@/lib/worlds";
import { PART_COUNT, type LessonProgress, type Progress } from "@/lib/progress";
import { PictureSprite, PlainFloor, WoodBoard } from "./boards";
import { Landmark } from "./Countryside";
import { Fit } from "./Fit";
import { Label } from "./Label";
import type { Point } from "./layout";
import { Kit, Scattered, type Placement } from "./Model";
import { Creature, Hitbox, wasDrag } from "./Scenery";
import { Walker, type Trip } from "./Walker";

/** One wall piece is a kit square scaled up by this much. */
const S = 3;
/** Distance from a piece's anchor to the middle of its panel. */
const INSET = 0.45 * S;
const BACK = -5;
const SIDE = 7.5;
const DOOR: Point = [0, BACK + 1];
const ENTRANCE: Point = [0, 5.6];
const straight = (_: Point, to: Point) => [to];

/** Two rows on wide screens, two columns on tall ones. */
function standsFor(count: number, tall: boolean): Point[] {
  return Array.from({ length: count }, (_, k): Point => {
    if (tall) return [k % 2 ? 1.7 : -1.7, -2.4 + Math.floor(k / 2) * 2.6];
    // Six or more go in two even rows, so they never crowd each other.
    if (count > 5) {
      const perRow = Math.ceil(count / 2);
      const back = k < perRow;
      const inRow = back ? perRow : count - perRow;
      return [((back ? k : k - perRow) - (inRow - 1) / 2) * 3.4, back ? -2.3 : 2.6];
    }
    // Otherwise a zigzag across the room, kept away from the furniture along the side walls.
    const gap = Math.min(2.6, 10.4 / Math.max(count - 1, 1));
    return [(k - (count - 1) / 2) * gap, k % 2 ? 1.9 : -2.1];
  });
}

const FLOOR: Placement[] = Array.from({ length: 8 * 7 }, (_, i) => ({ x: -7 + (i % 8) * 2, y: -0.1, z: -4 + Math.floor(i / 8) * 2, scale: 2 }));

type Props = {
  world: World;
  chapter: Chapter;
  /** Colour for the writing on KG's sign, instead of the dark default. */
  ink?: string;
  buddy: Buddy;
  /** Busy rooms have people and more things in them. */
  extras: boolean;
  progress: Progress;
  /** The lesson the child just left, so the buddy is still beside it. */
  standing: number | null;
  /** Increases when the "Go outside" button is pressed. */
  leaving: number;
  onOpenLesson: (index: number, lesson: Lesson) => void;
  onExit: () => void;
};

/** Inside a chapter's house: its lessons stand around the room. */
export function InteriorScene({ world, ink, chapter, buddy, extras, progress, standing, leaving, onOpenLesson, onExit }: Props) {
  const tall = useThree((s) => s.size.width / s.size.height < 0.9);
  const stands = useMemo(() => standsFor(chapter.lessons.length, tall), [chapter.lessons.length, tall]);
  const beside = (k: number): Point => [stands[k][0], stands[k][1] + 1.15];
  const [start] = useState<Point>(() => (standing === null ? ENTRANCE : beside(standing)));
  const [trip, setTrip] = useState<Trip | null>(() => (standing === null ? { id: 1, to: [0, 3.6] } : null));
  // The lesson to open when the buddy arrives.
  const pending = useRef<number | null>(null);
  const [target, setTarget] = useState<number | null>(null);
  const [handledLeave, setHandledLeave] = useState(leaving);

  const walk = (to: Point) => setTrip((t) => ({ id: (t?.id ?? 1) + 1, to }));

  const leave = () => {
    pending.current = null;
    setTarget(null);
    walk(DOOR);
  };
  if (leaving !== handledLeave) {
    setHandledLeave(leaving);
    walk(DOOR);
  }

  const goTo = (k: number) => {
    playSound("tap");
    speak(chapter.lessons[k].title);
    pending.current = k;
    setTarget(k);
    walk(beside(k));
  };

  const arrive = () => {
    const next = pending.current;
    pending.current = null;
    // The latest journey wins, so "Go outside" beats an earlier lesson tap.
    if (trip?.to === DOOR) {
      playSound("door");
      onExit();
    } else if (next !== null) onOpenLesson(next, chapter.lessons[next]);
  };

  const nextUp = chapter.lessons.findIndex((l) => (progress.lessons[l.id]?.done ?? 0) < PART_COUNT);

  const room = world.interior;

  return (
    <>
      <color attach="background" args={[room.background]} />
      <hemisphereLight args={[room.light.sky, room.light.ground, 1.55]} />
      <directionalLight color="#fff0dc" position={[5, 12, 10]} intensity={1.35} castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-10} shadow-camera-right={10} shadow-camera-top={10} shadow-camera-bottom={-10} shadow-bias={-0.0005} />
      <RoomCamera tall={tall} />
      <Torch position={[-4.5, 3, BACK + 1]} colour={room.light.torch} />
      <Torch position={[4.5, 3, BACK + 1]} colour={room.light.torch} />

      {/* The front is left open so we can see in. */}
      {typeof room.walls === "string" ? <TownRoom timber={room.walls === "timber"} /> : <PaintedRoom {...room.walls} />}
      {isBright() && <PlainFloor width={14} depth={10.5} position={[0, 0.04, 0.5]} />}
      <WoodBoard text={chapter.glyph} position={[0, isBright() ? 4.1 : 3.75, BACK + 0.25]} width={isBright() ? 2.6 : 2} colours={isBright() && ink ? { ...world.sign, ink } : world.sign} />

      {room.props.slice(0, extras ? undefined : 2).map((prop) => (
        <Landmark key={`${world.id}-${prop.at.join()}`} feature={prop} position={prop.at} />
      ))}

      {extras && room.people?.map(({ who, at, turn }) => (
        <Creature key={`${world.id}-${at.join()}`} who={who} position={at} turn={turn} roam={[0, 0]} say={who.says ?? "Hello!"} />
      ))}

      {/* The way out */}
      <group
        position={[0, 0, BACK + 0.35]}
        onClick={(e) => {
          e.stopPropagation();
          if (!wasDrag(e)) {
            speak("Let's go outside!");
            leave();
          }
        }}
      >
        <Hitbox size={2.4} y={1.3} />
        <Label position={[0, 2.35, 0.4]} zIndexRange={[12, 10]}>
          <button type="button" className="exit-sign" data-say="Let's go outside!" onClick={() => { speak("Let's go outside!"); leave(); }}>
            Exit door
          </button>
        </Label>
      </group>

      {chapter.lessons.map((lesson, k) => (
        <LessonStand
          key={lesson.id}
          lesson={lesson}
          stand={room.stand}
          position={[stands[k][0], 0, stands[k][1]]}
          record={progress.lessons[lesson.id]}
          next={k === nextUp}
          selected={target === k}
          onTap={() => goTo(k)}
        />
      ))}

      <Walker
        buddy={buddy}
        start={start}
        facing={standing === null ? Math.PI : 0}
        trip={trip}
        plan={straight}
        onArrive={arrive}
        onTap={() => {
          pending.current = null;
          setTarget(null);
          setTrip(null);
        }}
      />
    </>
  );
}

function RoomCamera({ tall }: { tall: boolean }) {
  useFrame(({ camera, size }) => {
    // Far enough back to fit the lessons across the screen.
    // KG's big sign board hangs high on the back wall, so its camera stands a little further back.
    const distance = MathUtils.clamp((tall ? 3.9 : 8) / (0.364 * (size.width / size.height)), 15, 30) * (isBright() ? 1.08 : 1);
    camera.position.set(0, 1 + distance * 0.62, -0.4 + distance * 0.79);
    camera.lookAt(0, 0.9, -0.4);
  });
  return null;
}

/** Walls and floor from the Fantasy Town Kit. */
function TownRoom({ timber }: { timber: boolean }) {
  const wall = timber ? "wall-wood" : "wall";
  return (
    <>
      <Scattered src={town("planks")} items={FLOOR} shadows={false} />
      {[-6, -3, 0, 3, 6].map((x) => (
        <Kit key={x} src={town(x === 0 ? `${wall}-door` : Math.abs(x) === 3 ? `${wall}-window-shutters` : wall)} position={[x, 0, BACK - INSET]} turn={-Math.PI / 2} scale={S} />
      ))}
      {[-3.5, -0.5, 2.5].map((z) => (
        <group key={z}>
          <Kit src={town(z === -0.5 ? `${wall}-window-shutters` : wall)} position={[-SIDE + INSET, 0, z]} turn={Math.PI} scale={S} />
          <Kit src={town(z === -0.5 ? `${wall}-window-shutters` : wall)} position={[SIDE - INSET, 0, z]} scale={S} />
        </group>
      ))}
      {[-6, 6].map((x) => (
        <Kit key={x} src={town(x < 0 ? "banner-red" : "banner-green")} position={[x, 0.2, BACK - 1.1]} turn={-Math.PI / 2} scale={2.8} />
      ))}
    </>
  );
}

function Slab({ at, size, colour }: { at: [number, number, number]; size: [number, number, number]; colour: string }) {
  return (
    <mesh position={at} receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={colour} roughness={0.9} />
    </mesh>
  );
}

/** A clean painted room with windows and a door, for the clinic and the space station. */
function PaintedRoom({ wall, trim, floor }: { wall: string; trim: string; floor: string }) {
  return (
    <>
      <Slab at={[0, -0.15, 1]} size={[SIDE * 2, 0.3, 12]} colour={floor} />
      <Slab at={[0, 1.6, BACK - 0.15]} size={[SIDE * 2, 3.2, 0.3]} colour={wall} />
      {[-1, 1].map((side) => (
        <group key={side}>
          <Slab at={[side * (SIDE + 0.15), 1.6, 0.35]} size={[0.3, 3.2, 11]} colour={wall} />
          <Slab at={[side * (SIDE - 0.02), 0.5, 0.35]} size={[0.06, 0.18, 11]} colour={trim} />
          <Slab at={[side * 4.2, 1.9, BACK + 0.04]} size={[1.9, 1.3, 0.08]} colour={trim} />
          <Slab at={[side * 4.2, 1.9, BACK + 0.09]} size={[1.65, 1.05, 0.08]} colour="#bfeaff" />
        </group>
      ))}
      <Slab at={[0, 0.5, BACK + 0.02]} size={[SIDE * 2, 0.18, 0.06]} colour={trim} />
      {/* The door */}
      <Slab at={[0, 1.25, BACK + 0.04]} size={[1.9, 2.5, 0.1]} colour={trim} />
      <Slab at={[0, 1.18, BACK + 0.1]} size={[1.55, 2.3, 0.1]} colour={floor} />
      <Slab at={[0.5, 1.15, BACK + 0.18]} size={[0.12, 0.12, 0.1]} colour="#ffd45c" />
    </>
  );
}

function Torch({ position, colour }: { position: [number, number, number]; colour: string }) {
  const light = useRef<PointLight>(null);
  useFrame(({ clock }) => {
    if (light.current) light.current.intensity = 11 + Math.sin(clock.elapsedTime * 11 + position[0]) * 1.2 + Math.sin(clock.elapsedTime * 23) * 0.7;
  });
  return <pointLight ref={light} position={position} color={colour} distance={11} />;
}

type StandProps = {
  lesson: Lesson;
  stand: Model;
  position: [number, number, number];
  record: LessonProgress | undefined;
  next: boolean;
  selected: boolean;
  onTap: () => void;
};

/** A lesson: its picture on a stand. Tapping it brings the buddy over to start. */
function LessonStand({ lesson, stand, position, record, next, selected, onTap }: StandProps) {
  const picture = useRef<Group>(null);
  const ring = useRef<Mesh>(null);
  const done = record?.done ?? 0;
  const complete = done >= PART_COUNT;

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const lively = next || selected;
    if (picture.current) picture.current.position.y = (isBright() ? 1.55 : 1.25) + Math.sin(t * (lively ? 4 : 1.6) + position[0]) * (lively ? 0.14 : 0.04);
    if (ring.current) ring.current.scale.setScalar(1 + Math.sin(t * 4) * 0.07);
  });

  return (
    <group
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        if (!wasDrag(e)) onTap();
      }}
    >
      <Fit model={stand} />
      <group ref={picture} position={[0, 1.25, 0]}>
        <PictureSprite visual={lesson.icon} size={isBright() ? 1.8 : 1.2} />
      </group>
      {(next || selected || complete) && (
        <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.09, 0]}>
          <ringGeometry args={[0.7, 0.9, 40]} />
          <meshBasicMaterial color={complete && !selected ? "#e9b93a" : selected ? "#ffd45c" : "#fff4d6"} />
        </mesh>
      )}
      <Hitbox size={1.8} y={0.9} />
      <Label position={[0, 0.12, 0.7]} zIndexRange={[9, 0]}>
        <button type="button" className="lesson-tag" aria-label={lesson.title} onClick={onTap}>
          <strong>{lesson.badge}</strong>
          <span className="flex gap-0.5" aria-hidden>
            {Array.from({ length: PART_COUNT }, (_, i) => (
              <i key={i} className={i < done ? "on" : ""} />
            ))}
          </span>
        </button>
      </Label>
    </group>
  );
}
