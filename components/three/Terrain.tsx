"use client";

import type { ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { BufferGeometry, CanvasTexture, Float32BufferAttribute, RepeatWrapping, SRGBColorSpace, TextureLoader, type Texture } from "three";
import { useAsset } from "@/lib/assets";
import { isBright } from "@/lib/look";
import type { World } from "@/lib/worlds";
import { END_Z, SPOTS, START_Z, noise, pathX } from "./layout";

/** A speckled ground texture, used until a photo texture is added. */
function paintTexture(base: string, specks: string[]) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) {
    ctx.fillStyle = specks[i % specks.length];
    ctx.globalAlpha = 0.25 + noise(i + 3) * 0.5;
    ctx.beginPath();
    ctx.ellipse(noise(i) * 256, noise(i + 1) * 256, 1 + noise(i + 2) * 3, 1 + noise(i + 4) * 2, noise(i + 5) * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  return new CanvasTexture(canvas);
}

/** public/assets/textures/<name>.jpg when present, else a painted one. */
function useGroundTexture(name: string, repeat: [number, number], base: string, specks: string[]): Texture {
  const found = useAsset()(`assets/textures/${name}.jpg`);
  // Photo textures would spoil the smooth KG look.
  const url = isBright() ? undefined : found;
  const key = `${repeat}|${base}|${specks}`;
  const texture = useMemo(() => {
    const [x, y, from, ...marks] = key.split(/[|,]/);
    const made: Texture = url ? new TextureLoader().load(url) : paintTexture(from, marks);
    made.wrapS = made.wrapT = RepeatWrapping;
    made.repeat.set(Number(x), Number(y));
    made.colorSpace = SRGBColorSpace;
    made.anisotropy = 8;
    return made;
  }, [url, key]);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

/** A flat strip that follows the path's curve. */
function ribbon(width: number, y: number) {
  const positions: number[] = [];
  const uvs: number[] = [];
  const index: number[] = [];
  const steps = 180;
  const from = START_Z + 18;
  const to = END_Z - 4;
  for (let i = 0; i <= steps; i++) {
    const z = from + ((to - from) * i) / steps;
    const half = (width / 2) * (1 + Math.sin(z * 1.7) * 0.07);
    positions.push(pathX(z) - half, y, z, pathX(z) + half, y, z);
    uvs.push(0, z / width, 1, z / width);
    if (i < steps) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** The flat earth under the village: ground, a curving road and a front yard for each of the `yards` houses. */
export function Terrain({ world, yards = SPOTS.length, onTap }: { world: World; yards?: number; onTap?: (e: ThreeEvent<MouseEvent>) => void }) {
  const { ground, id } = world;
  const grass = useGroundTexture(`${id}-ground`, [52, 52], ground.base, ground.specks);
  const dirt = useGroundTexture(`${id}-path`, [1, 1], ground.road.base, ground.road.specks);
  const edge = useMemo(() => ribbon(4.3, 0.015), []);
  const road = useMemo(() => ribbon(3.2, 0.03), []);

  return (
    <group onClick={onTap}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -30]} receiveShadow>
        <planeGeometry args={[160, 160]} />
        <meshStandardMaterial map={grass} roughness={1} />
      </mesh>
      <mesh geometry={edge} receiveShadow>
        <meshStandardMaterial color={ground.verge} roughness={1} />
      </mesh>
      <mesh geometry={road} receiveShadow>
        <meshStandardMaterial map={dirt} roughness={1} />
      </mesh>
      {SPOTS.slice(0, yards).map(([x, z]) => (
        <mesh key={z} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.02, z + 2.8]} scale={[3.4, 2.1, 1]} receiveShadow>
          <circleGeometry args={[1, 40]} />
          <meshStandardMaterial map={dirt} color={ground.yard} roughness={1} />
        </mesh>
      ))}
    </group>
  );
}
