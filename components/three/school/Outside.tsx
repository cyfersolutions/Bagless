"use client";

// The front of the school, where each visit begins.

import { useRef, useState } from "react";
import { playSound, speak } from "@/lib/audio";
import type { Buddy } from "@/lib/content";
import { getWorld } from "@/lib/look";
import { SCHOOL } from "@/lib/models";
import { classmates } from "@/lib/schoolhouse";
import { SCHOOL_BUS } from "@/lib/worlds";
import { WoodBoard } from "../boards";
import { Fit } from "../Fit";
import { Label } from "../Label";
import type { Point } from "../layout";
import { Actor } from "../Model";
import { Hitbox, Tree, wasDrag } from "../Scenery";
import { Sky } from "../Sky";
import { Walker, type Trip } from "../Walker";
import { RoomCamera } from "./shared";

const DOOR: Point = [0, -2.1];
const straight = (_: Point, to: Point) => [to];

export function Outside({ buddy, onEnter }: { buddy: Buddy; onEnter: () => void }) {
  const world = getWorld(buddy.id);
  const [trip, setTrip] = useState<Trip | null>(null);
  const going = useRef(false);
  const mates = classmates(buddy.id);

  const goIn = () => {
    if (going.current) return;
    going.current = true;
    playSound("tap");
    speak("Let's go to school!");
    setTrip({ id: 1, to: DOOR });
  };

  return (
    <>
      <Sky world={world} fog={[40, 90]} />
      <directionalLight color={world.light.sun} position={[10, 16, 12]} intensity={world.light.strength} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-18} shadow-camera-right={18} shadow-camera-top={14} shadow-camera-bottom={-12} shadow-bias={-0.0004} shadow-normalBias={0.02} />
      <RoomCamera width={16} lookY={3.35} lookZ={0} rise={0.27} nearest={19.5} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, -8]} receiveShadow>
        <planeGeometry args={[120, 90]} />
        <meshStandardMaterial color={world.ground.base} roughness={1} />
      </mesh>
      {/* The path to the front door */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 3]} receiveShadow>
        <planeGeometry args={[3, 12]} />
        <meshStandardMaterial color={world.ground.road.base} roughness={1} />
      </mesh>

      <group
        onClick={(e) => {
          e.stopPropagation();
          if (!wasDrag(e)) goIn();
        }}
      >
        <Fit model={SCHOOL.house} position={[0, 0, -3]} anchor="front" />
        <Hitbox size={5} y={2.5} />
      </group>
      <Label position={[0, 3.1, -2.6]} zIndexRange={[10, 0]}>
        <button type="button" className="door-sign door-sign-main" onClick={goIn}>
          Go to school
        </button>
      </Label>

      <WoodBoard text="SCHOOL" position={[-4.9, 1.9, -0.5]} width={3.2} colours={world.sign} />
      {[-5.9, -3.9].map((x) => (
        <mesh key={x} position={[x, 0.5, -0.62]} castShadow>
          <boxGeometry args={[0.18, 1.1, 0.14]} />
          <meshStandardMaterial color={world.sign.side} />
        </mesh>
      ))}
      <Fit model={SCHOOL_BUS} position={[6.6, 0, -0.8]} turn={-0.35} />
      {[-11, -7.5, 8, 11.5].map((x, i) => (
        <Tree key={`${world.id}${x}`} model={world.nearTrees.models[i % world.nearTrees.models.length]} say={world.nearTrees.say} position={[x, 0, -5 - (i % 2) * 2]} />
      ))}

      {/* Friends arriving for class */}
      {[
        { x: -3.4, z: 2.4, turn: 0.55, clip: "happy" as const },
        { x: 3.6, z: 1.8, turn: -0.65, clip: "idle" as const },
      ].map((friend, i) => (
        <group key={friend.x} position={[friend.x, 0, friend.z]} rotation-y={friend.turn}>
          <Actor src={mates[i]} height={1.55} clip={friend.clip} />
        </group>
      ))}

      <Walker buddy={buddy} start={[0, 3.6]} facing={Math.PI} rest={Math.PI} trip={trip} plan={straight} onArrive={onEnter} onTap={() => {}} />
    </>
  );
}
