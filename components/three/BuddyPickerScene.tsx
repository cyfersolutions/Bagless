"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { MathUtils, Vector3, type Group, type Mesh } from "three";
import { getWorld } from "@/lib/look";
import { BUDDIES, type BuddyId, type Look } from "@/lib/content";
import { smallLayers, type Layer, type World } from "@/lib/worlds";
import { Buddy3D } from "./Buddy3D";
import { Building } from "./Buildings";
import { Landmark } from "./Countryside";
import { Label, LabelStage } from "./Label";
import { noise } from "./layout";
import { Scattered, type Placement } from "./Model";
import { Creature, Hitbox, Tree } from "./Scenery";
import { Sky } from "./Sky";
import { Terrain } from "./Terrain";

type Props = { look: Look; picked: BuddyId; wave: number; onPick: (id: BuddyId) => void };

function field(layer: Layer, count: number, seed: number, x: number, z: [number, number]) {
  return layer.srcs.map((src, k) => ({
    src,
    byHeight: layer.byHeight,
    items: Array.from({ length: Math.ceil(count / layer.srcs.length) }, (_, i): Placement => {
      const n = seed + k * 131 + i * 3;
      return {
        x: (noise(n) - 0.5) * x,
        z: z[0] + noise(n + 1) * (z[1] - z[0]),
        turn: noise(n + 2) * 6,
        scale: layer.size[0] + noise(n + 3) * (layer.size[1] - layer.size[0]) * 0.7,
      };
    }),
  }));
}

/** A glimpse of the picked buddy's village: a house or two, plants and a landmark. */
function Backdrop({ world, density }: { world: World; density: number }) {
  const layers = useMemo(() => {
    const woods = world.layers[0];
    const small = smallLayers(world);
    return [
      ...field(woods, Math.round(100 * Math.max(density, 0.5)), 5, 60, [-32, -14]),
      ...small.flatMap((layer, i) => field(layer, Math.round((i ? 20 : Math.min(layer.count, 300)) * density), 71 + i * 66, 34, [-9, 9])),
    ].map((l, i) => ({ ...l, items: l.items.filter((p) => Math.abs(p.x) > 6.5 || p.z < -3 || p.z > 3.5), shadows: i < woods.srcs.length }));
  }, [world, density]);
  return (
    <>
      {layers.map((l, i) => (
        <Scattered key={`${world.id}-${density}-${i}`} src={l.src} items={l.items} byHeight={l.byHeight} shadows={l.shadows} />
      ))}
      {[-8.5, 8.5].map((x, i) => (
        <Tree key={`${world.id}${x}`} model={world.nearTrees.models[i]} say={world.nearTrees.say} position={[x, 0, -3.5]} />
      ))}
      {[-7.5, 0, 7.5].map((x, i) => (
        <group key={`${world.id}-house${x}`} position={[x, 0, i === 1 ? -11 : -9]} rotation-y={-x * 0.04}>
          <Building house={world.green[i]} index={i} glyph={["A", "1", "★"][i]} sign={world.sign} />
        </group>
      ))}
      <Landmark feature={world.greenFeatures.centre} position={[0, 0, -4.6]} />
    </>
  );
}

function Contender({ id, name, position, picked, wave, onPick }: { id: BuddyId; name: string; position: [number, number, number]; picked: boolean; wave: number; onPick: () => void }) {
  const buddy = BUDDIES.find((b) => b.id === id)!;
  const ref = useRef<Group>(null);
  const ring = useRef<Mesh>(null);
  const home = useMemo(() => new Vector3(...position), [position]);
  const goal = useRef(new Vector3());

  useFrame(({ clock }, dt) => {
    if (!ref.current) return;
    // The chosen buddy steps forward and grows a little.
    goal.current.copy(home).setZ(home.z + (picked ? 1.8 : 0));
    ref.current.position.lerp(goal.current, 1 - Math.exp(-6 * dt));
    ref.current.scale.setScalar(MathUtils.damp(ref.current.scale.x, picked ? 1.25 : 1, 6, dt));
    ring.current?.scale.setScalar(1 + Math.sin(clock.elapsedTime * 4) * 0.08);
  });

  return (
    <group
      ref={ref}
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onPick();
      }}
    >
      {/* Remounting on each tap replays the wave. */}
      <Buddy3D key={picked ? wave : "rest"} buddy={buddy} clip={picked ? "happy" : "idle"} />
      {picked && (
        <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.07, 0]}>
          <ringGeometry args={[0.85, 1.1, 40]} />
          <meshBasicMaterial color="#ffd45c" />
        </mesh>
      )}
      <Hitbox size={2.2} y={1.1} />
      <Label position={[0, 2.6, 0]} zIndexRange={[10, 0]}>
        <button type="button" className={`sign ${picked ? "sign-on" : ""}`} aria-pressed={picked} onClick={onPick}>
          {name}
        </button>
      </Label>
    </group>
  );
}

function Line({ picked, wave, onPick }: Props) {
  const tall = useThree((s) => s.size.width / s.size.height < 0.9);
  const spots: [number, number, number][] = tall
    ? [[-1.5, 0, -2.2], [1.5, 0, -2.2], [-1.5, 0, 1.6], [1.5, 0, 1.6]]
    : [[-4.8, 0, 0], [-1.6, 0, -0.8], [1.6, 0, -0.8], [4.8, 0, 0]];
  return (
    <>
      {BUDDIES.map((b, i) => (
        <Contender key={b.id} id={b.id} name={b.name} position={spots[i]} picked={b.id === picked} wave={wave} onPick={() => onPick(b.id)} />
      ))}
    </>
  );
}

function PickerCamera() {
  useFrame(({ camera, size }) => {
    const aspect = size.width / size.height;
    const distance = MathUtils.clamp((aspect < 0.9 ? 3.6 : 7) / (0.344 * aspect), 14, 27);
    camera.position.set(0, 1 + distance * 0.34, distance);
    camera.lookAt(0, 1.5, 0);
  });
  return null;
}

export default function BuddyPickerScene(props: Props) {
  const world = getWorld(props.picked);
  return (
    <LabelStage>
      <Canvas shadows="percentage" dpr={[1, 1.75]} camera={{ fov: 38, position: [0, 6, 18] }}>
        <Sky world={world} fog={[28, 62]} />
        <directionalLight color={world.light.sun} position={[10, 16, 12]} intensity={world.light.strength} castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-16} shadow-camera-right={16} shadow-camera-top={14} shadow-camera-bottom={-14} shadow-bias={-0.0005} />
        <PickerCamera />
        <Terrain world={world} />
        <Backdrop world={world} density={props.look.density} />
        <Line {...props} />
        {props.look.greenFriends > 1 && <Creature key={`${world.id}-left`} who={world.wanderers[0]} say={world.wanderers[0].says ?? "Hello, little friend!"} position={[-6.5, 0, -2]} turn={0.7} roam={[1.2, 1]} />}
        {props.look.greenFriends > 0 && <Creature key={`${world.id}-right`} who={world.wanderers[2]} say={world.wanderers[2].says ?? "Come and play!"} position={[7, 0, -4]} turn={-0.8} roam={[1.4, 1]} />}
      </Canvas>
    </LabelStage>
  );
}
