"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef, type ReactNode } from "react";
import { MathUtils, type Group } from "three";
import { getWorld } from "@/lib/look";
import type { Buddy, Level, Subject } from "@/lib/content";
import { smallLayers, type SignColours, type World } from "@/lib/worlds";
import { playSound } from "@/lib/audio";
import { WoodBoard } from "./boards";
import { Buddy3D } from "./Buddy3D";
import { HeroMarker } from "./HeroMarker";
import { Building, roofHeight } from "./Buildings";
import { Landmark } from "./Countryside";
import { Fit } from "./Fit";
import { Label, LabelStage } from "./Label";
import { noise } from "./layout";
import { Scattered, type Placement } from "./Model";
import { Creature, Tree, wasDrag } from "./Scenery";
import { Sky } from "./Sky";
import { Terrain } from "./Terrain";

type Props = {
  level: Level;
  buddy: Buddy;
  onPick: (subject: Subject) => void;
  onHomework: () => void;
  onAttendance: () => void;
  homeworkLeft: number;
  checkedIn: boolean;
};

function ring(count: number, seed: number, inner: number, outer: number, size: [number, number]): Placement[] {
  return Array.from({ length: count }, (_, i) => ({
    x: (noise(i + seed) - 0.5) * 70,
    z: -inner - noise(i + seed + 1) * (outer - inner),
    turn: i,
    scale: size[0] + noise(i + seed + 2) * (size[1] - size[0]),
  }));
}

/** The village's own small things, spread across the open ground. */
function meadowOf(world: World, density: number) {
  return smallLayers(world).flatMap((layer, k) =>
    layer.srcs.map((src, j) => ({
      key: `${world.id}-${k}-${src}`,
      src,
      byHeight: layer.byHeight,
      items: Array.from({ length: Math.ceil((Math.min(layer.count, k ? 90 : 700) * density) / layer.srcs.length / 2) }, (_, i): Placement => {
        const n = k * 397 + j * 97 + i * 3;
        return {
          x: (noise(n) - 0.5) * 54,
          z: -12 + noise(n + 1) * 28,
          turn: i,
          scale: layer.size[0] + noise(n + 2) * (layer.size[1] - layer.size[0]) * 0.6,
        };
      }).filter((p) => Math.abs(p.x - Math.sin(p.z * 0.13) * 2.6) > 2.8),
    })),
  );
}

/** The village green, where the child picks which part of the village to visit. */
export default function IslandsScene(props: Props) {
  const world = getWorld(props.buddy.id);
  const { density } = props.level.look;
  const woods = useMemo(
    () =>
      world.layers[0].srcs.slice(0, 5).map((src, i) => ({
        src,
        items: ring(Math.round(28 * Math.max(density, 0.5)), i * 53 + 7, 13, 34, world.layers[0].size),
      })),
    [world, density],
  );
  const meadow = useMemo(() => meadowOf(world, density), [world, density]);
  return (
    <LabelStage>
      <Canvas shadows="percentage" dpr={[1, 1.75]} camera={{ fov: 40, position: [0, 11, 27] }} className="touch-none" onCreated={({ camera }) => camera.lookAt(0, 2, 0)}>
        <Sky world={world} fog={[46, 90]} />
        <directionalLight color={world.light.sun} position={[16, 20, 12]} intensity={world.light.strength} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-26} shadow-camera-right={26} shadow-camera-top={22} shadow-camera-bottom={-22} shadow-bias={-0.0004} shadow-normalBias={0.02} />
        <Terrain world={world} />
        {woods.map((w) => <Scattered key={`${world.id}-${density}-${w.src}`} src={w.src} items={w.items} byHeight={world.layers[0].byHeight} />)}
        {meadow.map((m) => <Scattered key={`${density}-${m.key}`} src={m.src} items={m.items} byHeight={m.byHeight} shadows={false} />)}
        <Places {...props} />
      </Canvas>
    </LabelStage>
  );
}

/** Side by side on wide screens, one behind another on tall ones. */
function Places({ level, onPick, buddy, onHomework, onAttendance, homeworkLeft, checkedIn }: Props) {
  const aspect = useThree((s) => s.size.width / s.size.height);
  const tall = aspect < 0.9;
  const spread = MathUtils.clamp(aspect / 1.45, 0.75, 1.1);
  const spots: [number, number, number][] = tall ? [[-1.6, 0, 6], [1.8, 0, -3], [-1.6, 0, -13]] : [[-10 * spread, 0, 0], [0, 0, -4.5], [10 * spread, 0, 0]];
  const size = tall ? 0.72 : MathUtils.clamp(aspect / 1.4, 0.72, 1);
  const world = getWorld(buddy.id);
  const things = world.greenFeatures;
  // KG's signs are very big. Its two stalls stand nearer the front, with their names
  // at their feet, so that nothing covers the letters and numbers on the buildings.
  const kg = level.id === "kg";
  const homeworkAt: [number, number, number] = kg ? (tall ? [2.2, 0, 5] : [-4.8, 0, 6]) : tall ? [3.6, 0, 6.5] : [-6.2, 0, 4];
  const stampAt: [number, number, number] = kg ? (tall ? [-2.2, 0, 5] : [4.8, 0, 6]) : tall ? [-3.8, 0, 6.5] : [6.8, 0, 3.6];
  const nameAt: [number, number, number] | undefined = kg ? (tall ? [0, -0.1, 2] : [0, 0.1, 1.4]) : undefined;
  // Upright screens have less room, so KG's stalls are smaller there.
  const stallSize = kg && tall ? 0.7 : 1;
  // Three of the village's wanderers live on the green.
  const [first, second, third] = [world.wanderers[2], world.wanderers[0], world.wanderers[4]];

  return (
    <>
      {level.subjects.map((subject, k) => {
        // A single building stands in the middle.
        const i = level.subjects.length === 1 ? 1 : k;
        return (
        <group
          key={subject.id}
          position={level.subjects.length === 1 ? [0, 0, tall ? -3 : -3.5] : spots[i]}
          scale={size}
          onClick={(e) => {
            e.stopPropagation();
            if (!wasDrag(e)) onPick(subject);
          }}
        >
          <Building house={world.green[i]} index={i === 2 ? 1 : i} glyph={subject.sign ?? subject.floaters[0]} sign={world.sign} ink={subject.deep} />
          <Label position={[0, roofHeight(world.green[i], i === 2 ? 1 : i) + 0.5, 0]} zIndexRange={[10, 0]}>
            <button type="button" className="place-button" onClick={() => onPick(subject)}>
              <strong>{subject.name}</strong>
              <small>{subject.worldName}</small>
            </button>
          </Label>
        </group>
        );
      })}
      <group position={[0, 0, tall ? 12 : 8.5]}>
        <Buddy3D buddy={buddy} />
        <HeroMarker />
      </group>
      {level.look.greenFriends > 0 && <Creature who={first} say={first.says ?? "Hello, little friend!"} position={[tall ? 4 : kg ? 8.8 : 6, 0, tall ? 3 : 6]} turn={-0.9} roam={kg ? [1, 1.2] : [2, 1.5]} />}
      {level.look.greenFriends > 1 && <Creature who={second} say={second.says ?? "Nice to see you!"} position={[tall ? -2.6 : -3.6, 0, tall ? 11 : 7.5]} turn={0.7} roam={[1.2, 1]} />}
      {level.look.greenFriends > 2 && <Creature who={third} say={third.says ?? "Let's learn together!"} position={[tall ? -5 : -8, 0, tall ? 0 : 7]} turn={0.9} roam={[1.8, 1.5]} />}
      <Landmark feature={things.centre} position={[0, 0, tall ? 2 : 1.5]} />
      {level.look.extras && <Landmark feature={things.extra} position={[tall ? 5 : 5.2, 0, tall ? -9 : -1.5]} />}
      {/* Homework stall and attendance post, both standing on the green */}
      <Spot
        position={homeworkAt}
        nameAt={nameAt}
        size={stallSize}
        board="📜"
        sign={world.sign}
        // The dock already shows how many are left, so KG's name stays short.
        title={homeworkLeft ? (kg ? "Homework" : `Homework (${homeworkLeft})`) : kg ? "All done!" : "Homework done!"}
        onOpen={onHomework}
        excited={homeworkLeft > 0}
      >
        <Fit model={things.stall} />
      </Spot>
      <Spot position={stampAt} nameAt={nameAt} size={stallSize} board="⭐" sign={world.sign} title={checkedIn ? "You're here!" : kg ? "My stamp" : "Get your stamp"} onOpen={onAttendance} excited={!checkedIn}>
        <Fit model={things.flag} />
      </Spot>
      {[-2.6, 2.6].map((x) => <Fit key={x} model={world.lamp} position={[x, 0, 5]} />)}
      {level.look.extras && <Landmark feature={things.tower} position={[tall ? 7 : 16, 0, -11]} />}
      {(level.look.extras ? [-17, -6.5, 6, 18] : [-17, 18]).map((x, i) => (
        <Tree key={`${world.id}${x}`} model={world.nearTrees.models[i % world.nearTrees.models.length]} say={world.nearTrees.say} position={[x, 0, -9 - (i % 2) * 2]} />
      ))}
    </>
  );
}

type SpotProps = { position: [number, number, number]; /** Where its name goes, if not above it. */ nameAt?: [number, number, number]; size?: number; sign: SignColours; board: string; title: string; excited: boolean; onOpen: () => void; children: ReactNode };

function Spot({ position, nameAt = [0, 2.7, 0], size = 1, sign: colours, board, title, excited, onOpen, children }: SpotProps) {
  const sign = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (sign.current) sign.current.position.y = excited ? Math.abs(Math.sin(clock.elapsedTime * 3)) * 0.25 : 0;
  });
  const open = () => {
    playSound("scroll");
    onOpen();
  };
  return (
    <group
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        if (!wasDrag(e)) open();
      }}
    >
      <group scale={size}>
        {children}
        <group ref={sign}>
          <WoodBoard text={board} position={[0, 1.5, 1.35]} width={0.9} colours={colours} />
        </group>
      </group>
      <Label position={nameAt} zIndexRange={[12, 0]}>
        <button type="button" className="sign spot-sign" onClick={open}>
          {title}
        </button>
      </Label>
    </group>
  );
}
