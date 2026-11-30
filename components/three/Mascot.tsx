"use client";

// A letter, number or shape that has come to life: it has depth, eyes that
// blink, a mouth that follows the voice, and arms and legs.

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { CanvasTexture, Color, MathUtils, SRGBColorSpace, type Group, type Mesh } from "three";
import { mouthOpen } from "@/lib/audio";
import { bodyOf, type Body } from "@/lib/mascot";

export type Move = "idle" | "jump" | "wave" | "spin" | "talk";

const PIXELS = 384;
const GRID = 96;
const FONT = "Andika, Fredoka, ui-rounded, system-ui, sans-serif";
const SHAPES: Record<string, string | null> = {
  "●": "M50 8 A42 42 0 1 1 49.9 8 Z",
  "■": "M12 12 H88 V88 H12 Z",
  "▲": "M50 8 L94 88 L6 88 Z",
  "★": "M50 5 L62 37 L96 39 L69 60 L79 93 L50 74 L21 93 L31 60 L4 39 L38 37 Z",
  "♥": "M50 90 C10 64 4 42 10 28 C18 8 42 10 50 30 C58 10 82 8 90 28 C96 42 90 64 50 90 Z",
};

/** Draws the character's shape, fattened so there is room for a face. */
function paint(text: string, fill: string, edge: string) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = PIXELS;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.fillStyle = fill;
  ctx.strokeStyle = edge;
  ctx.lineJoin = "round";
  const shape = SHAPES[text];
  if (shape) {
    const path = new Path2D(shape);
    ctx.scale(PIXELS / 100, PIXELS / 100);
    ctx.lineWidth = 3;
    ctx.stroke(path);
    ctx.fill(path);
    return canvas;
  }
  let size = PIXELS * 0.8;
  const measure = () => {
    ctx.font = `700 ${size}px ${FONT}`;
    return ctx.measureText(text);
  };
  let box = measure();
  while (size > 40 && (box.actualBoundingBoxLeft + box.actualBoundingBoxRight > PIXELS * 0.86 || box.actualBoundingBoxAscent + box.actualBoundingBoxDescent > PIXELS * 0.82)) {
    size -= 6;
    box = measure();
  }
  const x = PIXELS / 2 - (box.actualBoundingBoxRight - box.actualBoundingBoxLeft) / 2;
  const y = PIXELS / 2 + (box.actualBoundingBoxAscent - box.actualBoundingBoxDescent) / 2;
  ctx.lineWidth = size * 0.1;
  ctx.strokeText(text, x, y);
  ctx.lineWidth = size * 0.065;
  ctx.strokeStyle = fill;
  ctx.strokeText(text, x, y);
  ctx.fillText(text, x, y);
  return canvas;
}

function textureOf(canvas: HTMLCanvasElement) {
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function bodyFrom(canvas: HTMLCanvasElement): Body {
  const small = document.createElement("canvas");
  small.width = small.height = GRID;
  const ctx = small.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(canvas, 0, 0, GRID, GRID);
  const pixels = ctx.getImageData(0, 0, GRID, GRID).data;
  return bodyOf({ width: GRID, height: GRID, ink: Array.from({ length: GRID * GRID }, (_, i) => pixels[i * 4 + 3] > 110) });
}

const DARK = "#232050";
const LAYERS = 11;
const LEG = 0.17;

type Props = {
  text: string;
  colour: string;
  /** From the soles of its feet to the top of the letter. */
  height: number;
  move?: Move;
  /** True while this character is the one speaking. */
  talking?: boolean;
};

export function Mascot({ text, colour, height, move = "idle", talking }: Props) {
  const { front, side, body } = useMemo(() => {
    const deep = `#${new Color(colour).multiplyScalar(0.55).getHexString()}`;
    const face = paint(text, colour, "#ffffff");
    return { front: textureOf(face), side: textureOf(paint(text, deep, deep)), body: bodyFrom(face) };
  }, [text, colour]);
  useEffect(
    () => () => {
      front.dispose();
      side.dispose();
    },
    [front, side],
  );

  // The whole drawing's width, chosen so the character comes out at the asked height.
  const S = height / (body.box.bottom - body.box.top + LEG);
  const legLength = LEG * S;
  const centre = (body.box.left + body.box.right) / 2;
  const at = ([u, v]: [number, number]): [number, number] => [(u - centre) * S, legLength + (body.box.bottom - v) * S];
  const depth = S * 0.13;
  const face = depth / 2;
  const eye = body.eye * S;

  const whole = useRef<Group>(null);
  const arms = useRef<(Group | null)[]>([]);
  const eyes = useRef<(Group | null)[]>([]);
  const mouth = useRef<Mesh>(null);
  const spun = useRef(1);

  // A change of shape, as from A to a, comes with a twirl.
  useEffect(() => {
    spun.current = 0;
  }, [text]);

  useFrame(({ clock }, delta) => {
    const g = whole.current;
    if (!g) return;
    const dt = Math.min(delta, 0.05);
    const t = clock.elapsedTime;
    spun.current = Math.min(1, spun.current + dt * 1.4);
    const hop = move === "jump" ? Math.abs(Math.sin(t * 5)) * S * 0.12 : Math.abs(Math.sin(t * 2.1)) * S * 0.015;
    g.position.y = hop;
    g.rotation.y = (1 - Math.pow(1 - spun.current, 3)) * Math.PI * 2 + Math.sin(t * 1.3) * 0.12;
    g.rotation.z = move === "talk" || talking ? Math.sin(t * 3.4) * 0.05 : Math.sin(t * 1.7) * 0.02;
    arms.current.forEach((arm, i) => {
      if (!arm) return;
      const way = i === 0 ? -1 : 1;
      // Both arms swing gently. To wave, one goes up and flaps.
      let lift = -0.5 + Math.sin(t * 2.4 + i * 2) * 0.12;
      if (move === "wave" && i === 1) lift = 0.9 + Math.sin(t * 11) * 0.35;
      if (move === "jump") lift = 0.7 + Math.sin(t * 5 + i) * 0.2;
      if (move === "talk" && talking) lift = -0.15 + Math.sin(t * 4 + i * 3) * 0.45;
      arm.rotation.z = MathUtils.damp(arm.rotation.z, way * lift, 14, dt);
    });
    const blink = (t % 3.6) < 0.13 ? 0.12 : 1;
    eyes.current.forEach((e) => e?.scale.setY(blink));
    if (mouth.current) {
      const open = talking ? mouthOpen() : 0;
      mouth.current.scale.y = MathUtils.damp(mouth.current.scale.y, 0.35 + open * 0.95, 30, dt);
    }
  });

  const middle: [number, number] = [0.5, 0.5];
  const [px, py] = at(middle);
  const half = (body.mouthWidth * S) / 2;

  return (
    <group ref={whole}>
      {/* Many thin slices, one behind another, give the letter its thickness. */}
      {Array.from({ length: LAYERS }, (_, i) => (
        <mesh key={i} position={[px, py, -face + (depth * i) / (LAYERS - 1)]} castShadow={i === 0}>
          <planeGeometry args={[S, S]} />
          <meshBasicMaterial map={i === LAYERS - 1 ? front : side} alphaTest={0.5} toneMapped={false} />
        </mesh>
      ))}

      {body.eyes.map((spot, i) => {
        const [x, y] = at(spot);
        return (
          <group key={i} position={[x, y, face + eye * 0.25]} ref={(node) => void (eyes.current[i] = node)}>
            <mesh scale={[1, 1.12, 0.55]}>
              <sphereGeometry args={[eye, 20, 16]} />
              <meshStandardMaterial color="#ffffff" roughness={0.4} />
            </mesh>
            <mesh position={[0, -eye * 0.08, eye * 0.52]} scale={[1, 1.1, 0.5]}>
              <sphereGeometry args={[eye * 0.55, 16, 12]} />
              <meshBasicMaterial color="#14182e" />
            </mesh>
            <mesh position={[eye * 0.2, eye * 0.18, eye * 0.82]}>
              <sphereGeometry args={[eye * 0.15, 8, 8]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
          </group>
        );
      })}

      {/* The mouth hangs from its top edge, so it opens downwards. */}
      <group position={[...at(body.mouth), face + 0.012]}>
        <mesh ref={mouth} scale={[1, 0.35, 1]}>
          <circleGeometry args={[half, 28, Math.PI, Math.PI]} />
          <meshBasicMaterial color="#4a0d1c" />
          <mesh position={[0, -half * 0.68, 0.004]} scale={[1, 0.5, 1]}>
            <circleGeometry args={[half * 0.45, 20]} />
            <meshBasicMaterial color="#ff6f8b" />
          </mesh>
        </mesh>
      </group>

      {body.arms.map((spot, i) => {
        const [x, y] = at(spot);
        const way = i === 0 ? -1 : 1;
        return (
          <group key={i} position={[x - way * S * 0.015, y, 0]} ref={(node) => void (arms.current[i] = node)}>
            <mesh position={[way * S * 0.08, 0, 0]} rotation-z={Math.PI / 2} castShadow>
              <capsuleGeometry args={[S * 0.022, S * 0.14, 4, 10]} />
              <meshStandardMaterial color={DARK} />
            </mesh>
            <mesh position={[way * S * 0.18, 0, 0]} castShadow>
              <sphereGeometry args={[S * 0.045, 16, 12]} />
              <meshStandardMaterial color="#ffffff" roughness={0.5} />
            </mesh>
          </group>
        );
      })}

      {body.legs.map((spot, i) => {
        const [x, y] = at(spot);
        return (
          <group key={i}>
            <mesh position={[x, y / 2 + S * 0.02, 0]} castShadow>
              <cylinderGeometry args={[S * 0.024, S * 0.024, Math.max(0.05, y), 10]} />
              <meshStandardMaterial color={DARK} />
            </mesh>
            <mesh position={[x + (i === 0 ? -1 : 1) * S * 0.02, S * 0.028, S * 0.025]} scale={[1.5, 0.75, 1.9]} castShadow>
              <sphereGeometry args={[S * 0.034, 16, 12]} />
              <meshStandardMaterial color={DARK} roughness={0.6} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
