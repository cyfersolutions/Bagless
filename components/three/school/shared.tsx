"use client";

// Pieces used by more than one part of the school.

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { Color, MathUtils, type Group } from "three";
import { playSound } from "@/lib/audio";
import { SCHOOL } from "@/lib/models";
import type { Model } from "@/lib/worlds";
import { Fit } from "../Fit";
import { Label } from "../Label";
import { Hitbox, wasDrag } from "../Scenery";
import { colour as paint } from "./colours";
import { PlayMat } from "./decor";

export type Vec3 = [number, number, number];

/** Stands far enough back to fit `width` across the screen, and glides when that changes. */
export function RoomCamera({ width, lookY, lookZ = -1.5, x = 0, rise = 0.34, nearest = 11 }: { width: number; lookY: number; lookZ?: number; x?: number; rise?: number; nearest?: number }) {
  const now = useRef<{ x: number; y: number; d: number } | null>(null);
  useFrame(({ camera, size }, delta) => {
    const dt = Math.min(delta, 0.05);
    const distance = MathUtils.clamp(width / (0.611 * (size.width / size.height)), nearest, 40);
    const c = (now.current ??= { x, y: lookY, d: distance });
    c.x = MathUtils.damp(c.x, x, 4, dt);
    c.y = MathUtils.damp(c.y, lookY, 4, dt);
    c.d = MathUtils.damp(c.d, distance, 4, dt);
    camera.position.set(c.x, c.y + c.d * rise, lookZ + c.d * 0.95);
    camera.lookAt(c.x, c.y, lookZ);
  });
  return null;
}

export function Slab({ at, size, colour }: { at: Vec3; size: Vec3; colour: string }) {
  return (
    <mesh position={at} receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={colour} roughness={0.95} />
    </mesh>
  );
}

/** A wide, bright indoor room: a play-mat floor and a two-colour back wall. */
export function Room({ width, back, wall, lower }: { width: number; back: number; wall: string; lower: string }) {
  return (
    <>
      <color attach="background" args={[wall]} />
      <PlayMat width={44} depth={20} z={back + 10} />
      <Slab at={[0, 3.6, back - 0.2]} size={[width, 7.2, 0.3]} colour={wall} />
      <Slab at={[0, 0.6, back - 0.03]} size={[width, 1.2, 0.08]} colour={lower} />
      <Slab at={[0, 1.24, back + 0.01]} size={[width, 0.12, 0.1]} colour="#ffffff" />
      {[-1, 1].map((side) => (
        <Slab key={side} at={[(side * width) / 2, 3.6, back + 5]} size={[0.3, 7.2, 10.4]} colour={wall} />
      ))}
    </>
  );
}

export function RoomLights() {
  return (
    <>
      <hemisphereLight args={["#ffffff", "#c9a77c", 1.45]} />
      <directionalLight color="#fff3e0" position={[5, 12, 10]} intensity={1.35} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={11} shadow-camera-bottom={-9} shadow-bias={-0.0004} shadow-normalBias={0.02} />
    </>
  );
}

const DOOR_WIDTH = 1.46;
const DOOR_HEIGHT = 3.3;

type DoorProps = {
  at: Vec3;
  colour: string;
  /** The words on the sign above, which can also be tapped. Left out where a big board is already there. */
  label?: string;
  open: boolean;
  /** Draws attention to the door to try next. */
  inviting?: boolean;
  onTap: () => void;
};

/** A classroom door that swings open onto a warm light. */
export function SchoolDoor({ at, colour, label, open, inviting, onTap }: DoorProps) {
  // The door itself is a paler shade of its frame.
  const pale = `#${new Color(colour).lerp(new Color("#ffffff"), 0.28).getHexString()}`;
  const leaf = useRef<Group>(null);
  const sign = useRef<Group>(null);
  useFrame(({ clock }, dt) => {
    if (leaf.current) leaf.current.rotation.y = MathUtils.damp(leaf.current.rotation.y, open ? -1.75 : 0, 4.5, Math.min(dt, 0.05));
    sign.current?.scale.setScalar(inviting ? 1 + Math.sin(clock.elapsedTime * 3.5) * 0.04 : 1);
  });
  const tap = () => {
    playSound("tap");
    onTap();
  };
  return (
    <group
      position={at}
      onClick={(e) => {
        e.stopPropagation();
        if (!wasDrag(e)) tap();
      }}
    >
      {/* The light beyond, seen once the door is open */}
      <mesh position={[0, DOOR_HEIGHT / 2, -0.12]}>
        <planeGeometry args={[DOOR_WIDTH, DOOR_HEIGHT]} />
        <meshBasicMaterial color="#fff2b8" toneMapped={false} />
      </mesh>
      {[-1, 1].map((side) => (
        <Slab key={side} at={[side * (DOOR_WIDTH / 2 + 0.11), DOOR_HEIGHT / 2 + 0.05, 0.02]} size={[0.22, DOOR_HEIGHT + 0.1, 0.34]} colour={colour} />
      ))}
      <Slab at={[0, DOOR_HEIGHT + 0.19, 0.02]} size={[DOOR_WIDTH + 0.44, 0.22, 0.34]} colour={colour} />
      <group ref={leaf} position={[-DOOR_WIDTH / 2, 0, 0.12]}>
        <Fit model={{ ...SCHOOL.door, colors: { colormap: pale } }} position={[DOOR_WIDTH / 2, 0, 0]} />
        <mesh position={[DOOR_WIDTH - 0.24, 1.55, 0.22]}>
          <sphereGeometry args={[0.09, 14, 12]} />
          <meshStandardMaterial color="#ffd43b" metalness={0.4} roughness={0.35} />
        </mesh>
      </group>
      <Hitbox size={2.4} y={1.7} />
      <group ref={sign}>
        {label && (
          <Label position={[0, DOOR_HEIGHT + 0.75, 0.2]} zIndexRange={[10, 0]}>
            <button type="button" className="door-sign" style={{ borderColor: colour }} onClick={tap}>
              {label}
            </button>
          </Label>
        )}
      </group>
    </group>
  );
}

/** A row of lockers in cheerful colours. */
export function Lockers({ x, z, count, colours }: { x: number; z: number; count: number; colours: string[] }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => {
        const colour = colours[i % colours.length];
        // The pack's locker door faces sideways, so it is turned to the front.
        const model: Model = { src: SCHOOL.locker, h: 2.2, turn: -Math.PI / 2, colors: { Main: colour, Door: colour, Screws: "#eef1f5" } };
        return <Fit key={i} model={model} position={[x + (i - (count - 1) / 2) * 0.76, 0, z]} />;
      })}
    </>
  );
}

/** A school bag in a bright colour. */
export function Bag({ at, turn, tint }: { at: Vec3; turn?: number; tint: number }) {
  return <Fit model={{ ...SCHOOL.backpack, colors: { Brown: paint(tint), DarkBrown: paint(tint + 4), Gold: "#fff3bf" } }} position={at} turn={turn} />;
}

/** A coat stand with school bags beside it. */
export function CoatCorner({ at }: { at: Vec3 }) {
  return (
    <group position={at}>
      <Fit model={{ ...SCHOOL.coats, colors: { wood: "#ff922b" } }} />
      <Bag at={[0.55, 0, 0.35]} turn={-0.4} tint={0} />
      <Bag at={[-0.5, 0, 0.45]} turn={0.5} tint={4} />
    </group>
  );
}

/** A pot plant in a bright pot. */
export function Plant({ at, tint }: { at: Vec3; tint: number }) {
  return <Fit model={{ ...SCHOOL.plant, colors: { wood: paint(tint), woodDark: paint(tint), plant: "#37b24d" } }} position={at} />;
}
