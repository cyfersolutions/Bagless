"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { MathUtils, type DirectionalLight, type Group } from "three";
import type { Buddy } from "@/lib/content";
import type { Setting } from "@/lib/activities/engine";
import type { GameView, Hero } from "@/lib/games/engine";
import { getWorld } from "@/lib/look";
import { Backdrop, Placed } from "./ActivityScene";
import { Buddy3D } from "./Buddy3D";
import { HeroRing } from "./HeroMarker";
import { LabelStage } from "./Label";
import { Safe } from "./Model";
import { Sky } from "./Sky";

/** Draws a game: the things in it, and the buddy the child is steering. */
export default function GameScene({ view, setting, buddy, onTap }: { view: GameView; setting: Setting; buddy: Buddy; onTap: (command: string) => void }) {
  const world = getWorld(buddy.id);
  return (
    <LabelStage>
      <Canvas shadows="percentage" dpr={[1, 1.6]} camera={{ fov: 34, position: [view.focus, 6, 16] }}>
        <Sky world={world} fog={[34, 80]} />
        <hemisphereLight args={["#ffffff", "#8f9a70", 0.55]} />
        <Sunlight focus={view.focus} colour={world.light.sun} strength={world.light.strength} />
        <GameCamera view={view} />
        <Backdrop world={world} setting={setting} />
        {view.things.map((thing) => (
          <Placed key={thing.id} thing={thing} onTap={onTap} />
        ))}
        <Safe>
          <Player hero={view.hero} buddy={buddy} />
        </Safe>
      </Canvas>
    </LabelStage>
  );
}

function GameCamera({ view }: { view: GameView }) {
  const x = useRef(view.focus);
  useFrame(({ camera, size }, delta) => {
    const aspect = size.width / size.height;
    const distance = MathUtils.clamp(view.width / (0.611 * aspect), 11, 38);
    x.current = MathUtils.damp(x.current, view.focus, 6, Math.min(delta, 0.05));
    camera.position.set(x.current, view.lookAt + distance * 0.3, distance * 0.955);
    camera.lookAt(x.current, view.lookAt, 0);
  });
  return null;
}

/** The sun travels with the camera, so shadows carry on along a long path. */
function Sunlight({ focus, colour, strength }: { focus: number; colour: string; strength: number }) {
  const ref = useRef<DirectionalLight>(null);
  useFrame(() => {
    const light = ref.current;
    if (!light) return;
    light.position.set(focus + 6, 12, 9);
    light.target.position.set(focus, 0, 0);
    light.target.updateMatrixWorld();
  });
  return <directionalLight ref={ref} color={colour} intensity={strength} castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-11} shadow-camera-right={11} shadow-camera-top={9} shadow-camera-bottom={-9} shadow-bias={-0.0004} shadow-normalBias={0.02} />;
}

function Player({ hero, buddy }: { hero: Hero; buddy: Buddy }) {
  const ref = useRef<Group>(null);
  const body = useRef<Group>(null);
  const placed = useRef(false);
  const ring = useRef<Group>(null);
  useFrame((_, delta) => {
    const g = ref.current;
    if (!g || !body.current) return;
    const dt = Math.min(delta, 0.05);
    if (!placed.current) {
      g.position.set(hero.x, hero.y, hero.z);
      placed.current = true;
    }
    g.position.set(MathUtils.damp(g.position.x, hero.x, 25, dt), MathUtils.damp(g.position.y, hero.y, 25, dt), hero.z);
    // The ring stays on the ground during a jump.
    if (ring.current) ring.current.position.y = hero.clip === "jump" ? -g.position.y : 0;
    const swing = Math.atan2(Math.sin(hero.turn - body.current.rotation.y), Math.cos(hero.turn - body.current.rotation.y));
    body.current.rotation.y += swing * Math.min(1, dt * 14);
  });
  return (
    <group ref={ref}>
      <group ref={ring}>
        <HeroRing />
      </group>
      <group ref={body}>
        <Buddy3D buddy={buddy} clip={hero.clip} />
      </group>
    </group>
  );
}
