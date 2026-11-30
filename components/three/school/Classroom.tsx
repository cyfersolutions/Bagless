"use client";

// A classroom: classmates at their desks, the teacher pointing at the board, and
// the lessons written on it. A chosen lesson's letter jumps out and comes alive.

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useState, type ReactNode } from "react";
import { MathUtils, Vector3, type Group, type Mesh, type Object3D } from "three";
import { pointArm } from "@/lib/aim";
import { playSound } from "@/lib/audio";
import type { Buddy, Chapter, Subject, Visual } from "@/lib/content";
import { SCHOOL } from "@/lib/models";
import { PART_COUNT, type Progress } from "@/lib/progress";
import { TEACHER, canSit, classmates, type Act } from "@/lib/schoolhouse";
import { PictureSprite, useCanvasTexture } from "../boards";
import { Buddy3D } from "../Buddy3D";
import { Fit } from "../Fit";
import { HeroRing } from "../HeroMarker";
import type { Point } from "../layout";
import { Mascot } from "../Mascot";
import { Actor, Safe } from "../Model";
import { Hitbox, wasDrag } from "../Scenery";
import { Walker, type Trip } from "../Walker";
import { colour as paint } from "./colours";
import { Bunting, FairyLights, Lantern, Poster, SunWindow } from "./decor";
import { Bag, CoatCorner, Plant, Room, RoomCamera, RoomLights, Slab, type Vec3 } from "./shared";

const BACK = -5;
const BOARD_Z = BACK + 0.35;
const BOARD_MIDDLE = 2.75;
const BOARD_HEIGHT = 3.5;
const BOARD_WIDTH = 7.8;
/** The whiteboard model is squarer than a classroom board, so it is flattened. */
const BOARD_SQUASH = BOARD_HEIGHT / (BOARD_WIDTH * 0.676);
const STAGE: Vec3 = [0.3, 0, -2.5];
const TEACHER_AT: Vec3 = [-5.2, 0, -3.9];
const CHILD = 1.75;
const straight = (_: Point, to: Point) => [to];

/** Straight rows, with the middle left clear so the board can always be seen. */
const SEATS: Point[] = [
  [-5.4, -1.9], [-3.1, -1.9], [3.1, -1.9], [5.4, -1.9],
  [-5.4, 0.35], [3.1, 0.35], [5.4, 0.35],
];
const MY_SEAT: Point = [-3.1, 0.35];

/** Everyone faces straight ahead to the board. */
const TO_BOARD = Math.PI;

/** Where each lesson's card sits on the board: up to three to a row. */
export function tileSpots(count: number): { at: Vec3; width: number; height: number }[] {
  const columns = count <= 3 ? Math.max(1, count) : Math.ceil(count / 2);
  const rows = Math.ceil(count / columns);
  const width = Math.min(2.3, (BOARD_WIDTH - 0.7) / columns - 0.14);
  const height = rows > 1 ? 1.45 : 2.1;
  return Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / columns);
    const inRow = row === rows - 1 ? count - row * columns : columns;
    return {
      at: [((i % columns) - (inRow - 1) / 2) * (width + 0.14), BOARD_MIDDLE + (rows - 1) * (height / 2 + 0.06) - row * (height + 0.12), BOARD_Z + 0.14],
      width,
      height,
    };
  });
}

export type Performance = {
  /** Which lesson on the board has come alive. */
  lesson: number;
  act: Act;
  talking: boolean;
};

type Props = {
  buddy: Buddy;
  subject: Subject;
  chapter: Chapter;
  progress: Progress;
  performance: Performance | null;
  tall: boolean;
  onLesson: (index: number) => void;
};

export function Classroom({ buddy, subject, chapter, progress, performance, tall, onLesson }: Props) {
  const spots = useMemo(() => tileSpots(chapter.lessons.length), [chapter.lessons.length]);
  const done = (i: number) => progress.lessons[chapter.lessons[i].id]?.done ?? 0;
  const next = Math.max(0, chapter.lessons.findIndex((_, i) => done(i) === 0));
  const pointed = performance?.lesson ?? next;
  const mates = useMemo(() => classmates(buddy.id), [buddy.id]);
  const alive = performance !== null;

  return (
    <>
      <RoomLights />
      {/* The view moves in close while a letter is alive. */}
      <RoomCamera width={alive ? (tall ? 4.6 : 10.4) : tall ? 8.6 : 14.2} lookY={alive ? 1.55 : 1.65} lookZ={alive ? -2.3 : -2} rise={alive ? 0.3 : 0.4} nearest={alive ? 10.5 : 14.2} />
      <Room width={19} back={BACK} wall="#d0ebff" lower="#ffa94d" />
      {/* Soft coloured light from either side of the board */}
      <pointLight color="#ff8fc7" position={[-6, 3.6, -2.6]} intensity={11} distance={9} />
      <pointLight color="#8ec5ff" position={[6, 3.6, -2.6]} intensity={11} distance={9} />
      <pointLight color="#ffe8a3" position={[0, 5, -2.8]} intensity={9} distance={9} />

      {/* The whiteboard */}
      <group position={[0, BOARD_MIDDLE - BOARD_HEIGHT / 2, BOARD_Z - 0.15]} scale={[1, BOARD_SQUASH, 1]}>
        <Fit model={SCHOOL.whiteboard} />
      </group>
      <BoardFrame />

      {/* Decorations stay round the edges, so the lessons are easy to see. */}
      <Bunting from={[-9.2, 5.65, BACK + 0.35]} to={[-4.3, 5.65, BACK + 0.35]} count={9} />
      <Bunting from={[4.3, 5.65, BACK + 0.35]} to={[9.2, 5.65, BACK + 0.35]} count={9} start={3} />
      <Poster at={[-6.9, 4.15, BACK + 0.07]} text="ABC" />
      <SunWindow at={[6.3, 3.4, BACK + 0.07]} />
      <Poster at={[8.45, 3.35, BACK + 0.07]} text="123" width={1.5} />
      <Lantern at={[-4.75, 3.95, -4.1]} tint="#ff6b6b" />
      <Lantern at={[4.75, 3.95, -4.1]} tint="#ffd43b" />
      <Lantern at={[-8.1, 3, -3.4]} tint="#69db7c" size={0.32} drop={2.4} />
      <Lantern at={[7.7, 4.6, -3.4]} tint="#b197fc" size={0.32} />
      <mesh rotation-x={-Math.PI / 2} position={[STAGE[0], 0.02, STAGE[2] + 0.35]}>
        <circleGeometry args={[2.25, 48]} />
        <meshStandardMaterial color="#b197fc" />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[STAGE[0], 0.03, STAGE[2] + 0.35]}>
        <circleGeometry args={[1.65, 48]} />
        <meshStandardMaterial color="#ffe066" />
      </mesh>

      {/* While a letter is alive the board is left clean, so the letter stands out. */}
      {!alive &&
        chapter.lessons.map((lesson, i) => (
          <BoardCard
            key={lesson.id}
            big={subject.id === "letters" ? `${lesson.badge}${lesson.badge.toLowerCase()}` : lesson.badge}
            small={lesson.icon}
            colour={subject.color}
            spot={spots[i]}
            finished={done(i) >= PART_COUNT}
            next={i === next}
            onTap={() => onLesson(i)}
          />
        ))}

      <Teacher target={spots[pointed]?.at ?? [0, BOARD_MIDDLE, BOARD_Z]} />
      <Fit model={{ ...SCHOOL.teacherDesk, colors: { Wood: "#ffa8a8", DarkWood: "#9775fa" } }} position={[5.3, 0, -3.8]} />
      <Fit model={{ ...SCHOOL.books, colors: { carpetDarker: "#e03131", carpetWhite: "#ffffff", plant: "#37b24d", metal: "#ffd43b" } }} position={[4.9, 1, -3.8]} />
      <Fit model={{ ...SCHOOL.shelf, colors: { wood: "#3bc9db" } }} position={[7.8, 0, BACK + 0.5]} />
      <Plant at={[-7.5, 0, BACK + 0.9]} tint={6} />
      <CoatCorner at={[8.1, 0, -1.4]} />

      {SEATS.map((seat, i) => (
        <Desk key={seat.join()} at={seat} tint={i} bag={i % 3 === 0}>
          <Actor src={mates[i % mates.length]} height={CHILD} clip="sit" />
        </Desk>
      ))}
      <MySeat buddy={buddy} />

      {performance && (
        <Safe>
          <Alive key={performance.lesson} performance={performance} colour={subject.color} from={spots[performance.lesson].at} />
        </Safe>
      )}
    </>
  );
}

/** The board's rainbow frame, strung with fairy lights. */
function BoardFrame() {
  const wide = BOARD_WIDTH / 2 + 0.12;
  const top = BOARD_MIDDLE + BOARD_HEIGHT / 2 + 0.1;
  const bottom = BOARD_MIDDLE - BOARD_HEIGHT / 2 - 0.1;
  const z = BOARD_Z + 0.06;
  return (
    <>
      <Slab at={[0, top, z]} size={[wide * 2 + 0.24, 0.24, 0.2]} colour="#ff6b6b" />
      <Slab at={[0, bottom, z]} size={[wide * 2 + 0.24, 0.24, 0.3]} colour="#4dabf7" />
      <Slab at={[-wide, BOARD_MIDDLE, z]} size={[0.24, BOARD_HEIGHT, 0.2]} colour="#69db7c" />
      <Slab at={[wide, BOARD_MIDDLE, z]} size={[0.24, BOARD_HEIGHT, 0.2]} colour="#ffd43b" />
      {[-wide, wide].map((x, i) =>
        [top, bottom].map((y, k) => (
          <mesh key={`${x}${y}`} position={[x, y, z + 0.14]}>
            <sphereGeometry args={[0.2, 16, 12]} />
            <meshStandardMaterial color={paint(i * 2 + k + 4)} roughness={0.4} />
          </mesh>
        )),
      )}
      <FairyLights from={[-wide, top + 0.3, z]} to={[wide, top + 0.3, z]} sag={0.07} count={22} />
      {[-wide - 0.28, wide + 0.28].map((x, i) => (
        <FairyLights key={x} from={[x, top, z]} to={[x, bottom + 0.2, z]} sag={0} count={9} start={i * 3} />
      ))}
    </>
  );
}

/** A coloured chair and desk with whoever sits there. They are built facing +z, then turned to the board. */
function Desk({ at, tint, bag, children }: { at: Point; tint: number; bag?: boolean; children: ReactNode }) {
  return (
    <group position={[at[0], 0, at[1]]} rotation-y={TO_BOARD}>
      {/* These distances match where the sitting animation puts a child's hips and knees. */}
      <group position={[0, 0, -0.25]} scale={[1.7, 0.9, 1.5]}>
        <Fit model={{ ...SCHOOL.chair, colors: { wood: paint(tint + 3) } }} />
      </group>
      {children}
      <Fit model={{ ...SCHOOL.desk, colors: { wood: paint(tint), metal: "#ffffff" } }} position={[0, 0, 0.5]} turn={Math.PI} />
      {bag && <Bag at={[-0.75, 0, 0.1]} turn={0.7} tint={tint + 2} />}
    </group>
  );
}

/** The child's own character walks in from the side and takes their seat. */
function MySeat({ buddy }: { buddy: Buddy }) {
  const [seated, setSeated] = useState(false);
  const sits = canSit(buddy.id);
  if (!seated) {
    return <Walker buddy={buddy} start={[-8.3, 3.2]} facing={Math.PI / 2} trip={WALK_IN} plan={straight} onArrive={() => setSeated(true)} onTap={() => {}} />;
  }
  return (
    <>
      {sits ? (
        <Desk at={MY_SEAT} tint={7}>
          <group scale={CHILD / 2.1}>
            <Buddy3D buddy={buddy} clip="sit" />
          </group>
        </Desk>
      ) : (
        // The frog astronaut can't sit, so it stands beside its desk.
        <group position={[MY_SEAT[0], 0, MY_SEAT[1]]} rotation-y={TO_BOARD}>
          <group scale={CHILD / 2.1}>
            <Buddy3D buddy={buddy} />
          </group>
        </group>
      )}
      <group position={[MY_SEAT[0], 0, MY_SEAT[1]]}>
        <HeroRing />
      </group>
    </>
  );
}

const WALK_IN: Trip = { id: 1, to: MY_SEAT };

/** The teacher stands beside the board and points a stick at the lesson. */
function Teacher({ target }: { target: Vec3 }) {
  const body = useRef<Group>(null);
  const stick = useRef<Mesh>(null);
  const arm = useRef<{ upper: Object3D; lower: Object3D } | null>(null);
  const aim = useRef(new Vector3(...target));
  const hand = useMemo(() => new Vector3(), []);
  const goal = useMemo(() => new Vector3(), []);
  const along = useMemo(() => new Vector3(), []);
  const up = useMemo(() => new Vector3(0, 1, 0), []);

  // Runs after the breathing animation, which is set up inside the character.
  useFrame(({ clock }, delta) => {
    const root = body.current;
    const rod = stick.current;
    if (!root || !rod) return;
    if (!arm.current) {
      const upper = root.getObjectByName("UpperArmL");
      const lower = root.getObjectByName("LowerArmL");
      if (!upper || !lower) {
        rod.visible = false;
        return;
      }
      arm.current = { upper, lower };
    }
    goal.set(...target);
    aim.current.x = MathUtils.damp(aim.current.x, goal.x, 5, delta);
    // A small tapping motion draws the eye to the lesson.
    aim.current.y = MathUtils.damp(aim.current.y, goal.y, 5, delta) + Math.sin(clock.elapsedTime * 6) * 0.006;
    aim.current.z = goal.z;
    root.updateMatrixWorld(true);
    pointArm(arm.current.upper, arm.current.lower, aim.current, hand);
    // The stick runs from the hand towards the board.
    along.copy(aim.current).sub(hand);
    const length = Math.min(2.1, along.length() - 0.15);
    along.normalize();
    rod.visible = true;
    rod.position.copy(hand).addScaledVector(along, length / 2);
    rod.quaternion.setFromUnitVectors(up, along);
    rod.scale.y = length;
  });

  return (
    <>
      <group ref={body} position={TEACHER_AT} rotation-y={0.45}>
        <Actor src={TEACHER} height={2.6} />
      </group>
      <mesh ref={stick} visible={false}>
        <cylinderGeometry args={[0.028, 0.04, 1, 8]} />
        <meshStandardMaterial color="#8a4f22" roughness={0.7} />
      </mesh>
    </>
  );
}

type CardProps = { big: string; small: Visual; colour: string; spot: { at: Vec3; width: number; height: number }; finished: boolean; next: boolean; onTap: () => void };

/** One lesson written on the board. */
function BoardCard({ big, small, colour, spot, finished, next, onTap }: CardProps) {
  const ref = useRef<Group>(null);
  const [over, setOver] = useState(false);
  const picture = small.kind === "emoji" ? small.emoji : "";
  const pixels = Math.round((384 * spot.height) / spot.width);
  const texture = useCanvasTexture(384, pixels, `card|${big}|${picture}|${colour}|${finished}|${next}|${pixels}`, (ctx) => {
    ctx.fillStyle = next ? "#ffd23f" : colour;
    ctx.fillRect(0, 0, 384, pixels);
    ctx.fillStyle = finished ? "#e8f9e6" : "#fffdf3";
    const edge = next ? 18 : 10;
    ctx.fillRect(edge, edge, 384 - edge * 2, pixels - edge * 2);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#16213e";
    // The letter takes most of the card, with its picture underneath.
    let size = Math.floor(pixels * (picture ? 0.62 : 0.78));
    ctx.font = `700 ${size}px Andika, Fredoka, sans-serif`;
    const wide = ctx.measureText(big).width;
    if (wide > 330) size = Math.floor((size * 330) / wide);
    ctx.font = `700 ${size}px Andika, Fredoka, sans-serif`;
    ctx.fillText(big, 192, pixels * (picture ? 0.39 : 0.54));
    if (picture) {
      ctx.font = `${Math.floor(pixels * 0.24)}px serif`;
      ctx.fillText(picture, 192, pixels * 0.82);
    }
    if (finished) {
      ctx.font = "56px serif";
      ctx.fillText("⭐", 340, 46);
    }
  });
  useFrame(({ clock }, dt) => {
    if (!ref.current) return;
    const swell = over ? 1.09 : next ? 1 + Math.sin(clock.elapsedTime * 4) * 0.035 : 1;
    ref.current.scale.setScalar(MathUtils.damp(ref.current.scale.x, swell, 14, dt));
  });
  return (
    <group
      ref={ref}
      position={spot.at}
      onPointerOver={(e) => {
        e.stopPropagation();
        setOver(true);
      }}
      onPointerOut={() => setOver(false)}
      onClick={(e) => {
        e.stopPropagation();
        if (!wasDrag(e)) {
          playSound("magic");
          onTap();
        }
      }}
    >
      <mesh>
        <planeGeometry args={[spot.width, spot.height]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** The lesson's character: it leaps off the board to the front of the class and performs. */
function Alive({ performance, colour, from }: { performance: Performance; colour: string; from: Vec3 }) {
  const ref = useRef<Group>(null);
  const flight = useRef(0);
  const [first] = useState<Vec3>(from);
  const { act, talking } = performance;
  useFrame((_, delta) => {
    const g = ref.current;
    if (!g) return;
    flight.current = Math.min(1, flight.current + Math.min(delta, 0.05) * 1.15);
    const p = 1 - (1 - flight.current) ** 3;
    g.position.set(first[0] + (STAGE[0] - first[0]) * p, first[1] + (STAGE[1] - first[1]) * p + Math.sin(p * Math.PI) * 1.4, first[2] + (STAGE[2] - first[2]) * p);
    g.scale.setScalar(0.35 + 0.65 * p);
  });
  return (
    <>
      <group ref={ref} position={first}>
        <Safe>
          <Mascot text={act.show} colour={colour} height={2.75} move={act.move} talking={talking} />
        </Safe>
        <Hitbox size={2.4} y={1.4} />
      </group>
      {act.prop && (
        <group position={[STAGE[0] + 2.25, 1.75, STAGE[2]]}>
          <PictureSprite visual={act.prop} size={1.8} />
        </group>
      )}
    </>
  );
}
