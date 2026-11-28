"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Group } from "three";

const PUFFS: [number, number, number, number][] = [
  [0, 0, 0, 1],
  [1.1, -0.2, 0.1, 0.75],
  [-1.1, -0.25, 0, 0.7],
  [0.45, 0.4, -0.2, 0.7],
];

const CLOUDS: [number, number, number, number][] = [
  [-20, 12, -48, 2.2],
  [-6, 17, -60, 2.8],
  [13, 13, -52, 2],
  [27, 18, -62, 2.6],
];

/** Round, white cartoon clouds that drift slowly. */
export function Clouds() {
  const ref = useRef<Group>(null);
  useFrame((_, dt) => {
    ref.current?.children.forEach((cloud) => {
      cloud.position.x += dt * 0.35;
      if (cloud.position.x > 40) cloud.position.x -= 80;
    });
  });
  return (
    <group ref={ref}>
      {CLOUDS.map(([x, y, z, size]) => (
        <group key={x} position={[x, y, z]} scale={size}>
          {PUFFS.map(([px, py, pz, r]) => (
            <mesh key={px} position={[px, py, pz]}>
              <sphereGeometry args={[r, 20, 16]} />
              <meshBasicMaterial color="#ffffff" fog={false} toneMapped={false} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}
