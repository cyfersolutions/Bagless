"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import type { Group } from "three";
import type { Look } from "@/lib/content";
import { isBright } from "@/lib/look";
import { nature } from "@/lib/models";
import { SLOTS, type Feature, type Layer, type World } from "@/lib/worlds";
import { Fit } from "./Fit";
import { END_Z, RIVER_Z, SPOTS, START_Z, noise, pathX } from "./layout";
import { Kit, Scattered, type Placement } from "./Model";
import { Ambient, Tree } from "./Scenery";

/** Keeps scenery off the path, the buildings, their gardens and the river. */
const isClear = (x: number, z: number, fromPath: number) =>
  Math.abs(x - pathX(z)) > fromPath &&
  Math.abs(z - RIVER_Z) > 3 &&
  SPOTS.every(([hx, hz]) => Math.abs(x - hx) > 6.6 || z < hz - 3.2 || z > hz + 13);

/** Scatters copies of several models on both sides of the path, the same every visit. */
export function scatter({ srcs, count, seed, near, spread, size }: Layer) {
  const groups: Placement[][] = srcs.map(() => []);
  for (let i = 0; i < count; i++) {
    const z = START_Z + 12 - noise(i * 3.7 + seed) * (START_Z + 12 - END_Z + 4);
    const side = noise(i + seed + 5) > 0.5 ? 1 : -1;
    const x = pathX(z) + side * (near + noise(i + seed + 1) * spread);
    if (!isClear(x, z, near - 0.05)) continue;
    groups[i % srcs.length].push({
      x,
      z,
      turn: noise(i + seed + 2) * Math.PI * 2,
      scale: size[0] + noise(i + seed + 3) * (size[1] - size[0]),
    });
  }
  return srcs.map((src, i) => ({ src, items: groups[i] }));
}

/** Flat stones pressed into the road. */
const PAVING: Placement[] = Array.from({ length: 190 }, (_, i) => {
  const z = START_Z + 14 - noise(i + 901) * (START_Z + 14 - END_Z);
  return { x: pathX(z) + (noise(i + 902) - 0.5) * 2.4, y: 0.045, z, turn: noise(i + 903) * 6, scale: 1.1 + noise(i + 904) * 1.1 };
}).filter((s) => Math.abs(s.z - RIVER_Z) > 2.8);

const FENCES: Placement[] = Array.from({ length: 48 }, (_, i) => {
  const z = START_Z + 8 - i * 1.9;
  const side = Math.floor(i / 5) % 2 ? 1 : -1;
  return { x: pathX(z) + side * 2.55, z, turn: Math.PI / 2 + Math.atan(Math.cos(z * 0.13) * 0.34), scale: 1.8 };
}).filter((f) => isClear(f.x, f.z, 2.4));

const layer = (srcs: string[], count: number, seed: number, near: number, spread: number, size: [number, number]): Layer => ({ srcs, count, seed, near, spread, size });

const LANTERNS = [7, -8, -18, -27, -39, -54].map((z, i) => ({ z, x: pathX(z) + (i % 2 ? -2.35 : 2.35) }));

const cliffsOf = (size: number): Placement[] =>
  Array.from({ length: 22 }, (_, i) => ({
    x: -52 + i * 5,
    z: END_Z - 9 - noise(i + 31) * 3,
    turn: Math.floor(noise(i + 32) * 4) * (Math.PI / 2),
    scale: size + noise(i + 33) * size * 0.5,
  }));

const FIELDS: Placement[] = [-1, 1].flatMap((side) =>
  Array.from({ length: 40 }, (_, i) => ({
    x: pathX(side < 0 ? -15 : -47) + side * (5 + (i % 8) * 0.7),
    z: (side < 0 ? -15 : -47) - 1 + Math.floor(i / 8) * 0.8,
    turn: i,
    scale: 1.7,
  })),
);

const LILIES: Placement[] = Array.from({ length: 22 }, (_, i) => ({
  x: -26 + i * 2.5 + noise(i + 71) * 1.4,
  y: 0.1,
  z: RIVER_Z + (noise(i + 72) - 0.5) * 2.4,
  turn: i,
  scale: 1.5 + noise(i + 73),
})).filter((l) => Math.abs(l.x - pathX(RIVER_Z)) > 3);

function River({ water, ripple }: { water: string; ripple: string }) {
  const ripples = useRef<Group>(null);
  useFrame((_, dt) => {
    ripples.current?.children.forEach((r) => {
      r.position.x += dt * 1.2;
      if (r.position.x > 40) r.position.x -= 80;
    });
  });
  return (
    <group position={[0, 0, RIVER_Z]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.07, 0]} receiveShadow>
        <planeGeometry args={[90, 3.8]} />
        <meshStandardMaterial color={water} roughness={0.18} metalness={0.15} />
      </mesh>
      <group ref={ripples}>
        {Array.from({ length: 30 }, (_, i) => (
          <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[-40 + i * 2.7, 0.085, ((i * 7) % 5) * 0.6 - 1.2]}>
            <planeGeometry args={[0.9, 0.05]} />
            <meshBasicMaterial color={ripple} transparent opacity={0.45} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** Something standing in the village that hops and speaks when tapped. */
export function Landmark({ feature, position }: { feature: Feature; position: [number, number, number] }) {
  const height = feature.model.h ?? (feature.model.w ?? 2) * 0.7;
  return (
    <group position={position}>
      <Ambient say={feature.say ?? ""} sound={feature.sound} bubbleAt={height + 0.8}>
        <Fit model={feature.model} turn={feature.turn} />
      </Ambient>
    </group>
  );
}

/** The land around the path, planted for the buddy's own village. */
export function Countryside({ world, look }: { world: World; look: Look }) {
  const { density } = look;
  const layers = useMemo(() => world.layers.map((l) => ({ ...l, groups: scatter({ ...l, count: Math.round(l.count * density) }) })), [world, density]);
  const nearby = useMemo(
    () =>
      scatter(layer(world.nearTrees.models.map((m) => m.src), Math.round(60 * Math.max(density, 0.28)), 1201, 8.5, 5, [0.75, 1.15])).map((group, i) => ({
        model: world.nearTrees.models[i],
        items: group.items,
      })),
    [world, density],
  );
  const cliffs = useMemo(() => cliffsOf(world.cliffs.size), [world]);
  const cliffTrees = useMemo(() => {
    const { tree } = world.cliffs;
    return tree ? cliffs.map((c, i) => ({ x: c.x + noise(i) * 2, y: c.scale * (world.cliffs.byHeight ? 0.8 : 0.95), z: c.z - 0.5, turn: i, scale: tree.size + noise(i + 9) })) : [];
  }, [world, cliffs]);
  const banks: Placement[] = Array.from({ length: 52 }, (_, i) => ({
    x: -39 + Math.floor(i / 2) * 3,
    z: RIVER_Z + (i % 2 ? 2.15 : -2.15),
    turn: i * 1.7,
    // Space rocks are measured by height; kit stones by scale.
    scale: (world.cliffs.byHeight ? 0.35 : 0.9) + noise(i + 41) * (world.cliffs.byHeight ? 0.35 : 0.8),
  })).filter((r) => Math.abs(r.x - pathX(RIVER_Z)) > 2.8);
  const { river } = world;
  // The KG look leaves out the rough rocks and cliffs.
  const smooth = isBright();

  return (
    <>
      {layers.flatMap((l, i) =>
        l.groups.map((g) => (
          <Scattered key={`${world.id}-${density}-${i}-${g.src}`} src={g.src} items={g.items} byHeight={l.byHeight} shadows={l.shadows ?? true} />
        )),
      )}
      {nearby.flatMap(({ model, items }) =>
        items.map((t) => <Tree key={`${world.id}${model.src}${t.x}`} model={{ ...model, h: (model.h ?? 3) * t.scale }} say={world.nearTrees.say} position={[t.x, 0, t.z]} turn={t.turn} />),
      )}
      {world.paving && <Scattered src={nature("path_stone")} items={PAVING} shadows={false} />}
      {world.fence && <Scattered key={`${world.id}-fence`} src={world.fence} items={FENCES} />}

      <River water={river.water} ripple={river.ripple} />
      {!smooth && <Scattered key={`${world.id}-banks`} src={river.bank} items={banks} byHeight={world.cliffs.byHeight} />}
      {river.lilies && <Scattered src={nature("lily_large")} items={LILIES} shadows={false} />}
      <Kit src={river.bridge} position={[pathX(RIVER_Z), 0.05, RIVER_Z]} turn={Math.PI / 2} scale={[4.6, 2.2, 3.6]} />

      {LANTERNS.map((l) => (
        <group key={l.z} position={[l.x, 0, l.z]}>
          <Ambient say="A lamp, to light the way!" bubbleAt={3.4}>
            <Fit model={world.lamp} />
          </Ambient>
        </group>
      ))}
      {world.landmarks.slice(0, look.landmarks).map((feature) => {
        const [dx, z] = SLOTS[feature.slot];
        return <Landmark key={`${world.id}-${feature.slot}`} feature={feature} position={[pathX(z) + dx, 0, z]} />;
      })}
      {/* Fields beside the second and fourth houses */}
      {look.extras && world.fields && <Scattered key={`${world.id}-fields`} src={world.fields} items={FIELDS} />}

      {/* The far edge at the end of the road */}
      {!smooth && <Scattered key={`${world.id}-cliffs`} src={world.cliffs.rock} items={cliffs} byHeight={world.cliffs.byHeight} />}
      {!smooth && world.cliffs.tree && (
        <Scattered key={`${world.id}-clifftrees`} src={world.cliffs.tree.src} items={cliffTrees} byHeight={world.cliffs.byHeight} />
      )}
    </>
  );
}
