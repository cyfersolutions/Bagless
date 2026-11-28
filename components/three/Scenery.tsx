"use client";

import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Group } from "three";
import { playSound, speak, type Sound } from "@/lib/audio";
import type { Model, SignColours, Wanderer } from "@/lib/worlds";
import { WoodBoard } from "./boards";
import { Label } from "./Label";
import { groundHeight, pathX, type Point } from "./layout";
import { Fit } from "./Fit";
import { Actor, type Clip } from "./Model";

type Vec3 = [number, number, number];

/** True when the pointer was dragging the world rather than tapping. */
export const wasDrag = (e: ThreeEvent<MouseEvent>) => e.delta > 8;

/**
 * Tap-for-fun objects: hop, show a speech bubble for a moment, and say it.
 * They never open a lesson.
 */
export function Ambient({ say, sound, bubbleAt = 2, children }: { say: string; sound?: Sound; bubbleAt?: number; children: ReactNode }) {
  const [shown, setShown] = useState(0);
  const hop = useRef<Group>(null);
  const hopTime = useRef(1);

  useEffect(() => {
    if (!shown) return;
    const timer = window.setTimeout(() => setShown(0), 2500);
    return () => window.clearTimeout(timer);
  }, [shown]);

  useFrame((_, dt) => {
    if (!hop.current) return;
    hopTime.current = Math.min(1, hopTime.current + dt * 2.5);
    hop.current.position.y = Math.sin(hopTime.current * Math.PI) * 0.45;
  });

  return (
    <group
      onClick={(e) => {
        e.stopPropagation();
        if (wasDrag(e)) return;
        hopTime.current = 0;
        setShown((n) => n + 1);
        playSound(sound ?? "tap");
        // Let an animal make its noise before the words.
        if (sound && sound !== "splash") window.setTimeout(() => speak(say), 900);
        else speak(say);
      }}
    >
      <group ref={hop}>{children}</group>
      {shown > 0 && (
        <Label position={[0, bubbleAt, 0]} zIndexRange={[30, 20]}>
          <div className="speech" role="status">{say}</div>
        </Label>
      )}
    </group>
  );
}

/** An invisible, generous tap target: small fingers miss small things. */
export function Hitbox({ size, y = 0 }: { size: number; y?: number }) {
  return (
    <mesh position={[0, y, 0]}>
      <sphereGeometry args={[size / 2, 8, 8]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  );
}

/** A tree or tall plant near the path that sways, and shakes when tapped. */
export function Tree({ model, say, position, turn = 0 }: { model: Model; say: string; position: Vec3; turn?: number }) {
  const crown = useRef<Group>(null);
  const shake = useRef(1);
  useFrame(({ clock }, dt) => {
    if (!crown.current) return;
    shake.current = Math.min(1, shake.current + dt * 1.4);
    const wobble = Math.sin(shake.current * 28) * (1 - shake.current) * 0.1;
    crown.current.rotation.z = Math.sin(clock.elapsedTime * 1.1 + position[0] + position[2]) * 0.015 + wobble;
  });
  return (
    <group
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        if (wasDrag(e)) return;
        shake.current = 0;
        playSound("tap");
        speak(say);
      }}
    >
      <group ref={crown}>
        <Fit model={model} turn={turn} />
      </group>
    </group>
  );
}

type CreatureProps = {
  who: Wanderer;
  position: Vec3;
  turn: number;
  say: string;
  /** How far it may wander from `position`, sideways and along the path. */
  roam?: Point;
  speed?: number;
};

type Mood = { clip: Clip; wait: number; target: Point | null };

/** A person, animal or rover that wanders about, pauses, and answers when tapped. */
export function Creature({ who, position, turn, say, roam = [2, 2.5] }: CreatureProps) {
  const { height, sound, speed = 0.9 } = who;
  const mover = useRef<Group>(null);
  const body = useRef<Group>(null);
  const [clip, setClip] = useState<Clip>("eat");
  // Different starting waits stop the animals moving in step.
  const mood = useRef<Mood>({ clip: "eat", wait: 1 + (Math.abs(position[0] * 7 + position[2]) % 4), target: null });

  const change = (next: Clip, wait: number, target: Point | null = null) => {
    mood.current = { clip: next, wait, target };
    setClip(next);
  };

  useFrame((_, delta) => {
    const g = mover.current;
    if (!g || !body.current) return;
    const dt = Math.min(delta, 0.05);
    const { target } = mood.current;
    if (!target) {
      mood.current.wait -= dt;
      // With nowhere to roam, they stay put.
      if (mood.current.wait <= 0 && (roam[0] || roam[1])) {
        change("walk", 0, [position[0] + (Math.random() - 0.5) * 2 * roam[0], position[2] + (Math.random() - 0.5) * 2 * roam[1]]);
      }
      return;
    }
    const dx = target[0] - g.position.x;
    const dz = target[1] - g.position.z;
    const left = Math.hypot(dx, dz);
    if (left < 0.15) {
      change(Math.random() > 0.4 ? "eat" : "idle", 3 + Math.random() * 5);
      return;
    }
    const heading = Math.atan2(dx, dz);
    const swing = Math.atan2(Math.sin(heading - body.current.rotation.y), Math.cos(heading - body.current.rotation.y));
    body.current.rotation.y += swing * Math.min(1, dt * 3);
    // Turn first, then step, so it never slides sideways.
    if (Math.abs(swing) < 0.8) {
      g.position.x += (dx / left) * speed * dt;
      g.position.z += (dz / left) * speed * dt;
    }
  });

  return (
    <group ref={mover} position={position}>
      <group onClick={() => change("idle", 4)}>
        <Ambient say={say} sound={sound} bubbleAt={height + 0.9}>
          <group ref={body} rotation-y={turn}>
            {who.model ? <Fit model={who.model} /> : <Actor src={who.actor!} height={height} clip={clip} colors={who.colors} />}
          </group>
          <Hitbox size={height * 1.2} y={height / 2} />
        </Ambient>
      </group>
    </group>
  );
}

/** A villager strolling up and down the path, carrying a letter, number or shape. */
export function Villager({ src, glyph, say, sign, lane, from, to, speed }: { src: string; glyph: string; say: string; sign: SignColours; lane: number; from: number; to: number; speed: number }) {
  const ref = useRef<Group>(null);
  const body = useRef<Group>(null);
  const dir = useRef(-1);
  const z = useRef(from);
  useFrame((_, delta) => {
    const g = ref.current;
    if (!g || !body.current) return;
    const dt = Math.min(delta, 0.05);
    z.current += dir.current * speed * dt;
    if (z.current < to) dir.current = 1;
    if (z.current > from) dir.current = -1;
    const x = pathX(z.current) + lane;
    g.position.set(x, groundHeight(x, z.current), z.current);
    // Turn to face the way they are walking.
    const slope = pathX(z.current + 0.5) - pathX(z.current - 0.5);
    const heading = Math.atan2(slope * dir.current, dir.current);
    const turn = Math.atan2(Math.sin(heading - body.current.rotation.y), Math.cos(heading - body.current.rotation.y));
    body.current.rotation.y += turn * Math.min(1, dt * 6);
  });
  return (
    <group ref={ref} position={[pathX(from) + lane, 0, from]}>
      <Ambient say={say} bubbleAt={3.2}>
        <group ref={body} rotation-y={Math.PI}>
          <Actor src={src} height={1.9} clip="walk" />
        </group>
        <WoodBoard text={glyph} position={[0, 2.45, 0]} width={0.65} colours={sign} />
        <Hitbox size={2} y={1.1} />
      </Ambient>
    </group>
  );
}

/** A stall, or whatever the village has in its place, with a board on it. */
export function MarketStall({ model, sign, position, turn, glyph, say }: { model: Model; sign: SignColours; position: Vec3; turn: number; glyph: string; say: string }) {
  return (
    <group position={position} rotation-y={turn}>
      <Ambient say={say} bubbleAt={3.2}>
        <Fit model={model} />
        <WoodBoard text={glyph} position={[0, 1.35, 1.35]} width={0.8} colours={sign} />
        <Hitbox size={2.2} y={1} />
      </Ambient>
    </group>
  );
}
