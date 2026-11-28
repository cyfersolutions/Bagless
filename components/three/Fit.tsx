"use client";

import { useLoader } from "@react-three/fiber";
import { useMemo } from "react";
import { Box3, MeshStandardMaterial, NearestFilter, SRGBColorSpace, TextureLoader, Vector3, type Mesh, type Object3D, type Texture } from "three";
import type { Model, Plaque } from "@/lib/worlds";
import { SignPlane } from "./boards";
import { Safe, useStyled } from "./Model";
import { SolidOBJLoader } from "./SolidOBJLoader";

type Vec3 = [number, number, number];

type Props = {
  model: Model;
  position?: Vec3;
  turn?: number;
  /** "front" puts the model's front face at z = 0 instead of its middle. */
  anchor?: "centre" | "front";
};

/**
 * Any model from any pack, resized to fit the box in its description and stood
 * on the ground. The packs use very different units, so nothing is placed raw.
 */
export function Fit(props: Props) {
  const Loader = props.model.src.endsWith(".obj") ? FromObj : FromGltf;
  return (
    <Safe>
      <Loader {...props} />
    </Safe>
  );
}

function FromGltf(props: Props) {
  const { scene } = useStyled(props.model.src);
  return <Placed {...props} source={scene} />;
}

function FromObj(props: Props) {
  const source = useLoader(SolidOBJLoader, props.model.src);
  return props.model.texture ? <Textured {...props} source={source} url={props.model.texture} /> : <Placed {...props} source={source} />;
}

function Textured({ url, ...props }: Props & { source: Object3D; url: string }) {
  const texture = useLoader(TextureLoader, url);
  return <Placed {...props} texture={texture} />;
}

const prepared = new WeakMap<Object3D, Map<string, Object3D>>();

/**
 * A copy with parts removed and materials replaced where the description asks.
 * The loaded original is shared between villages, so it is never changed.
 */
function prepare(source: Object3D, model: Model, texture?: Texture) {
  const key = JSON.stringify([model.hide, model.colors, model.texture]);
  const made = prepared.get(source) ?? new Map<string, Object3D>();
  prepared.set(source, made);
  const done = made.get(key);
  if (done) return done;

  const copy = source.clone(true);
  const unwanted: Object3D[] = [];
  copy.traverse((node) => {
    // Loaders drop dots from names, so compare without them.
    if (model.hide?.some((name) => node.name === name.replaceAll(".", ""))) unwanted.push(node);
  });
  unwanted.forEach((node) => node.removeFromParent());

  const swapped = new Map<string, MeshStandardMaterial>();
  copy.traverse((node) => {
    const mesh = node as Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const swap = (material: Mesh["material"] & { name?: string }) => {
      const name = (material as MeshStandardMaterial).name;
      const colour = model.colors?.[name];
      // OBJ files arrive with placeholder materials, so every one is rebuilt.
      if (!model.src.endsWith(".obj") && !colour) return material as MeshStandardMaterial;
      let next = swapped.get(name);
      if (!next) {
        if (model.src.endsWith(".obj")) {
          if (texture) {
            // A tiny palette image: smoothing would blend its colours together.
            Object.assign(texture, { colorSpace: SRGBColorSpace, magFilter: NearestFilter, minFilter: NearestFilter, generateMipmaps: false });
          }
          next = new MeshStandardMaterial({ name, roughness: 0.9, map: texture ?? null, color: colour ?? (texture ? "#ffffff" : "#b9bec4") });
        } else {
          next = (material as MeshStandardMaterial).clone();
          next.map = null;
          next.color.set(colour!);
        }
        swapped.set(name, next);
      }
      return next;
    };
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(swap) : swap(mesh.material);
  });

  made.set(key, copy);
  return copy;
}

/** A red cross on a white plate, facing front. `unit` is the building's height. */
function RedCross({ position, unit }: { position: Vec3; unit: number }) {
  const arm = unit * 0.2;
  const thick = arm * 0.34;
  const depth = unit * 0.012;
  return (
    <group position={[position[0], position[1], position[2] + depth]}>
      <mesh>
        <boxGeometry args={[arm * 1.35, arm * 1.35, depth]} />
        <meshStandardMaterial color="#ffffff" roughness={0.8} />
      </mesh>
      <group position={[0, 0, depth]}>
        <mesh>
          <boxGeometry args={[arm, thick, depth]} />
          <meshStandardMaterial color="#e0301e" roughness={0.7} />
        </mesh>
        <mesh>
          <boxGeometry args={[thick, arm, depth]} />
          <meshStandardMaterial color="#e0301e" roughness={0.7} />
        </mesh>
      </group>
    </group>
  );
}

function Placed({ source, texture, model, position, turn = 0, anchor = "centre" }: Props & { source: Object3D; texture?: Texture }) {
  const { object, scale, offset, cross } = useMemo(() => {
    const base = prepare(source, model, texture);
    const object = base.clone(true);
    // Measure with the same facing it will be shown with.
    object.rotation.y += model.turn ?? 0;
    object.updateMatrixWorld(true);
    const box = new Box3().setFromObject(object);
    const size = box.getSize(new Vector3());
    const centre = box.getCenter(new Vector3());
    const scale = Math.min(model.h ? model.h / (size.y || 1) : Infinity, model.w ? model.w / (Math.max(size.x, size.z) || 1) : Infinity);
    const offset: Vec3 = [-centre.x, -box.min.y, anchor === "front" ? -box.max.z : -centre.z];
    // Where a red cross goes: the middle of the front wall, a little above halfway up (model units).
    const cross = { at: [centre.x, box.min.y + size.y * 0.6, box.max.z] as Vec3, unit: size.y };
    return { object, scale: Number.isFinite(scale) ? scale : 1, offset, cross };
  }, [source, model, texture, anchor]);

  return (
    <group position={position} rotation-y={turn}>
      <group scale={scale}>
        <group position={offset}>
          <primitive object={object} />
          {model.cross && <RedCross position={cross.at} unit={cross.unit} />}
          {model.plaques?.map((plaque: Plaque) => <SignPlane key={plaque.at.join()} {...plaque} />)}
        </group>
      </group>
    </group>
  );
}
