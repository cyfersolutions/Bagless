"use client";

import { useEffect, useMemo } from "react";
import { CanvasTexture, SRGBColorSpace } from "three";
import type { Visual } from "@/lib/content";
import { isBright } from "@/lib/look";
import type { Plaque, SignColours } from "@/lib/worlds";

const SHAPE_PATHS = {
  triangle: "M50 8 L94 88 L6 88 Z",
  star: "M50 5 L62 37 L96 39 L69 60 L79 93 L50 74 L21 93 L31 60 L4 39 L38 37 Z",
  heart: "M50 90 C10 64 4 42 10 28 C18 8 42 10 50 30 C58 10 82 8 90 28 C96 42 90 64 50 90 Z",
  circle: "M50 8 A42 42 0 1 1 49.9 8 Z",
  square: "M12 12 H88 V88 H12 Z",
};

/** Signs that name a shape draw the shape itself, big, instead of a small text symbol. */
const SIGN_SHAPES: Record<string, keyof typeof SHAPE_PATHS> = { "●": "circle", "▲": "triangle", "■": "square", "♥": "heart", "★": "star" };

const FONT = "Fredoka, ui-rounded, system-ui, sans-serif";
/** In KG, boards use Andika, which was designed for children who are learning to read. */
const font = (): string => (isBright() ? `Andika, ${FONT}` : FONT);

export function useCanvasTexture(width: number, height: number, key: string, draw: (ctx: CanvasRenderingContext2D) => void) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    draw(canvas.getContext("2d")!);
    const made = new CanvasTexture(canvas);
    made.colorSpace = SRGBColorSpace;
    made.anisotropy = 8;
    return made;
    // `key` describes everything that `draw` paints.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width, height, key]);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

const WOOD: SignColours = { frame: "#4a2f1b", planks: ["#845a37", "#7a5232"], ink: "#ffe6ad", shadow: "#2c1a0d", side: "#3f2817" };

type BoardProps = { text: string; position: [number, number, number]; width?: number; colours?: SignColours };

/** A board showing what a house or stall teaches, in the village's own colours. */
export function WoodBoard({ text, position, width = 1.9, colours = WOOD }: BoardProps) {
  const texture = useCanvasTexture(384, 256, `${text}|${colours.frame}|${colours.ink}|${font()}`, (ctx) => {
    ctx.fillStyle = colours.frame;
    ctx.fillRect(0, 0, 384, 256);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = colours.planks[i % 2];
      ctx.fillRect(14, 14 + i * 57, 356, 55);
    }
    const shapes = Array.from(text).map((letter) => SIGN_SHAPES[letter]);
    if (shapes.length > 0 && shapes.every(Boolean)) {
      const size = shapes.length === 1 ? 175 : shapes.length === 2 ? 150 : 110;
      const gap = size * 0.16;
      const left = 192 - (shapes.length * size + (shapes.length - 1) * gap) / 2;
      shapes.forEach((shape, i) => {
        const path = new Path2D(SHAPE_PATHS[shape]);
        for (const [shift, fill] of [[4, colours.shadow], [0, colours.ink]] as const) {
          ctx.save();
          ctx.translate(left + i * (size + gap) + shift, 134 - size / 2 + shift);
          ctx.scale(size / 100, size / 100);
          ctx.fillStyle = fill;
          ctx.fill(path);
          ctx.restore();
        }
      });
      return;
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    // In KG the writing fills the whole board.
    let size = isBright() ? 225 : text.length > 2 ? 140 : 180;
    ctx.font = `700 ${size}px ${font()}`;
    // Longer writing such as "ABC" is made smaller to fit, not squeezed flat.
    const wide = ctx.measureText(text).width;
    if (wide > 340) {
      size = Math.floor((size * 340) / wide);
      ctx.font = `700 ${size}px ${font()}`;
    }
    ctx.fillStyle = colours.shadow;
    ctx.fillText(text, 196, 140, 350);
    ctx.fillStyle = colours.ink;
    ctx.fillText(text, 192, 134, 350);
  });
  return (
    <group position={position}>
      <mesh position={[0, 0, -0.06]} castShadow>
        <boxGeometry args={[width, (width * 2) / 3, 0.1]} />
        <meshStandardMaterial color={colours.side} roughness={1} />
      </mesh>
      <mesh>
        <planeGeometry args={[width * 0.97, (width * 2) / 3 - 0.05]} />
        <meshStandardMaterial map={texture} roughness={0.9} />
      </mesh>
    </group>
  );
}

const FLOOR_COLS = 8;
const FLOOR_ROWS = 6;
const TILE = 128;

type FloorProps = { width: number; depth: number; position: [number, number, number] };

/** A clean off-white room floor with very faint tile lines, so the lesson cards stand out. */
export function PlainFloor({ width, depth, position }: FloorProps) {
  const texture = useCanvasTexture(TILE * FLOOR_COLS, TILE * FLOOR_ROWS, "plain-floor", (ctx) => {
    for (let row = 0; row < FLOOR_ROWS; row++) {
      for (let col = 0; col < FLOOR_COLS; col++) {
        ctx.fillStyle = (row + col) % 2 ? "#f1ebde" : "#f7f2e8";
        ctx.fillRect(col * TILE, row * TILE, TILE, TILE);
        ctx.strokeStyle = "#e6dfce";
        ctx.lineWidth = 4;
        ctx.strokeRect(col * TILE + 2, row * TILE + 2, TILE - 4, TILE - 4);
      }
    }
  });
  return (
    <mesh position={position} rotation-x={-Math.PI / 2} receiveShadow>
      <planeGeometry args={[width, depth]} />
      <meshStandardMaterial map={texture} roughness={0.95} polygonOffset polygonOffsetFactor={-2} />
    </mesh>
  );
}

/** Splits long writing over two lines, as evenly as the spaces allow. */
function lines(text: string): string[] {
  // Dots for counting go in short rows, so they stay big.
  if (/^●{4,}$/.test(text)) return [text.slice(0, Math.ceil(text.length / 2)), text.slice(Math.ceil(text.length / 2))];
  const words = text.split(" ");
  if (text.length <= 8 || words.length < 2) return [text];
  const split = words.map((_, i) => [words.slice(0, i).join(" "), words.slice(i).join(" ")]).slice(1);
  return split.reduce((best, next) => (Math.max(next[0].length, next[1].length) < Math.max(best[0].length, best[1].length) ? next : best));
}

/** A standing card with a word or a short phrase, as big as will fit. */
export function WordCard({ text, width, big }: { text: string; width: number; /** Square, with the writing as large as it can be. */ big?: boolean }) {
  const height = big ? width : Math.max(0.65, Math.min(1.1, width * 0.58));
  const pixels = Math.round((384 * height) / width);
  const texture = useCanvasTexture(384, pixels, `${text}|${pixels}|${big}|${font()}`, (ctx) => {
    ctx.fillStyle = "#8a5a32";
    ctx.fillRect(0, 0, 384, pixels);
    ctx.fillStyle = "#fff3d4";
    ctx.fillRect(14, 14, 356, pixels - 28);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#3d2410";
    const rows = lines(text);
    let size = Math.floor((pixels - (big ? 12 : 40)) / (rows.length * (big ? 0.98 : 1.12)));
    ctx.font = `700 ${size}px ${font()}`;
    const widest = Math.max(...rows.map((row) => ctx.measureText(row).width));
    const room = big ? 346 : 330;
    if (widest > room) size = Math.floor((size * room) / widest);
    ctx.font = `700 ${size}px ${font()}`;
    rows.forEach((row, i) => ctx.fillText(row, 192, pixels / 2 + (i - (rows.length - 1) / 2) * size * 1.08 + size * 0.06));
  });
  return (
    <group position={[0, height / 2 + 0.04, 0]} rotation-x={-0.28}>
      <mesh position={[0, 0, -0.06]} castShadow>
        <boxGeometry args={[width, height, 0.1]} />
        <meshStandardMaterial color="#5d3b1f" roughness={1} />
      </mesh>
      <mesh>
        <planeGeometry args={[width * 0.97, height - 0.04]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** A coin with its value on top, tipped towards the child. */
export function Coin({ value }: { value: number }) {
  const [metal, edge] = value >= 20 ? ["#f2c94c", "#a97c12"] : value >= 5 ? ["#d7dde4", "#7c8794"] : ["#e0a266", "#8a5223"];
  const texture = useCanvasTexture(256, 256, `coin|${value}`, (ctx) => {
    ctx.fillStyle = metal;
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = edge;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(128, 128, 104, 0, Math.PI * 2);
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#33210e";
    ctx.font = `700 ${value > 9 ? 124 : 150}px ${font()}`;
    ctx.fillText(String(value), 128, 138);
  });
  const radius = value >= 20 ? 0.46 : value >= 5 ? 0.42 : 0.37;
  return (
    <group position={[0, radius * 0.5 + 0.08, 0]} rotation-x={0.5}>
      <mesh castShadow>
        <cylinderGeometry args={[radius, radius, 0.12, 32]} />
        <meshStandardMaterial color={edge} metalness={0.3} roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.062, 0]} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[radius * 0.97, 32]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** Lettering laid onto a signboard that is part of a model, in the model's units. */
export function SignPlane({ text, at, size }: Plaque) {
  const width = 512;
  const height = Math.round((width * size[1]) / size[0]);
  const texture = useCanvasTexture(width, height, text, (ctx) => {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `700 ${Math.floor(height * 0.68)}px ${font()}`;
    ctx.fillStyle = "#5a3418";
    ctx.fillText(text, width / 2, height * 0.54, width * 0.94);
  });
  return (
    <mesh position={at}>
      <planeGeometry args={size} />
      <meshBasicMaterial map={texture} transparent toneMapped={false} />
    </mesh>
  );
}

/** The picture standing beside a lesson. It always faces the child. */
export function PictureSprite({ visual, size }: { visual: Visual; size: number }) {
  const texture = useCanvasTexture(256, 256, JSON.stringify(visual), (ctx) => {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    if (visual.kind === "shape") {
      ctx.scale(2.56, 2.56);
      const path = new Path2D(SHAPE_PATHS[visual.shape]);
      ctx.fillStyle = visual.color;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 5;
      ctx.lineJoin = "round";
      ctx.stroke(path);
      ctx.fill(path);
    } else if (visual.kind === "text") {
      ctx.font = `700 64px ${font()}`;
      ctx.fillStyle = "#432b15";
      ctx.fillText(visual.text, 128, 128, 240);
    } else if (visual.kind === "glyph") {
      ctx.font = `700 190px ${font()}`;
      ctx.lineWidth = 18;
      ctx.strokeStyle = "#ffffff";
      ctx.strokeText(visual.text, 128, 140);
      ctx.fillStyle = "#7a3b12";
      ctx.fillText(visual.text, 128, 140);
    } else {
      const count = visual.count ?? 1;
      const columns = Math.ceil(Math.sqrt(count));
      const rows = Math.ceil(count / columns);
      const cell = 240 / columns;
      ctx.font = `${Math.floor(cell * (count === 1 ? 0.82 : 0.86))}px serif`;
      for (let i = 0; i < count; i++) {
        ctx.fillText(visual.emoji, 8 + cell * ((i % columns) + 0.5), 128 + (Math.floor(i / columns) - (rows - 1) / 2) * cell);
      }
    }
  });
  return (
    <sprite scale={[size, size, 1]}>
      <spriteMaterial map={texture} transparent alphaTest={0.05} toneMapped={false} />
    </sprite>
  );
}
