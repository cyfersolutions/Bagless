"use client";

import { useAnimations, useGLTF } from "@react-three/drei";
import { Component, Suspense, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import {
  Box3,
  CanvasTexture,
  Color,
  InstancedMesh,
  LoopOnce,
  LoopRepeat,
  Matrix4,
  Object3D,
  Vector3,
  type Group,
  type Material,
  type Mesh,
  type MeshStandardMaterial,
  type Texture,
} from "three";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { isBright } from "@/lib/look";
import { SKIN_TONES } from "@/lib/models";

/* ---------- A calmer, more natural palette ---------- */

/** Replaces the Nature Kit's mint greens, matched by its material names. */
const NATURE_COLOURS: Record<string, string> = {
  leafsGreen: "#55792c",
  leafsDark: "#365a27",
  leafsFall: "#b06a24",
  grass: "#5d8330",
  woodBark: "#5f4029",
  woodBarkDark: "#47301f",
  wood: "#8a603a",
  woodDark: "#604127",
  woodInner: "#b58b58",
  stone: "#9a948a",
  stoneDark: "#79746b",
  dirt: "#8b7c66",
  colorRed: "#a93c2c",
  colorYellow: "#d3a22b",
  colorPurple: "#76539a",
};

/** KG: clean, sunny cartoon colours. */
const BRIGHT_COLOURS: Record<string, string> = {
  leafsGreen: "#3fc24a",
  leafsDark: "#2a9e45",
  leafsFall: "#ffa22e",
  grass: "#6fd13f",
  woodBark: "#a9652f",
  woodBarkDark: "#8a4f22",
  wood: "#d08a46",
  woodDark: "#a5622c",
  woodInner: "#f4c987",
  stone: "#cfd6e4",
  stoneDark: "#aab4c8",
  dirt: "#e0ad6b",
  colorRed: "#ff4f5e",
  colorYellow: "#ffd21f",
  colorPurple: "#a467e6",
};

const graded = new WeakMap<Texture, Texture>();

function toHsl(r: number, g: number, b: number): [number, number, number] {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

function fromHsl(h: number, s: number, l: number): [number, number, number] {
  const a = s * Math.min(l, 1 - l);
  const channel = (n: number) => {
    const k = (n + h / 30) % 12;
    return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return [channel(0), channel(8), channel(4)];
}

/**
 * The Town Kit paints every piece from one palette image. This recolours a copy:
 * teal roofs become slate, lavender walls weathered stone, reds brick and
 * orange wood dark timber.
 */
function weathered(source: Texture): Texture {
  const done = graded.get(source);
  if (done) return done;
  const image = source.image as HTMLImageElement;
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(image, 0, 0);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < pixels.data.length; i += 4) {
    let [h, s, l] = toHsl(pixels.data[i] / 255, pixels.data[i + 1] / 255, pixels.data[i + 2] / 255);
    if (h >= 135 && h < 195) [h, s, l] = [212, 0.17, l * 0.66];
    else if (h >= 195 && h < 285 && l > 0.3) [h, s, l] = [36, 0.13, l * 0.9];
    else if (h >= 330 || h < 8) [h, s, l] = [8, s * 0.65, l * 0.7];
    else if (h >= 8 && h < 45) [s, l] = [s * 0.8, l * 0.72];
    else s *= 0.7;
    const [r, g, b] = fromHsl(h, s, l);
    pixels.data.set([r * 255, g * 255, b * 255], i);
  }
  ctx.putImageData(pixels, 0, 0);
  const texture = new CanvasTexture(canvas);
  texture.flipY = source.flipY;
  texture.colorSpace = source.colorSpace;
  texture.wrapS = source.wrapS;
  texture.wrapT = source.wrapT;
  texture.magFilter = source.magFilter;
  graded.set(source, texture);
  graded.set(texture, texture);
  return texture;
}

/** Each material as it came in the file, so the look can be changed back and forth. */
const originals = new WeakMap<Material, { color: Color; map: Texture | null; roughness: number }>();
const looks = new WeakMap<Material, boolean>();

/** Adjusts the loaded materials for the current look. The files on disk are never changed. */
function restyle(scene: Object3D, src: string, bright: boolean) {
  scene.traverse((node) => {
    const mesh = node as Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    [mesh.material].flat().forEach((material) => {
      if (looks.get(material) === bright) return;
      looks.set(material, bright);
      const m = material as MeshStandardMaterial;
      if (!m.isMeshStandardMaterial) return;
      let first = originals.get(m);
      if (!first) {
        first = { color: m.color.clone(), map: m.map, roughness: m.roughness };
        originals.set(m, first);
      }
      m.color.copy(first.color);
      m.map = first.map;
      // Fully metallic exports look almost black without a reflection map.
      m.metalness = 0;
      m.roughness = bright ? 0.72 : Math.max(first.roughness, 0.85);
      if (src.includes("nature-kit") && !m.map) {
        const colour = (bright ? BRIGHT_COLOURS : NATURE_COLOURS)[m.name];
        if (colour) m.color.set(colour);
      }
      // Other Kenney kits also call their material "colormap", so check which pack this is.
      if (!bright && src.includes("fantasy-town-kit") && m.name === "colormap" && m.map) m.map = weathered(m.map);
      const person = /characters\/glTF\/(\w+)\.gltf/.exec(src)?.[1];
      if (person && SKIN_TONES[person]) {
        if (m.name === "Skin") m.color.set(SKIN_TONES[person]);
        if (m.name === "Face") m.color.set("#33231c");
      }
      m.needsUpdate = true;
    });
  });
}

export function useStyled(src: string) {
  const gltf = useGLTF(src);
  const bright = isBright();
  useMemo(() => restyle(gltf.scene, src, bright), [gltf.scene, src, bright]);
  return gltf;
}

/** A missing or broken file leaves a gap instead of taking down the village. */
class ModelBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export const Safe = ({ children }: { children: ReactNode }) => (
  <ModelBoundary>
    <Suspense fallback={null}>{children}</Suspense>
  </ModelBoundary>
);

type Vec3 = [number, number, number];
type KitProps = { src: string; position?: Vec3; turn?: number; scale?: number | Vec3 };

/** One still piece from a kit, at the kit's own size and anchor point. */
export function Kit(props: KitProps) {
  return (
    <Safe>
      <Piece {...props} />
    </Safe>
  );
}

function Piece({ src, position, turn = 0, scale = 1 }: KitProps) {
  const { scene } = useStyled(src);
  const object = useMemo(() => scene.clone(true), [scene]);
  return <primitive object={object} position={position} rotation-y={turn} scale={scale} />;
}

export type Placement = { x: number; y?: number; z: number; turn?: number; scale: number };

type ScatterProps = {
  src: string;
  items: Placement[];
  shadows?: boolean;
  /** Treat each `scale` as a height in world units, whatever size the file is. */
  byHeight?: boolean;
};

/** Many copies of one model for the cost of a single draw per part. */
export function Scattered({ src, items, shadows = true, byHeight = false }: ScatterProps) {
  return (
    <Safe>
      <Copies src={src} items={items} shadows={shadows} byHeight={byHeight} />
    </Safe>
  );
}

function Copies({ src, items, shadows, byHeight }: Required<ScatterProps>) {
  const { scene } = useStyled(src);
  const parts = useMemo(() => {
    scene.updateMatrixWorld(true);
    const found: Mesh[] = [];
    scene.traverse((node) => {
      if ((node as Mesh).isMesh) found.push(node as Mesh);
    });
    return found;
  }, [scene]);
  const sized = useMemo(() => {
    if (!byHeight) return items;
    const height = new Box3().setFromObject(scene).getSize(new Vector3()).y || 1;
    return items.map((item) => ({ ...item, scale: item.scale / height }));
  }, [scene, items, byHeight]);
  return (
    <>
      {parts.map((part) => (
        <Part key={part.uuid} part={part} items={sized} shadows={shadows} />
      ))}
    </>
  );
}

function Part({ part, items, shadows }: { part: Mesh; items: Placement[]; shadows: boolean }) {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new Object3D();
    const matrix = new Matrix4();
    items.forEach((item, i) => {
      dummy.position.set(item.x, item.y ?? 0, item.z);
      dummy.rotation.set(0, item.turn ?? 0, 0);
      dummy.scale.setScalar(item.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, matrix.multiplyMatrices(dummy.matrix, part.matrixWorld));
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [part, items]);
  return <instancedMesh ref={ref} args={[part.geometry, part.material, items.length]} castShadow={shadows} receiveShadow />;
}

export type Clip = "idle" | "walk" | "run" | "happy" | "eat" | "jump" | "sit";

/** Animation names in the character and animal packs, in order of preference. */
const CLIPS: Record<Clip, string[]> = {
  idle: ["Idle"],
  walk: ["Walk"],
  run: ["Run", "Gallop", "Walk"],
  happy: ["Victory", "Wave", "Jump", "Jump_toIdle", "Jump_ToIdle"],
  eat: ["Eating", "Idle"],
  jump: ["Jump", "Jump_Idle", "Run"],
  sit: ["SitDown"],
};

const WEAPONS = ["Pistol"];

type ActorProps = {
  src: string;
  height: number;
  clip?: Clip;
  pace?: number;
  /** New clothes colours, by material name. */
  colors?: Record<string, string>;
};

/** An animated person or animal, scaled to `height` and standing on the ground. */
export function Actor(props: ActorProps) {
  return (
    <Safe>
      <Rig {...props} />
    </Safe>
  );
}

function Rig({ src, height, clip = "idle", pace = 1, colors }: ActorProps) {
  const { scene, animations } = useStyled(src);
  const ref = useRef<Group>(null);
  const { object, scale, offset } = useMemo(() => {
    const object = clone(scene);
    // Some characters come holding a weapon. It is removed for young children.
    WEAPONS.forEach((name) => object.getObjectByName(name)?.removeFromParent());
    // Animated limbs move outside the resting outline, so never cull them.
    object.traverse((node) => {
      node.frustumCulled = false;
    });
    if (colors) {
      object.traverse((node) => {
        const mesh = node as Mesh;
        if (!mesh.isMesh) return;
        // Copies of the materials, so one person's clothes don't change everyone's.
        const dress = (material: Material) => {
          const colour = colors[material.name];
          if (!colour) return material;
          const own = material.clone() as MeshStandardMaterial;
          own.color.set(colour);
          return own;
        };
        mesh.material = Array.isArray(mesh.material) ? mesh.material.map(dress) : dress(mesh.material);
      });
    }
    object.updateMatrixWorld(true);
    const box = new Box3().setFromObject(object);
    const size = box.getSize(new Vector3());
    const centre = box.getCenter(new Vector3());
    return { object, scale: height / (size.y || 1), offset: new Vector3(-centre.x, -box.min.y, -centre.z) };
  }, [scene, height, colors]);
  const { actions } = useAnimations(animations, ref);

  useEffect(() => {
    const name = [...CLIPS[clip], "Idle"].find((n) => actions[n]);
    const action = name ? actions[name] : null;
    if (!action) return;
    // These play through once and stay on their last pose.
    const once = clip === "happy" || clip === "jump" || clip === "sit";
    action.reset().setLoop(once ? LoopOnce : LoopRepeat, once ? 1 : Infinity);
    Object.assign(action, { clampWhenFinished: once });
    action.fadeIn(0.2).play();
    action.setEffectiveTimeScale(pace);
    return () => {
      action.fadeOut(0.2);
    };
  }, [actions, clip, pace]);

  return (
    <group scale={scale}>
      <group ref={ref} position={offset}>
        <primitive object={object} />
      </group>
    </group>
  );
}
