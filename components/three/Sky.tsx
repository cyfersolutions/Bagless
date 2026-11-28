"use client";

import { Stars } from "@react-three/drei";
import { isBright } from "@/lib/look";
import type { World } from "@/lib/worlds";
import { Clouds } from "./Clouds";
import { Fit } from "./Fit";

/** The village's sky: colour, haze, soft light and, in space, stars and planets. */
export function Sky({ world, fog }: { world: World; fog: [near: number, far: number] }) {
  return (
    <>
      <color attach="background" args={[world.sky]} />
      <fog attach="fog" args={[world.sky, ...fog]} />
      <hemisphereLight args={[world.light.sky, world.light.ground, world.light.fill]} />
      {isBright() && !world.stars && <Clouds />}
      {world.stars && <Stars radius={110} depth={30} count={1800} factor={5} saturation={0} fade speed={0.6} />}
      {world.floating?.map((planet) => <Fit key={planet.src} model={{ src: planet.src, h: planet.size }} position={planet.at} />)}
    </>
  );
}
