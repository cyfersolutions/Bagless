"use client";

// Party decorations for the school: bunting, gentle fairy lights, paper
// lanterns, posters, windows and a rainbow. Lights glow and breathe slowly;
// nothing flashes.

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { DoubleSide, Shape, Vector3, type Group } from "three";
import { useCanvasTexture } from "../boards";
import { colour } from "./colours";
import type { Vec3 } from "./shared";

/** Points along a string that hangs between two places. */
function swag(from: Vec3, to: Vec3, sag: number, count: number): Vector3[] {
  const a = new Vector3(...from);
  const b = new Vector3(...to);
  return Array.from({ length: count + 1 }, (_, i) => {
    const t = i / count;
    const point = a.clone().lerp(b, t);
    point.y -= sag * 4 * t * (1 - t);
    return point;
  });
}

const UP = new Vector3(0, 1, 0);

/** A thin cord through some points. */
function Cord({ points, tint }: { points: Vector3[]; tint: string }) {
  return (
    <>
      {points.slice(1).map((end, i) => {
        const along = end.clone().sub(points[i]);
        const middle = points[i].clone().addScaledVector(along, 0.5);
        const length = along.length();
        return (
          <mesh key={i} position={middle} onUpdate={(m) => m.quaternion.setFromUnitVectors(UP, along.clone().normalize())}>
            <cylinderGeometry args={[0.012, 0.012, length, 4]} />
            <meshBasicMaterial color={tint} />
          </mesh>
        );
      })}
    </>
  );
}

const FLAG = (() => {
  const shape = new Shape();
  shape.moveTo(-0.19, 0);
  shape.lineTo(0.19, 0);
  shape.lineTo(0, -0.46);
  shape.closePath();
  return shape;
})();

type SwagProps = { from: Vec3; to: Vec3; sag?: number; count?: number; start?: number };

export function Bunting({ from, to, sag = 0.35, count = 14, start = 0 }: SwagProps) {
  const points = useMemo(() => swag(from, to, sag, count), [from, to, sag, count]);
  const facing = Math.atan2(-(to[2] - from[2]), to[0] - from[0]);
  return (
    <>
      <Cord points={points} tint="#7a6a55" />
      {points.slice(1).map((end, i) => (
        <mesh key={i} position={points[i].clone().lerp(end, 0.5)} rotation-y={facing}>
          <shapeGeometry args={[FLAG]} />
          <meshBasicMaterial color={colour(i + start)} side={DoubleSide} toneMapped={false} />
        </mesh>
      ))}
    </>
  );
}

/** A string of little coloured bulbs that glow brighter and softer in turn. */
export function FairyLights({ from, to, sag = 0.25, count = 14, start = 0 }: SwagProps) {
  const points = useMemo(() => swag(from, to, sag, count), [from, to, sag, count]);
  const bulbs = useRef<(Group | null)[]>([]);
  useFrame(({ clock }) => {
    bulbs.current.forEach((bulb, i) => bulb?.scale.setScalar(1 + Math.sin(clock.elapsedTime * 1.6 + i * 0.9) * 0.14));
  });
  return (
    <>
      <Cord points={points} tint="#4d5a52" />
      {points.map((point, i) => (
        <group key={i} position={[point.x, point.y - 0.09, point.z]} ref={(node) => void (bulbs.current[i] = node)}>
          <mesh>
            <sphereGeometry args={[0.075, 12, 10]} />
            <meshBasicMaterial color={colour(i + start)} toneMapped={false} />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.15, 12, 10]} />
            <meshBasicMaterial color={colour(i + start)} transparent opacity={0.24} depthWrite={false} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </>
  );
}

/** A round paper lamp hanging on a string. */
export function Lantern({ at, tint, size = 0.38, drop = 1.6 }: { at: Vec3; tint: string; size?: number; drop?: number }) {
  const ref = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.rotation.z = Math.sin(clock.elapsedTime * 0.9 + at[0]) * 0.035;
  });
  return (
    <group position={[at[0], at[1] + drop, at[2]]}>
      <group ref={ref}>
        <mesh position={[0, -drop / 2, 0]}>
          <cylinderGeometry args={[0.012, 0.012, drop, 4]} />
          <meshBasicMaterial color="#7a6a55" />
        </mesh>
        <group position={[0, -drop, 0]}>
          <mesh scale={[1, 0.86, 1]}>
            <sphereGeometry args={[size, 24, 18]} />
            <meshBasicMaterial color={tint} toneMapped={false} />
          </mesh>
          <mesh>
            <sphereGeometry args={[size * 1.45, 20, 14]} />
            <meshBasicMaterial color="#fff6c9" transparent opacity={0.2} depthWrite={false} toneMapped={false} />
          </mesh>
          {[-1, 1].map((end) => (
            <mesh key={end} position={[0, end * size * 0.86, 0]}>
              <cylinderGeometry args={[size * 0.4, size * 0.4, 0.07, 16]} />
              <meshStandardMaterial color="#ffffff" />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
}

/** A poster with big letters or numbers, each in its own colour. */
export function Poster({ at, text, width = 1.7, turn = 0 }: { at: Vec3; text: string; width?: number; turn?: number }) {
  const height = width * 0.68;
  const texture = useCanvasTexture(340, 232, `poster|${text}`, (ctx) => {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 340, 232);
    ctx.lineWidth = 16;
    ctx.strokeStyle = "#4dabf7";
    ctx.strokeRect(8, 8, 324, 216);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "700 118px Andika, Fredoka, sans-serif";
    const letters = [...text];
    const gap = 290 / letters.length;
    const inks = ["#e03131", "#2f9e44", "#7048e8"];
    letters.forEach((letter, i) => {
      ctx.fillStyle = inks[i % inks.length];
      ctx.fillText(letter, 25 + gap * (i + 0.5), 124);
    });
  });
  return (
    <mesh position={at} rotation-y={turn}>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  );
}

/** A sunny window. */
export function SunWindow({ at, width = 2, height = 1.7 }: { at: Vec3; width?: number; height?: number }) {
  const texture = useCanvasTexture(256, 218, "sun-window", (ctx) => {
    const sky = ctx.createLinearGradient(0, 0, 0, 218);
    sky.addColorStop(0, "#74c0fc");
    sky.addColorStop(1, "#d0ebff");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 256, 218);
    ctx.fillStyle = "#ffd43b";
    ctx.beginPath();
    ctx.arc(188, 56, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    for (const [x, y, r] of [[56, 92, 22], [86, 82, 28], [116, 94, 20]]) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#69db7c";
    ctx.beginPath();
    ctx.ellipse(70, 236, 150, 62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#40c057";
    ctx.beginPath();
    ctx.ellipse(220, 240, 130, 56, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(122, 0, 12, 218);
    ctx.fillRect(0, 103, 256, 12);
    ctx.lineWidth = 18;
    ctx.strokeStyle = "#ff922b";
    ctx.strokeRect(9, 9, 238, 200);
  });
  return (
    <mesh position={at}>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  );
}

const RAINBOW = ["#ff6b6b", "#ffa94d", "#ffd43b", "#69db7c", "#4dabf7", "#9775fa"];

export function Rainbow({ at, radius }: { at: Vec3; radius: number }) {
  const band = radius * 0.085;
  return (
    <group position={at}>
      {RAINBOW.map((tint, i) => (
        <mesh key={tint} position={[0, 0, i * 0.002]}>
          <ringGeometry args={[radius - band * (i + 1), radius - band * i, 48, 1, 0, Math.PI]} />
          <meshBasicMaterial color={tint} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

const MAT = ["#ffe3e3", "#fff3bf", "#d3f9d8", "#d0ebff"];

/** A soft play-mat floor of pale coloured squares. */
export function PlayMat({ width, depth, z = 0 }: { width: number; depth: number; z?: number }) {
  const across = Math.round(width / 1.6);
  const down = Math.round(depth / 1.6);
  const texture = useCanvasTexture(across * 64, down * 64, `mat|${across}|${down}`, (ctx) => {
    for (let x = 0; x < across; x++) {
      for (let y = 0; y < down; y++) {
        ctx.fillStyle = MAT[(x + y * 2) % MAT.length];
        ctx.fillRect(x * 64, y * 64, 64, 64);
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#ffffff";
        ctx.strokeRect(x * 64, y * 64, 64, 64);
      }
    }
  });
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, 0.001, z]} receiveShadow>
      <planeGeometry args={[width, depth]} />
      <meshStandardMaterial map={texture} roughness={0.95} />
    </mesh>
  );
}
