"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef, useState } from "react";
import { DoubleSide, ExtrudeGeometry, MathUtils, Shape, Vector3, type Group, type Mesh } from "three";
import { getWorld } from "@/lib/look";
import { playSound } from "@/lib/audio";
import type { Setting, Thing, AnyActivity, Fx } from "@/lib/activities/engine";
import { kit, old, prop, wild } from "@/lib/activities/props";
import type { Buddy } from "@/lib/content";
import { town } from "@/lib/models";
import { type Model, type World } from "@/lib/worlds";
import { Buddy3D } from "./Buddy3D";
import { HeroRing } from "./HeroMarker";
import { Coin, WordCard } from "./boards";
import { Fit } from "./Fit";
import { Label, LabelStage } from "./Label";
import { Motes } from "./Motes";
import { Actor, Safe, Scattered, type Placement } from "./Model";
import { Hitbox, Tree, wasDrag } from "./Scenery";
import { Sky } from "./Sky";

type Props = {
  activity: AnyActivity;
  state: unknown;
  buddy: Buddy;
  cheer: boolean;
  onTap: (command: string) => void;
};

/** Draws whatever an activity says should be there. */
export default function ActivityScene(props: Props) {
  const world = getWorld(props.buddy.id);
  return (
    <LabelStage>
      <Canvas shadows="percentage" dpr={[1, 1.75]} camera={{ fov: 34, position: [0, 8, 14] }}>
        <Sky world={world} fog={[32, 75]} />
        <hemisphereLight args={["#ffffff", "#7d7364", 0.55]} />
        <directionalLight color={world.light.sun} position={[7, 13, 9]} intensity={world.light.strength} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-10} shadow-camera-right={10} shadow-camera-top={9} shadow-camera-bottom={-9} shadow-bias={-0.0004} shadow-normalBias={0.02} />
        <Backdrop world={world} setting={props.activity.setting} />
        <Contents {...props} />
      </Canvas>
    </LabelStage>
  );
}

function Contents({ activity, state, buddy, cheer, onTap }: Props) {
  const tall = useThree((s) => s.size.width / s.size.height < 1);
  const scene = activity.view(state, tall);
  return (
    <>
      <ActivityCamera width={scene.width} />
      {scene.things.map((thing) => (
        <Placed key={thing.id} thing={thing} onTap={onTap} />
      ))}
      {!tall && (
        <group position={[scene.width / 2 + 0.45, 0, 2]} rotation-y={-0.55} scale={0.85}>
          <Buddy3D key={cheer ? "cheer" : "rest"} buddy={buddy} clip={cheer ? "happy" : "idle"} />
          <HeroRing />
        </group>
      )}
    </>
  );
}

/** Looks down on the activity from far enough back to fit all of it across the screen. */
function ActivityCamera({ width }: { width: number }) {
  useFrame(({ camera, size }) => {
    const aspect = size.width / size.height;
    // Tall screens get a little room at the sides, and the view is moved back to fit the far rows.
    const tall = aspect < 1;
    const distance = MathUtils.clamp((width * (tall ? 1.1 : 1)) / (0.611 * aspect), 12.5, 40);
    const middle = tall ? -0.9 : 0;
    camera.position.set(0, 0.6 + distance * 0.56, middle + distance * 0.83);
    camera.lookAt(0, tall ? 0 : 0.55, middle);
  });
  return null;
}

/** Puts one thing in its place. If its place changes, it glides there with a little hop. */
export function Placed({ thing, onTap }: { thing: Thing; onTap: (command: string) => void }) {
  const ref = useRef<Group>(null);
  const [first] = useState(() => thing.at);
  const goal = useMemo(() => new Vector3(), []);

  useFrame((_, delta) => {
    const g = ref.current;
    if (!g) return;
    const dt = Math.min(delta, 0.05);
    goal.set(...thing.at);
    const away = Math.hypot(goal.x - g.position.x, goal.z - g.position.z);
    // Things on the move have to keep right up.
    const speed = thing.live ? 25 : 9;
    g.position.x = MathUtils.damp(g.position.x, goal.x, speed, dt);
    g.position.z = MathUtils.damp(g.position.z, goal.z, speed, dt);
    g.position.y = MathUtils.damp(g.position.y, goal.y + (thing.live ? 0 : Math.min(0.9, away * 0.35)), speed, dt);
  });

  const command = thing.tap;
  const tap = command
    ? () => {
        playSound("tap");
        onTap(command);
      }
    : undefined;
  const size = footprint(thing);

  return (
    <group
      ref={ref}
      position={first}
      onClick={
        tap
          ? (e) => {
              e.stopPropagation();
              if (!wasDrag(e)) tap();
            }
          : undefined
      }
    >
      <group rotation-y={thing.turn ?? 0}>
        <Body thing={thing} />
      </group>
      {tap && size.hit > 0 && <Hitbox size={size.hit} y={size.hit * 0.35} />}
      {thing.ring && <Ring radius={size.ring} kind={thing.ring} />}
      {thing.label && (
        <Label position={[0, 0.08, size.front]} zIndexRange={[10, 0]}>
          {tap ? (
            <button type="button" className="tag" onClick={tap}>
              {thing.label}
            </button>
          ) : (
            <span data-speak className="tag tag-still">
              {thing.label}
            </span>
          )}
        </Label>
      )}
    </group>
  );
}

/** How big a thing is on the ground: for its tap area, its ring and where its name goes. */
function footprint(thing: Thing) {
  if (thing.type === "model") {
    const across = Math.min(thing.model.w ?? 1, 2.2);
    return { hit: Math.max(0.6, across * 0.85), ring: across * 0.55 + 0.1, front: across * 0.5 + 0.12 };
  }
  if (thing.type === "actor") return { hit: 1.2, ring: 0.65, front: 0.75 };
  if (thing.type === "board") return { hit: 0, ring: thing.width * 0.55, front: 0.4 };
  if (thing.type === "coin") return { hit: 0.9, ring: 0.55, front: 0.5 };
  if (thing.type === "balloon" || thing.type === "star") return { hit: 0, ring: 0.5, front: 0.4 };
  if (thing.type === "pad") return { hit: 0, ring: thing.size[0] * 0.5, front: thing.size[1] / 2 };
  return { hit: 0, ring: 0.5, front: 0.4 };
}

function Body({ thing }: { thing: Thing }) {
  switch (thing.type) {
    case "model":
      return <Steady model={thing.model} />;
    case "actor":
      return <Actor src={thing.src} height={thing.height} />;
    case "board":
      return <WordCard text={thing.text} width={thing.width} big={thing.big} />;
    case "coin":
      return <Coin value={thing.value} />;
    case "balloon":
      return <Balloon colour={thing.colour} text={thing.text} big={thing.big} />;
    case "star":
      return <SpinningStar />;
    case "pad":
      return (
        <mesh position={[0, 0.02, 0]} receiveShadow>
          {thing.round ? <cylinderGeometry args={[thing.size[0] / 2, thing.size[0] / 2, 0.05, 40]} /> : <boxGeometry args={[thing.size[0], 0.05, thing.size[1]]} />}
          <meshStandardMaterial color={thing.colour} roughness={0.95} />
        </mesh>
      );
    case "block":
      return (
        <mesh rotation-z={thing.tilt ?? 0} castShadow={!thing.opacity} receiveShadow>
          <boxGeometry args={thing.size} />
          <meshStandardMaterial color={thing.colour} roughness={0.9} transparent={thing.opacity !== undefined} opacity={thing.opacity ?? 1} depthWrite={thing.opacity === undefined} />
        </mesh>
      );
    case "wedge":
      return <Slice radius={thing.radius} from={thing.from} to={thing.to} />;
    case "fx":
      return <Effect fx={thing.fx} amount={thing.amount ?? 1} />;
  }
}

function Balloon({ colour, text, big }: { colour: string; text?: string; big?: boolean }) {
  const ref = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.rotation.z = Math.sin(clock.elapsedTime * 2.3 + ref.current.id) * 0.06;
  });
  return (
    <group ref={ref} position={[0, 0.5, 0]}>
      <mesh scale={big ? [1.8, 1.95, 1.2] : [1, 1.15, 1]} castShadow>
        <sphereGeometry args={[0.62, 28, 22]} />
        <meshStandardMaterial color={colour} roughness={0.25} />
      </mesh>
      <mesh position={[0, big ? -1.22 : -0.74, 0]}>
        <coneGeometry args={[0.11, 0.16, 10]} />
        <meshStandardMaterial color={colour} roughness={0.4} />
      </mesh>
      <mesh position={[0, big ? -1.62 : -1.15, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 0.7, 5]} />
        <meshBasicMaterial color="#5b5b6b" />
      </mesh>
      {text && (
        // The card sits in front of the balloon, with its colour showing all round, so the writing is easy to read.
        <group position={[0, big ? -0.74 : -0.39, big ? 1.15 : 0.7]} rotation-x={big ? 0.28 : 0.1}>
          <WordCard text={text} width={big ? 1.42 : text.length > 2 ? 1.15 : 0.9} big={big} />
        </group>
      )}
    </group>
  );
}

const STAR_SHAPE = (() => {
  const shape = new Shape();
  for (let i = 0; i <= 10; i++) {
    const angle = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const radius = i % 2 ? 0.17 : 0.4;
    const point: [number, number] = [Math.cos(angle) * radius, Math.sin(angle) * radius];
    if (i) shape.lineTo(...point);
    else shape.moveTo(...point);
  }
  return shape;
})();

function SpinningStar() {
  const ref = useRef<Group>(null);
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 4;
  });
  return (
    <group ref={ref}>
      <mesh position={[0, 0, -0.06]}>
        <extrudeGeometry args={[STAR_SHAPE, { depth: 0.12, bevelEnabled: false }]} />
        <meshStandardMaterial color="#ffd21f" emissive="#ff9f0a" emissiveIntensity={0.45} />
      </mesh>
    </group>
  );
}

/** A model that is only rebuilt when its description really changes. */
function Steady({ model }: { model: Model }) {
  const key = JSON.stringify(model);
  const same = useMemo(() => JSON.parse(key) as Model, [key]);
  return <Fit model={same} />;
}

function sector(radius: number, from: number, to: number, depth: number) {
  const shape = new Shape();
  const whole = to - from > Math.PI * 1.99;
  if (!whole) shape.moveTo(0, 0);
  shape.absarc(0, 0, radius, from, to, false);
  if (!whole) shape.lineTo(0, 0);
  const geometry = new ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 32 });
  // Shapes are drawn upright, so lay it flat.
  geometry.rotateX(-Math.PI / 2);
  return geometry;
}

function Slice({ radius, from, to }: { radius: number; from: number; to: number }) {
  const crust = useMemo(() => sector(radius, from, to, 0.16), [radius, from, to]);
  const cheese = useMemo(() => sector(radius - 0.15, from, to, 0.03), [radius, from, to]);
  const spread = to - from;
  const spots = Math.max(1, Math.round(spread * 1.6));
  return (
    <group>
      <mesh geometry={crust} castShadow receiveShadow>
        <meshStandardMaterial color="#c9863a" roughness={0.9} side={DoubleSide} />
      </mesh>
      <mesh geometry={cheese} position={[0, 0.16, 0]}>
        <meshStandardMaterial color="#ffcf4a" roughness={0.8} side={DoubleSide} />
      </mesh>
      {Array.from({ length: spots }, (_, i) => {
        const angle = from + (spread * (i + 0.5)) / spots;
        const out = radius * (i % 2 ? 0.68 : 0.46);
        return (
          <mesh key={i} position={[Math.cos(angle) * out, 0.205, -Math.sin(angle) * out]}>
            <cylinderGeometry args={[0.13, 0.13, 0.03, 16]} />
            <meshStandardMaterial color="#c0392b" roughness={0.8} />
          </mesh>
        );
      })}
    </group>
  );
}

function Effect({ fx, amount }: { fx: Fx; amount: number }) {
  if (fx === "flame") return <Fire size={amount} />;
  if (fx === "steam") return <Motes count={24} radius={0.35} from={0} to={1.5} speed={0.45} size={0.12} colour="#f4fbff" opacity={0.4} spread={0.45} grow />;
  if (fx === "smoke") return <Motes count={20} radius={0.3} from={0} to={2} speed={0.3} size={0.17} colour="#6d6a67" opacity={0.4} spread={0.6} grow />;
  if (fx === "frost") return <Motes count={36} radius={0.9} from={1.4} to={0} speed={0.35} size={0.03} colour="#ffffff" opacity={0.95} />;
  return <Motes count={10} radius={0.4} from={0.7} to={0} speed={0.9} size={0.04} colour="#2e9bea" opacity={0.9} />;
}

function Fire({ size }: { size: number }) {
  const ref = useRef<Group>(null);
  useFrame(({ clock }) => {
    ref.current?.children.forEach((flame, i) => flame.scale.set(1, 1 + Math.sin(clock.elapsedTime * 15 + i * 2.1) * 0.25, 1));
  });
  return (
    <group ref={ref}>
      {Array.from({ length: 12 }, (_, i) => {
        const angle = (i / 12) * Math.PI * 2;
        const out = i % 2 ? 0.52 : 0.38;
        return (
          <mesh key={i} position={[Math.cos(angle) * out, 0.09 * size, Math.sin(angle) * out]}>
            <coneGeometry args={[0.07 * size, 0.24 * size, 8]} />
            <meshBasicMaterial color={i % 2 ? "#ff7a1a" : "#ffc02e"} transparent opacity={0.92} />
          </mesh>
        );
      })}
    </group>
  );
}

const RING = { pick: "#ffd12e", good: "#35c45a", bad: "#ff4d4d" };

function Ring({ radius, kind }: { radius: number; kind: keyof typeof RING }) {
  const ref = useRef<Mesh>(null);
  useFrame(({ clock }) => ref.current?.scale.setScalar(1 + Math.sin(clock.elapsedTime * 5) * 0.07));
  return (
    <mesh ref={ref} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.09, 0]}>
      <ringGeometry args={[radius, radius + 0.13, 40]} />
      <meshBasicMaterial color={RING[kind]} />
    </mesh>
  );
}

/* ---------- What stands behind ---------- */

type Piece = { model: Model; at: [number, number]; turn?: number };

const row = (model: Model, xs: number[], z: number, turn = 0): Piece[] => xs.map((x) => ({ model, at: [x, z], turn }));

const BACKDROPS: Record<Setting, { floor: boolean; trees: number[]; pieces: Piece[] }> = {
  garden: {
    floor: false,
    trees: [-9, -6.5, 6.5, 9],
    pieces: [...row(wild("fence_simple", 0.8), [-5, -3.4, -1.8, 1.8, 3.4, 5], -5.4), ...row(wild("flower_redA", 0.55), [-4.2, -2.4, 2.6, 4.4], -4.8), ...row(wild("plant_bushLarge", 0.8), [-7, 7], -4)],
  },
  farm: {
    floor: false,
    trees: [-9.5, 9.5],
    pieces: [...row(wild("fence_planks", 0.9), [-6.4, -4.8, -3.2, 3.2, 4.8, 6.4], -5.6), { model: old("Fantasy Stable", 3.2), at: [-7.4, -8], turn: 0.4 }, { model: old("Mill", 4), at: [7.8, -8.5], turn: -0.4 }, ...row(old("Hay", 0.9), [-5.6, 5.8], -4.2), ...row(wild("crops_cornStageD", 1.4), [-1.4, -0.5, 0.4, 1.3], -6.4)],
  },
  market: {
    floor: true,
    trees: [-10, 10],
    pieces: [{ model: old("Market Stand", 2.8), at: [-5.2, -5.6], turn: 0.3 }, { model: old("Market Stand-DGIM5HGISb", 2.8), at: [5.2, -5.6], turn: -0.3 }, ...row(prop("Barrel_Apples", 1), [-2.6, 2.8], -5.4), ...row(prop("Crate_Wooden", 0.75), [-7.2, 7.2], -4), ...row(old("Bags", 0.7), [-1.2, 1.3], -5.8)],
  },
  kitchen: {
    floor: true,
    trees: [-9.5, 9.5],
    pieces: [...row(prop("Cabinet", 1.2), [-5.6, -1.9, 1.9, 5.6], -5.2), ...row(prop("Shelf_Small_Bottles", 0.8), [-1.9, 1.9], -5.7), ...row(prop("Barrel", 1.1), [-7.4, 7.4], -4.4)],
  },
  library: {
    floor: true,
    trees: [-10, 10],
    pieces: [...row(prop("Bookcase_2", 2.9), [-6, -3.6, 3.6, 6], -5.8), ...row(prop("BookStand", 1.2), [-7.2, 7.2], -3.6), ...row(prop("Book_Stack_2", 0.55), [-1.4, 1.5], -5.4), ...row(kit("lantern", 2.2), [-8, 8], -5)],
  },
  // Adventures bring their own scenery along the path.
  open: { floor: false, trees: [], pieces: [] },
  forest: {
    floor: false,
    trees: [-9.5, -7.4, -5.4, -3.2, 3.4, 5.6, 7.6, 9.6],
    pieces: [...row(wild("tree_pineTallA", 4), [-8.4, -4.2, -1.2, 1.4, 4.4, 8.6], -8), ...row(wild("log", 0.45, 1.8), [-5.8, 6], -4.2, 0.5), ...row(wild("mushroom_redGroup", 0.5), [-3, 2.8], -4.8), ...row(wild("rock_largeB", 0.8), [-7.6, 7.4], -4)],
  },
};

const DECK: Placement[] = Array.from({ length: 10 * 6 }, (_, i) => ({ x: -9 + (i % 10) * 2, y: -0.12, z: -6 + Math.floor(i / 10) * 2, scale: 2 }));

export function Backdrop({ world, setting }: { world: World; setting: Setting }) {
  const scene = BACKDROPS[setting];
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.14, -6]} receiveShadow>
        <planeGeometry args={[220, 80]} />
        <meshStandardMaterial color={world.ground.base} roughness={1} />
      </mesh>
      {scene.floor && <Scattered src={town("planks")} items={DECK} shadows={false} />}
      {scene.pieces.map(({ model, at, turn }) => (
        <Fit key={`${setting}-${model.src}-${at.join()}`} model={model} position={[at[0], 0, at[1]]} turn={turn} />
      ))}
      <Safe>
        {scene.trees.map((x, i) => (
          <Tree key={`${world.id}-${x}`} model={world.nearTrees.models[i % world.nearTrees.models.length]} say={world.nearTrees.say} position={[x, 0, -7 - (i % 2) * 1.6] as [number, number, number]} />
        ))}
      </Safe>
    </>
  );
}


