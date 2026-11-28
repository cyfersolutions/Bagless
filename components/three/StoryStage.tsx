"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { MathUtils, type Group } from "three";
import type { Buddy } from "@/lib/content";
import { getWorld, isBright } from "@/lib/look";
import { Buddy3D } from "./Buddy3D";
import { Clouds } from "./Clouds";
import { Fit } from "./Fit";
import { Safe, type Clip } from "./Model";

type Props = {
  buddy: Buddy;
  /** The story page. The buddy greets the first and last pages with a wave. */
  page: number;
  pages: number;
  talking: boolean;
};

/** The buddy's own little stage, where they tell the story. */
export default function StoryStage({ buddy, page, pages, talking }: Props) {
  const world = getWorld(buddy.id);
  return (
    <Canvas shadows="percentage" dpr={[1, 1.5]} camera={{ fov: 32, position: [0, 2.4, 8] }} onCreated={({ camera }) => camera.lookAt(0, 1.25, 0)}>
      <color attach="background" args={[world.sky]} />
      <hemisphereLight args={["#ffffff", "#9fbf88", isBright() ? 1.5 : 1.2]} />
      <directionalLight position={[4, 8, 6]} intensity={1.4} color="#fff3df" castShadow shadow-mapSize={[1024, 1024]} />
      {isBright() && !world.stars && (
        <group position={[0, -8, 12]} scale={0.8}>
          <Clouds />
        </group>
      )}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[60, 40]} />
        <meshStandardMaterial color={world.ground.base} roughness={1} />
      </mesh>
      {[-6.2, 6.2].map((x, i) => (
        <Fit key={`${world.id}${x}`} model={{ ...world.nearTrees.models[i], h: 3.2 }} position={[x, 0, -5]} />
      ))}
      <Safe>
        <Teller buddy={buddy} page={page} pages={pages} talking={talking} />
      </Safe>
    </Canvas>
  );
}

function Teller({ buddy, page, pages, talking }: Props) {
  const ref = useRef<Group>(null);
  const arrived = useRef(false);
  const walk = useRef<Group>(null);
  const greeting = page === 0 || page === pages - 1;
  const clip: Clip = greeting && talking ? "happy" : "idle";

  useFrame(({ clock, size }, dt) => {
    const g = ref.current;
    if (!g) return;
    // The picture takes the right of the screen, so the buddy stands to the left of it.
    const spot = size.width / size.height < 0.9 ? 0 : -2.4;
    g.position.x = MathUtils.damp(g.position.x, spot, 3, Math.min(dt, 0.05));
    arrived.current = Math.abs(g.position.x - spot) < 0.12;
    // A little bounce shows who is talking.
    g.position.y = talking && arrived.current ? Math.abs(Math.sin(clock.elapsedTime * 5)) * 0.06 : 0;
    g.rotation.y = arrived.current ? 0.25 : Math.sign(spot - g.position.x) * 1.4;
  });

  return (
    <group ref={ref} position={[-7, 0, 0.6]}>
      <group ref={walk}>
        <Buddy3D key={`${clip}-${page}`} buddy={buddy} clip={clip} />
      </group>
    </group>
  );
}
