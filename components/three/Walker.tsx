"use client";

import { useFrame } from "@react-three/fiber";
import { useRef, useState } from "react";
import { MathUtils, type Group } from "three";
import { playSound, speak } from "@/lib/audio";
import type { Buddy } from "@/lib/content";
import { Buddy3D } from "./Buddy3D";
import { HeroMarker } from "./HeroMarker";
import type { Point } from "./layout";
import type { Clip } from "./Model";
import { wasDrag } from "./Scenery";

const WALK_SPEED = 4.6;
const RUN_SPEED = 10;

/** `id` changes with every new journey. */
export type Trip = { id: number; to: Point };

type Props = {
  buddy: Buddy;
  start: Point;
  facing?: number;
  /** Which way to turn when standing still: 0 faces the child, Math.PI faces away. */
  rest?: number;
  trip: Trip | null;
  /** Turns a start and end point into the way between them. */
  plan: (from: Point, to: Point) => Point[];
  height?: (x: number, z: number) => number;
  onMove?: (z: number) => void;
  onArrive: () => void;
  onTap: () => void;
};

/** The buddy walks (or runs, if it's far) to wherever the child taps. */
export function Walker({ buddy, start, facing = 0, rest = 0, trip, plan, height, onMove, onArrive, onTap }: Props) {
  const ref = useRef<Group>(null);
  const [clip, setClip] = useState<Clip>("idle");
  const [initial] = useState(start);
  const journey = useRef<{ id: number; points: Point[]; speed: number; gait: Clip }>({ id: 0, points: [], speed: WALK_SPEED, gait: "walk" });

  useFrame((_, delta) => {
    const g = ref.current;
    if (!g) return;
    const dt = Math.min(delta, 0.05);
    if (!trip) {
      journey.current.points = [];
    } else if (journey.current.id !== trip.id) {
      const points = plan([g.position.x, g.position.z], trip.to);
      const far = Math.hypot(trip.to[0] - g.position.x, trip.to[1] - g.position.z) > 13;
      journey.current = { id: trip.id, points, speed: far ? RUN_SPEED : WALK_SPEED, gait: far ? "run" : "walk" };
    }
    const { points, speed, gait } = journey.current;
    const ground = () => height?.(g.position.x, g.position.z) ?? 0;

    if (points.length === 0) {
      // Turn the short way round.
      const turn = Math.atan2(Math.sin(rest - g.rotation.y), Math.cos(rest - g.rotation.y));
      g.rotation.y = MathUtils.damp(g.rotation.y, g.rotation.y + turn, 8, dt);
      g.position.y = ground();
      if (clip === "walk" || clip === "run") setClip("idle");
      return;
    }

    let budget = speed * dt;
    while (budget > 0 && points.length > 0) {
      const dx = points[0][0] - g.position.x;
      const dz = points[0][1] - g.position.z;
      const left = Math.hypot(dx, dz);
      if (left > budget) {
        g.position.x += (dx / left) * budget;
        g.position.z += (dz / left) * budget;
        const heading = Math.atan2(dx, dz);
        g.rotation.y += Math.atan2(Math.sin(heading - g.rotation.y), Math.cos(heading - g.rotation.y)) * Math.min(1, dt * 12);
        budget = 0;
      } else {
        g.position.x = points[0][0];
        g.position.z = points[0][1];
        budget -= left;
        points.shift();
      }
    }
    g.position.y = ground();
    onMove?.(g.position.z);
    if (points.length === 0) {
      setClip("idle");
      onArrive();
    } else if (clip !== gait) setClip(gait);
  });

  return (
    <group
      ref={ref}
      position={[initial[0], 0, initial[1]]}
      rotation-y={facing}
      onClick={(e) => {
        e.stopPropagation();
        if (wasDrag(e)) return;
        onTap();
        journey.current.points = [];
        playSound("correct");
        speak(buddy.hello, buddy.id);
        setClip((c) => (c === "happy" ? "idle" : "happy"));
      }}
    >
      {/* The walk animation plays a little faster to match the buddy's speed. */}
      <Buddy3D buddy={buddy} clip={clip} pace={clip === "walk" ? 1.5 : 1} />
      <HeroMarker />
    </group>
  );
}
