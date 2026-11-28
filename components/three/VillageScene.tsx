"use client";

import { Canvas, useFrame, type ThreeEvent } from "@react-three/fiber";
import { Bookmark, Crown, DoorOpen, Star } from "lucide-react";
import { useRef, useState, type RefObject } from "react";
import type { Group, Mesh } from "three";
import { getWorld } from "@/lib/look";
import type { Buddy, Chapter, Lesson, Look, Subject, SubjectId } from "@/lib/content";
import { chapterStatus, type Progress } from "@/lib/progress";
import { playSound, speak } from "@/lib/audio";
import { wandererLine, type House, type World } from "@/lib/worlds";
import { Building, roofHeight } from "./Buildings";
import { CameraRig, clampCameraZ, type CameraGoal } from "./CameraRig";
import { Countryside } from "./Countryside";
import { InteriorScene } from "./InteriorScene";
import { Fit } from "./Fit";
import { Label, LabelStage } from "./Label";
import { SPOTS, START_Z, doorstep, groundHeight, onPath, pathX, route, sideOf, type Point } from "./layout";
import { Creature, MarketStall, Villager, wasDrag } from "./Scenery";
import { Sky } from "./Sky";
import { Terrain } from "./Terrain";
import { Walker, type Trip } from "./Walker";

/** What the walkers and stalls show, to match what is being learned. */
const AMBIENCE: Record<SubjectId, { walkers: [string, string][]; stalls: [string, string][] }> = {
  letters: {
    walkers: [["M", "This is the letter M!"], ["T", "This is the letter T!"]],
    stalls: [["S", "This is the letter S!"], ["O", "This is the letter O!"]],
  },
  numbers: {
    walkers: [["3", "This is number three!"], ["7", "This is number seven!"]],
    stalls: [["5", "This is number five!"], ["2", "This is number two!"]],
  },
  shapes: {
    walkers: [["★", "This is a star!"], ["♥", "This is a heart!"]],
    stalls: [["■", "This is a square!"], ["▲", "This is a triangle!"]],
  },
  science: {
    walkers: [["💧", "This is a drop of water. Water is a liquid."], ["❄️", "Ice is water as a solid."]],
    stalls: [["☀️", "The sun warms water, and some of it evaporates."], ["☁️", "Clouds are made of tiny water drops or ice crystals."]],
  },
  maths: {
    walkers: [["+", "Add means putting together."], ["½", "One half is one of two equal parts."]],
    stalls: [["×", "Times means equal groups."], ["10", "Ten ones make one ten."]],
  },
  english: {
    walkers: [["Aa", "A sentence starts with a capital letter."], ["?", "A question ends with a question mark."]],
    stalls: [["📚", "Reading helps us learn new words."], ["!", "This is an exclamation mark."]],
  },
  health: {
    walkers: [["🍎", "Fruit and vegetables give us vitamins."], ["💧", "Water is a great everyday drink."]],
    stalls: [["🥕", "Eat many colours of vegetables."], ["🧼", "Wash your hands before you eat."]],
  },
};

/** The eight places along the path where something wanders. */
const BEATS: { dx: number; z: number; turn: number; roam: Point }[] = [
  { dx: 8, z: -2, turn: -0.8, roam: [3, 3.5] },
  { dx: 5.2, z: 3, turn: -0.7, roam: [1.8, 2.5] },
  { dx: -8, z: -12, turn: 0.9, roam: [3, 2.5] },
  { dx: 7.5, z: -28, turn: -1.2, roam: [3, 2.5] },
  { dx: -7.5, z: -40, turn: 0.8, roam: [2.8, 2.5] },
  { dx: 7, z: -56, turn: -0.8, roam: [3, 2] },
  { dx: 9, z: -52, turn: 1.1, roam: [2.5, 2] },
  { dx: -9, z: -18, turn: 0.4, roam: [2.5, 1.8] },
];

/** Each subject gives the village's houses out in a different order. */
const FIRST_HOUSE: Record<SubjectId, number> = { letters: 0, numbers: 1, shapes: 2, science: 0, maths: 1, english: 2, health: 3 };

/** Where the child is: out in the village, or inside one of its houses. */
export type Place = {
  inside: number | null;
  /** Inside: the lesson just left. */
  lesson: number | null;
  /** Outside: the house just left. */
  from: number | null;
};

type Props = {
  subject: Subject;
  buddy: Buddy;
  look: Look;
  progress: Progress;
  place: Place;
  leaving: number;
  onPlace: (place: Place) => void;
  onOpenLesson: (chapter: number, lesson: number, content: Lesson) => void;
};

/** Camera position that shows a house with its front door. */
const viewOf = (chapter: number) => clampCameraZ(SPOTS[chapter][1] + 5.5);

export default function VillageScene(props: Props) {
  const { subject, place } = props;
  return (
    <LabelStage>
      <Canvas shadows="percentage" dpr={[1, 1.75]} camera={{ fov: 40, near: 0.5, far: 240, position: [0, 14, 24] }} className="touch-none">
        {place.inside === null ? (
          <Outdoors {...props} />
        ) : (
          <InteriorScene
            key={place.inside}
            world={getWorld(props.buddy.id)}
            chapter={subject.chapters[place.inside]}
            ink={subject.deep}
            buddy={props.buddy}
            extras={props.look.extras}
            progress={props.progress}
            standing={place.lesson}
            leaving={props.leaving}
            onOpenLesson={(k, lesson) => props.onOpenLesson(place.inside!, k, lesson)}
            onExit={() => props.onPlace({ inside: null, lesson: null, from: place.inside })}
          />
        )}
      </Canvas>
    </LabelStage>
  );
}

function Outdoors({ subject, buddy, look, progress, place, onPlace }: Props) {
  const from = place.from;
  const goal = useRef<CameraGoal>(
    from === null ? { z: 6, x: 0, side: sideOf(0), zoom: 1, follow: false } : { z: viewOf(from), x: 0, side: sideOf(from), zoom: 1, follow: false },
  );
  const [start] = useState<Point>(() => (from === null ? onPath(START_Z - 6) : doorstep(from)));
  const [trip, setTrip] = useState<Trip | null>(null);
  // `pending` holds a house tap until the buddy gets to its door, so each tap acts once.
  const pending = useRef<number | null>(null);
  const [heading, setHeading] = useState<number | null>(null);
  // Only the house in view shows its door card, so labels never pile up.
  const [near, setNear] = useState(() => from ?? 0);
  const nextUp = subject.chapters.findIndex((c) => chapterStatus(c, progress).state !== "completed");
  const mood = AMBIENCE[subject.id];
  const world = getWorld(buddy.id);

  const walk = (to: Point) => setTrip((t) => ({ id: (t?.id ?? 0) + 1, to }));

  const cancel = () => {
    pending.current = null;
    setHeading(null);
  };

  const visit = (index: number) => {
    playSound("tap");
    speak(`${subject.chapters[index].title} house. Let's go inside!`);
    pending.current = index;
    setHeading(index);
    goal.current.x = 0;
    goal.current.follow = true;
    walk(doorstep(index));
  };

  /** Tap the ground and the buddy walks there along the path. */
  const tapGround = (e: ThreeEvent<MouseEvent>) => {
    if (wasDrag(e)) return;
    e.stopPropagation();
    playSound("tap");
    cancel();
    goal.current.x = 0;
    goal.current.follow = true;
    walk(onPath(e.point.z));
  };

  /** Called once when the buddy finishes a trip. */
  const arrive = () => {
    goal.current.follow = false;
    const index = pending.current;
    if (index === null) return;
    cancel();
    playSound("door");
    onPlace({ inside: index, lesson: null, from: index });
  };

  return (
    <>
      <Sky world={world} fog={[42, 96]} />
      <CameraRig goal={goal} sunColor={world.light.sun} sunStrength={world.light.strength} />
      <NearestHouse
        count={subject.chapters.length}
        goal={goal}
        onChange={(index) => {
          goal.current.side = sideOf(index);
          setNear(index);
        }}
      />

      <Terrain world={world} yards={subject.chapters.length} onTap={tapGround} />
      <Countryside world={world} look={look} />

      {subject.chapters.map((chapter, i) => (
        <ChapterHouse
          key={chapter.id}
          world={world}
          ink={subject.deep}
          house={world.houses[(i + FIRST_HOUSE[subject.id]) % world.houses.length]}
          chapter={chapter}
          index={i}
          progress={progress}
          showCard={i === near}
          highlight={i === nextUp}
          selected={heading === i}
          onEnter={() => visit(i)}
        />
      ))}

      <Walker
        buddy={buddy}
        start={start}
        trip={trip}
        plan={route}
        height={groundHeight}
        onMove={(z) => {
          if (goal.current.follow) goal.current.z = clampCameraZ(z + 2);
        }}
        onArrive={arrive}
        onTap={() => {
          cancel();
          setTrip(null);
        }}
      />

      {/* Tap-for-fun life, wandering about. */}
      {world.wanderers.slice(0, look.wanderers).map((who, i) => {
        const { dx, z, turn, roam } = BEATS[i];
        return <Creature key={`${world.id}-${i}`} who={who} position={[pathX(z) + dx, 0, z]} turn={turn} roam={roam} say={wandererLine(who, subject.id)} />;
      })}
      {[
        { lane: 0.8, from: -4, to: -19, speed: 1.1 },
        { lane: -0.8, from: -27, to: -55, speed: 1.4 },
      ]
        .slice(0, look.walkers)
        .map((stroll, i) => (
          <Villager key={stroll.from} src={world.walkers[i].src} sign={world.sign} glyph={mood.walkers[i][0]} say={mood.walkers[i][1]} {...stroll} />
        ))}
      {[
        { dx: 7.4, z: 3.2, turn: -0.45 },
        { dx: -7, z: -45, turn: 0.45 },
      ]
        .slice(0, look.stalls)
        .map(({ dx, z, turn }, i) => (
        <MarketStall key={z} model={world.greenFeatures.stall} sign={world.sign} position={[pathX(z) + dx, 0, z]} turn={turn} glyph={mood.stalls[i][0]} say={mood.stalls[i][1]} />
      ))}
    </>
  );
}

/** Tracks which house the view is resting on. */
function NearestHouse({ count, goal, onChange }: { count: number; goal: RefObject<CameraGoal>; onChange: (index: number) => void }) {
  const last = useRef(-1);
  useFrame(() => {
    const focus = goal.current.z - 5.5;
    let best = 0;
    SPOTS.slice(0, count).forEach(([, z], i) => {
      if (Math.abs(z - focus) < Math.abs(SPOTS[best][1] - focus)) best = i;
    });
    if (best !== last.current) {
      last.current = best;
      onChange(best);
    }
  });
  return null;
}

type HouseProps = {
  world: World;
  /** Colour for the writing on KG's signs. */
  ink?: string;
  house: House;
  chapter: Chapter;
  index: number;
  progress: Progress;
  showCard: boolean;
  highlight: boolean;
  selected: boolean;
  onEnter: () => void;
};

/** A chapter's house, with a lamp-lit front door and a card saying what's inside. */
function ChapterHouse({ world, ink, house, chapter, index, progress, showCard, highlight, selected, onEnter }: HouseProps) {
  const [x, z] = SPOTS[index];
  const { state, rating, finished } = chapterStatus(chapter, progress);
  const body = useRef<Group>(null);
  const ring = useRef<Mesh>(null);
  const bounce = useRef(1);
  const top = roofHeight(house, index);

  const tap = () => {
    bounce.current = 0;
    onEnter();
  };

  useFrame(({ clock }, dt) => {
    bounce.current = Math.min(1, bounce.current + dt * 1.8);
    const wobble = Math.sin(bounce.current * Math.PI * 3) * (1 - bounce.current) * 0.07;
    body.current?.scale.set(1 - wobble * 0.5, 1 + wobble, 1 - wobble * 0.5);
    ring.current?.scale.setScalar(1 + Math.sin(clock.elapsedTime * 3.5) * 0.09);
  });

  const [doorX, doorZ] = doorstep(index);

  return (
    <>
      <group position={[x, 0, z]} rotation-y={-sideOf(index) * 0.22}>
        <group
          ref={body}
          onClick={(e) => {
            e.stopPropagation();
            if (!wasDrag(e)) tap();
          }}
        >
          <Building house={house} index={index} glyph={chapter.glyph} sign={world.sign} ink={ink} />
        </group>
        {[-2.9, 2.9].map((side) => (
          <Fit key={side} model={{ ...world.lamp, h: (world.lamp.h ?? 2.5) * 0.68 }} position={[side, 0, 2.1]} />
        ))}
        {showCard ? (
          <Label position={[0, top + 0.3, 0.6]} zIndexRange={[10, 6]}>
            <button type="button" className="house-card" aria-label={`${chapter.title}. Go inside.`} onClick={tap}>
              <span className="flex items-center gap-1.5">
                {state === "completed" && <Crown className="size-5 fill-[#ffc83d] text-[#d99a0b]" />}
                {state === "in_progress" && <Bookmark className="size-5 fill-[#ffd877] text-[#ffd877]" />}
                <strong>{chapter.title}</strong>
              </span>
              <span className="flex items-center gap-2">
                <span className="flex gap-0.5">
                  {[0, 1, 2].map((s) => (
                    <Star key={s} className={`size-4 ${s < rating ? "fill-[#ffc83d] text-[#ffc83d]" : "fill-black/30 text-transparent"}`} />
                  ))}
                </span>
                <small>
                  {finished}/{chapter.lessons.length} lessons
                </small>
              </span>
              <span className="house-enter">
                <DoorOpen className="size-5" /> Go inside
              </span>
            </button>
          </Label>
        ) : (
          <Label position={[0, top, 0.6]} zIndexRange={[5, 0]}>
            <button type="button" className="sign" aria-label={`${chapter.title}. Go inside.`} onClick={tap}>
              {chapter.title}
            </button>
          </Label>
        )}
      </group>
      {(highlight || selected) && (
        <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[doorX, 0.07, doorZ]}>
          <ringGeometry args={[0.8, 1.05, 40]} />
          <meshBasicMaterial color={selected ? "#ffd45c" : "#fff4d6"} />
        </mesh>
      )}
    </>
  );
}
