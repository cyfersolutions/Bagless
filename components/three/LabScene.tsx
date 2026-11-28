"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Box3, Color, DoubleSide, MathUtils, MeshStandardMaterial, Vector3, type Group, type Mesh } from "three";
import { getWorld } from "@/lib/look";
import type { Buddy } from "@/lib/content";
import { isBoiling, isEmpty, type ClothPlace, type PotPlace, type Water } from "@/lib/labs/water";
import { LAB } from "@/lib/models";
import { type Model, type World } from "@/lib/worlds";
import { playSound } from "@/lib/audio";
import { Buddy3D } from "./Buddy3D";
import { HeroRing } from "./HeroMarker";
import { Fit } from "./Fit";
import { Motes } from "./Motes";
import { Label, LabelStage } from "./Label";
import { noise } from "./layout";
import { Safe, Scattered, useStyled, type Placement } from "./Model";
import { Hitbox, Tree, wasDrag } from "./Scenery";
import { Sky } from "./Sky";

export type Station = "freezer" | "stove" | "sink" | "pot" | "lid" | "cloth" | "kettle" | "globe" | "sun";

type Vec3 = [number, number, number];

const TABLE_TOP = 0.74;
const BURNER = 1.17;
const POT_SCALE = 1.4;
/** Heights inside the pot, measured from its base. */
const POT_FLOOR = 0.09;
const POT_RIM = 0.505;
const WATER_DEPTH = 0.36;

const POT_AT: Record<PotPlace, Vec3> = {
  table: [-2.65, TABLE_TOP, 0.1],
  stove: [0.1, BURNER, 0],
  freezer: [-4.35, 0.3, 1.35],
};
const LID_REST: Vec3 = [-1.5, TABLE_TOP, 0.15];

/** Where the camera looks when a station is chosen. */
const FOCUS: Record<Exclude<Station, "pot">, number> = {
  freezer: -4.3,
  lid: -2.1,
  kettle: -2.4,
  stove: 0.1,
  sink: 1.5,
  globe: 2.4,
  cloth: 4.3,
  sun: 4.6,
};
const OVERVIEW = 0.2;

type Props = {
  buddy: Buddy;
  sim: Water;
  selected: Station | null;
  /** True just after a mission is completed. */
  cheer: boolean;
  onTap: (station: Station) => void;
};

/** The water lab: a little outdoor kitchen where every object can be used. */
export default function LabScene(props: Props) {
  const world = getWorld(props.buddy.id);
  return (
    <LabelStage>
      <Canvas shadows="percentage" dpr={[1, 1.75]} camera={{ fov: 34, position: [0, 6, 14] }}>
        <Sky world={world} fog={[30, 70]} />
        <hemisphereLight args={["#ffffff", "#7d7364", 0.5]} />
        <directionalLight color={world.light.sun} position={[8, 12, 9]} intensity={world.light.strength} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-10} shadow-camera-right={10} shadow-camera-top={9} shadow-camera-bottom={-9} shadow-bias={-0.0004} shadow-normalBias={0.02} />
        <LabCamera focus={focusOf(props.selected, props.sim)} />
        <Garden world={world} />
        <Bench {...props} />
      </Canvas>
    </LabelStage>
  );
}

const focusOf = (station: Station | null, sim: Water) => {
  if (!station) return null;
  return station === "pot" ? POT_AT[sim.where][0] : FOCUS[station];
};

/** Wide screens see the whole lab and lean towards the chosen thing. Tall ones move right up to it. */
function LabCamera({ focus }: { focus: number | null }) {
  const x = useRef(OVERVIEW);
  useFrame(({ camera, size }, dt) => {
    const aspect = size.width / size.height;
    const tall = aspect < 1;
    const goal = focus === null ? OVERVIEW : tall ? focus : OVERVIEW + (focus - OVERVIEW) * 0.2;
    x.current = MathUtils.damp(x.current, goal, 4, Math.min(dt, 0.05));
    const width = tall ? 5 : 12.4;
    const distance = MathUtils.clamp(width / (0.611 * aspect), 12, 34);
    camera.position.set(x.current, 1.3 + distance * 0.39, distance * 0.92);
    // Looking a little lower on tall screens lifts the lab clear of the action card.
    camera.lookAt(x.current, tall ? 0.9 : 1.35, 0);
  });
  return null;
}

const DECK: Placement[] = Array.from({ length: 9 * 4 }, (_, i) => ({ x: -8 + (i % 9) * 2, y: -0.1, z: -2.6 + Math.floor(i / 9) * 2, scale: 2 }));

function Garden({ world }: { world: World }) {
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.12, -6]} receiveShadow>
        <planeGeometry args={[90, 60]} />
        <meshStandardMaterial color={world.ground.base} roughness={1} />
      </mesh>
      <Scattered src={LAB.planks} items={DECK} shadows={false} />
      {[-9, -6.4, -0.2, 7.6, 10].map((x, i) => (
        <Tree key={`${world.id}${x}`} model={world.nearTrees.models[i % world.nearTrees.models.length]} say={world.nearTrees.say} position={[x, 0, -6 - (i % 2) * 1.5]} />
      ))}
    </>
  );
}

/** One thing in the lab: tap it, or its sign, to use it. */
function Thing({ id, name, at, signAt, size, selected, onTap, children }: { id: Station; name: string; at: Vec3; signAt: number; size: number; selected: boolean; onTap: (id: Station) => void; children: ReactNode }) {
  const tap = () => {
    playSound("tap");
    onTap(id);
  };
  return (
    <group
      position={at}
      onClick={(e) => {
        e.stopPropagation();
        if (!wasDrag(e)) tap();
      }}
    >
      {children}
      <Hitbox size={size} y={size / 3} />
      <Label position={[0, signAt, 0]} zIndexRange={[10, 0]}>
        <button type="button" className={`sign ${selected ? "sign-on" : ""}`} aria-pressed={selected} onClick={tap}>
          {name}
        </button>
      </Label>
    </group>
  );
}

function Bench({ buddy, sim, selected, cheer, onTap }: Props) {
  const common = (id: Station) => ({ id, selected: selected === id, onTap });
  return (
    <>
      <Thing {...common("freezer")} name="Freezer" at={[-4.6, 0, -0.3]} signAt={3} size={1.7}>
        <Fit model={LAB.fridge} />
      </Thing>
      {/* The pot sits here while it is "in the freezer", so the child can watch it freeze. */}
      <group position={[-4.35, 0, 1.35]}>
        <mesh position={[0, 0.15, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.25, 0.3, 0.95]} />
          <meshStandardMaterial color="#d6f1ff" roughness={0.25} />
        </mesh>
        {sim.where === "freezer" && <Motes count={40} radius={0.75} from={1.9} to={0.35} speed={0.35} size={0.025} colour="#ffffff" opacity={0.95} />}
      </group>

      <Fit model={LAB.table} position={[-2.2, 0, 0]} />

      <Thing {...common("stove")} name="Stove" at={[0.1, 0, 0]} signAt={0.28} size={1.3}>
        <Fit model={LAB.stove} />
      </Thing>
      {sim.heat !== 0 && <Flames level={sim.heat} />}

      <Thing {...common("sink")} name="Sink" at={[1.55, 0, 0]} signAt={0.28} size={1.3}>
        <Fit model={LAB.sink} />
      </Thing>

      <Pot sim={sim} selected={selected === "pot"} onTap={onTap} />
      <Lid sim={sim} selected={selected === "lid"} onTap={onTap} />

      {/* Back shelves, with things to explore */}
      <Fit model={LAB.cabinet} position={[-2.5, 0, -2.4]} />
      <Fit model={LAB.cabinet} position={[2.4, 0, -2.4]} />
      <Thing {...common("kettle")} name="Kettle" at={[-2.5, 1.1, -2.4]} signAt={1} size={0.9}>
        <Fit model={LAB.kettle} />
      </Thing>
      <Thing {...common("globe")} name="Globe" at={[2.4, 1.1, -2.4]} signAt={1.15} size={0.9}>
        <Fit model={LAB.globe} />
      </Thing>

      <WashingCorner sim={sim} selected={selected === "cloth"} onTap={onTap} />
      <Sun onTap={onTap} selected={selected === "sun"} />

      <group position={[3.3, 0, 2.1]} rotation-y={-0.45} scale={0.85}>
        <Buddy3D key={cheer ? "cheer" : "rest"} buddy={buddy} clip={cheer ? "happy" : "idle"} />
        <HeroRing />
      </group>
    </>
  );
}

/* ---------- The pot ---------- */

/** A copy of a model in see-through glass, sized by `scale` and standing on its base. */
function Glass({ model, turn = 0 }: { model: Model; turn?: number }) {
  const { scene } = useStyled(model.src);
  const object = useMemo(() => {
    const copy = scene.clone(true);
    const glass = new MeshStandardMaterial({ color: "#cfe8ff", transparent: true, opacity: 0.3, roughness: 0.15, depthWrite: false, side: DoubleSide });
    copy.traverse((node) => {
      const mesh = node as Mesh;
      if (!mesh.isMesh) return;
      mesh.material = glass;
      mesh.castShadow = false;
    });
    return copy;
  }, [scene]);
  return <primitive object={object} rotation-y={turn} scale={POT_SCALE} />;
}

/** A solid edge, so the glass is easy to see. */
function Rim({ y, radius }: { y: number; radius: number }) {
  return (
    <mesh position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[radius, 0.022, 8, 40]} />
      <meshStandardMaterial color="#6f8497" roughness={0.4} />
    </mesh>
  );
}

function Pot({ sim, selected, onTap }: { sim: Water; selected: boolean; onTap: (id: Station) => void }) {
  const ref = useRef<Group>(null);
  // Only the first position is given to React; after that the pot glides to where it belongs.
  const [first] = useState<Vec3>(() => POT_AT[sim.where]);
  const goal = useMemo(() => new Vector3(...POT_AT[sim.where]), [sim.where]);
  useFrame((_, dt) => {
    const pot = ref.current;
    if (!pot) return;
    pot.position.x = MathUtils.damp(pot.position.x, goal.x, 5, dt);
    pot.position.z = MathUtils.damp(pot.position.z, goal.z, 5, dt);
    // It is lifted up and over on the way.
    const left = Math.hypot(goal.x - pot.position.x, goal.z - pot.position.z);
    pot.position.y = MathUtils.damp(pot.position.y, goal.y + Math.min(1.1, left * 0.5), 8, dt);
  });

  const depth = sim.liquid * WATER_DEPTH;
  const boiling = isBoiling(sim);
  const surface = POT_FLOOR + depth;
  const cubes = Math.ceil(sim.ice * 7);
  // Warm water that isn't boiling gives off a little mist too.
  const misty = boiling || (sim.liquid > 0.02 && sim.temp > 70);

  return (
    <group
      ref={ref}
      position={first}
      onClick={(e) => {
        e.stopPropagation();
        if (!wasDrag(e)) {
          playSound("tap");
          onTap("pot");
        }
      }}
    >
      <Safe>
        <Glass model={LAB.pot} turn={Math.PI / 2} />
      </Safe>
      <Rim y={POT_RIM - 0.01} radius={0.455} />
      <Hitbox size={1.1} y={0.3} />

      {depth > 0.004 && (
        <mesh position={[0, POT_FLOOR + depth / 2, 0]}>
          <cylinderGeometry args={[0.4, 0.38, depth, 32]} />
          <meshStandardMaterial color="#2e9bea" transparent opacity={0.72} roughness={0.15} />
        </mesh>
      )}
      {Array.from({ length: cubes }, (_, i) => {
        const side = 0.11 + 0.09 * Math.min(1, sim.ice * 7 - i);
        // One cube in the middle, the others around it. In water they float at the top.
        const angle = i * 1.05;
        const out = i === 0 ? 0 : 0.23;
        const y = depth > 0.12 ? surface - side * 0.15 : POT_FLOOR + side / 2 + (i === 0 ? 0.12 : 0);
        return (
          <mesh key={i} position={[Math.cos(angle) * out, y, Math.sin(angle) * out]} rotation={[noise(i) * 0.6, noise(i + 1) * 3, noise(i + 2) * 0.6]}>
            <boxGeometry args={[side, side, side]} />
            <meshStandardMaterial color="#eefaff" emissive="#6fbfe8" emissiveIntensity={0.18} transparent opacity={0.88} roughness={0.1} />
          </mesh>
        );
      })}
      {boiling && <Motes count={sim.heat === 2 ? 40 : 22} radius={0.33} from={POT_FLOOR + 0.02} to={surface + 0.02} speed={sim.heat === 2 ? 2.2 : 1.4} size={0.035} colour="#ffffff" opacity={0.85} />}
      {misty && !sim.lid && <Motes count={boiling ? (sim.heat === 2 ? 34 : 22) : 8} radius={0.3} from={POT_RIM} to={POT_RIM + 1.7} speed={0.45} size={0.11} colour="#f4fbff" opacity={0.35} spread={0.45} grow />}
      {/* Drops hanging under the glass lid */}
      {sim.lid &&
        Array.from({ length: Math.min(24, Math.round(sim.drops * 90)) }, (_, i) => {
          const angle = i * 2.4;
          const out = 0.07 + 0.34 * Math.sqrt((i + 0.5) / 24);
          return (
            <mesh key={i} position={[Math.cos(angle) * out, POT_RIM - 0.01 - noise(i + 9) * 0.03, Math.sin(angle) * out]} scale={[1, 1.5, 1]}>
              <sphereGeometry args={[0.024 + noise(i) * 0.014, 8, 8]} />
              <meshStandardMaterial color="#1f86d8" emissive="#1f86d8" emissiveIntensity={0.3} roughness={0.1} />
            </mesh>
          );
        })}

      <Label position={[0, POT_RIM + (sim.lid ? 0.55 : 0.4), 0]} zIndexRange={[14, 11]}>
        <button type="button" className={`sign ${selected ? "sign-on" : ""}`} aria-pressed={selected} onClick={() => onTap("pot")}>
          {isEmpty(sim) ? "Empty pot" : "Pot"}
        </button>
      </Label>
    </group>
  );
}

function Lid({ sim, selected, onTap }: { sim: Water; selected: boolean; onTap: (id: Station) => void }) {
  const at: Vec3 = sim.lid ? [POT_AT[sim.where][0], POT_AT[sim.where][1] + POT_RIM, POT_AT[sim.where][2]] : LID_REST;
  const ref = useRef<Group>(null);
  const [first] = useState<Vec3>(() => at);
  useFrame((_, dt) => {
    const lid = ref.current;
    if (!lid) return;
    lid.position.set(MathUtils.damp(lid.position.x, at[0], 6, dt), MathUtils.damp(lid.position.y, at[1], 6, dt), MathUtils.damp(lid.position.z, at[2], 6, dt));
  });
  const tap = () => {
    playSound("tap");
    onTap("lid");
  };
  return (
    <group
      ref={ref}
      position={first}
      onClick={(e) => {
        e.stopPropagation();
        if (!wasDrag(e)) tap();
      }}
    >
      <Safe>
        <Glass model={LAB.potLid} />
      </Safe>
      <Rim y={0.01} radius={0.455} />
      <mesh position={[0, 0.15, 0]}>
        <sphereGeometry args={[0.07, 12, 12]} />
        <meshStandardMaterial color="#c0392b" roughness={0.5} />
      </mesh>
      {!sim.lid && (
        <>
          <Hitbox size={1} y={0.1} />
          <Label position={[0, 0.45, 0]} zIndexRange={[10, 0]}>
            <button type="button" className={`sign ${selected ? "sign-on" : ""}`} aria-pressed={selected} onClick={tap}>
              Lid
            </button>
          </Label>
        </>
      )}
    </group>
  );
}

function Flames({ level }: { level: 1 | 2 }) {
  const ref = useRef<Group>(null);
  useFrame(({ clock }) => {
    ref.current?.children.forEach((flame, i) => {
      const flicker = 1 + Math.sin(clock.elapsedTime * 17 + i * 2.1) * 0.2;
      flame.scale.set(1, flicker * (level === 2 ? 1.5 : 0.85), 1);
    });
  });
  return (
    <group position={[0.1, BURNER, 0]}>
      <group ref={ref}>
        {Array.from({ length: 14 }, (_, i) => {
          const angle = (i / 14) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(angle) * 0.45, 0.07, Math.sin(angle) * 0.45]}>
              <coneGeometry args={[0.055, 0.2, 8]} />
              <meshBasicMaterial color={i % 2 ? "#2f8bff" : "#ff9d1f"} transparent opacity={0.9} />
            </mesh>
          );
        })}
      </group>
      <pointLight color="#ff9a3c" intensity={level * 2} distance={3} position={[0, 0.3, 0.7]} />
    </group>
  );
}

/* ---------- The washing corner and the sun ---------- */

const LINE_Y = 2.3;
const WET = new Color("#27598f");
const DRY = new Color("#8fd0ff");

const CLOTH_SIGN: Record<ClothPlace, string> = { bucket: "on the bucket", line: "in the sun", box: "in the box", fridge: "in the fridge" };

/** The banner cloth from the props pack, coloured darker the wetter it is. */
function HangingCloth({ wet }: { wet: number }) {
  const { scene } = useStyled(LAB.cloth);
  const ref = useRef<Group>(null);
  const { object, material, scale, offset } = useMemo(() => {
    const object = scene.clone(true);
    const material = new MeshStandardMaterial({ roughness: 1, side: DoubleSide });
    object.traverse((node) => {
      const mesh = node as Mesh;
      if (mesh.isMesh) mesh.material = material;
    });
    object.updateMatrixWorld(true);
    const box = new Box3().setFromObject(object);
    const size = box.getSize(new Vector3());
    const centre = box.getCenter(new Vector3());
    return { object, material, scale: 1.25 / (size.y || 1), offset: new Vector3(-centre.x, -box.max.y, -centre.z) };
  }, [scene]);
  useLayoutEffect(() => {
    material.color.copy(DRY).lerp(WET, wet);
  }, [material, wet]);
  useFrame(({ clock }) => {
    // A dry cloth flaps more freely than a heavy wet one.
    if (ref.current) ref.current.rotation.x = Math.sin(clock.elapsedTime * 2.2) * (0.05 + (1 - wet) * 0.09);
  });
  return (
    <group ref={ref}>
      <group scale={[scale * 1.8, scale, scale]}>
        <primitive object={object} position={offset} />
      </group>
    </group>
  );
}

function WashingCorner({ sim, selected, onTap }: { sim: Water; selected: boolean; onTap: (id: Station) => void }) {
  const { where, wet } = sim.cloth;
  const tap = () => {
    playSound("tap");
    onTap("cloth");
  };
  return (
    <group
      onClick={(e) => {
        e.stopPropagation();
        if (!wasDrag(e)) tap();
      }}
    >
      {[3.35, 5.45].map((x) => (
        // The kit's pillar is slimmed into a washing-line post.
        <group key={x} position={[x, 0, -0.1]} scale={[0.45, 1, 0.45]}>
          <Fit model={LAB.post} />
        </group>
      ))}
      <mesh position={[4.4, LINE_Y, -0.1]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.018, 0.018, 2.1, 6]} />
        <meshStandardMaterial color="#e9ddc3" />
      </mesh>
      {where === "line" && (
        <group position={[4.4, LINE_Y, -0.1]}>
          <Safe>
            <HangingCloth wet={wet} />
          </Safe>
          {wet > 0 && <Motes count={16} radius={0.35} from={-0.6} to={0.9} speed={0.4} size={0.05} colour="#dff3ff" opacity={0.6} spread={0.35} />}
          {wet > 0.55 && <Motes count={5} radius={0.25} from={-1.2} to={-2.2} speed={1.1} size={0.035} colour="#2e9bea" opacity={0.9} />}
        </group>
      )}
      <Fit model={LAB.bucket} position={[4.45, 0, 1.25]} />
      {where === "bucket" && (
        <mesh position={[4.45, 0.62, 1.25]} rotation={[0.08, 0.5, 0.05]} castShadow>
          <boxGeometry args={[0.55, 0.12, 0.4]} />
          <meshStandardMaterial color={`#${DRY.clone().lerp(WET, wet).getHexString()}`} roughness={1} />
        </mesh>
      )}
      <Fit model={LAB.box} position={[5.75, 0, -1]} />
      <Hitbox size={0.9} y={0.4} />
      <Label position={[4.4, LINE_Y + 0.4, -0.1]} zIndexRange={[10, 0]}>
        <button type="button" className={`sign ${selected ? "sign-on" : ""}`} aria-pressed={selected} onClick={tap}>
          {wet === 0 ? "Dry cloth" : `Wet cloth ${Math.ceil(wet * 100)}%`} · {CLOTH_SIGN[where]}
        </button>
      </Label>
    </group>
  );
}

function Sun({ selected, onTap }: { selected: boolean; onTap: (id: Station) => void }) {
  const rays = useRef<Group>(null);
  useFrame((_, dt) => {
    if (rays.current) rays.current.rotation.z += dt * 0.25;
  });
  const tap = () => {
    playSound("tap");
    onTap("sun");
  };
  return (
    <group
      position={[6.1, 3.6, -3]}
      onClick={(e) => {
        e.stopPropagation();
        if (!wasDrag(e)) tap();
      }}
    >
      <mesh>
        <sphereGeometry args={[0.42, 24, 24]} />
        <meshBasicMaterial color="#ffd23c" fog={false} toneMapped={false} />
      </mesh>
      <group ref={rays}>
        {Array.from({ length: 10 }, (_, i) => {
          const angle = (i / 10) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(angle) * 0.68, Math.sin(angle) * 0.68, 0]} rotation={[0, 0, angle]}>
              <boxGeometry args={[0.28, 0.07, 0.05]} />
              <meshBasicMaterial color="#ffe27a" fog={false} toneMapped={false} />
            </mesh>
          );
        })}
      </group>
      <Hitbox size={1.4} />
      <Label position={[0, -0.8, 0]} zIndexRange={[10, 0]}>
        <button type="button" className={`sign ${selected ? "sign-on" : ""}`} aria-pressed={selected} onClick={tap}>
          Sun
        </button>
      </Label>
    </group>
  );
}
