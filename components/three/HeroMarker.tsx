"use client";

// Marks the child's own buddy, so they can't be mistaken for anyone else in town.

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Group } from "three";

/** A bright blue that stands out on grass, sand and space ground alike. */
const BLUE = "#00c8ff";

/** Taps pass through the marker to whatever is behind it. */
const ignoreTaps = () => null;

/** A glowing circle under the buddy's feet. */
export function HeroRing() {
  const ref = useRef<Group>(null);
  useFrame(({ clock }) => ref.current?.scale.setScalar(1 + Math.sin(clock.elapsedTime * 3.2) * 0.07));
  return (
    <group ref={ref} position={[0, 0.11, 0]} rotation-x={-Math.PI / 2}>
      <mesh raycast={ignoreTaps}>
        <circleGeometry args={[0.74, 40]} />
        <meshBasicMaterial color={BLUE} transparent opacity={0.35} depthWrite={false} />
      </mesh>
      <mesh raycast={ignoreTaps}>
        <ringGeometry args={[0.74, 0.96, 48]} />
        <meshBasicMaterial color={BLUE} toneMapped={false} />
      </mesh>
      <mesh raycast={ignoreTaps}>
        <ringGeometry args={[0.96, 1.07, 48]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </mesh>
    </group>
  );
}

/** A little arrow bobbing above the buddy's head. */
export function HeroArrow() {
  const ref = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.position.y = 2.72 + Math.abs(Math.sin(clock.elapsedTime * 3.2)) * 0.2;
    ref.current.rotation.y = clock.elapsedTime * 1.6;
  });
  return (
    <group ref={ref} position={[0, 2.72, 0]} rotation-x={Math.PI}>
      <mesh raycast={ignoreTaps}>
        <coneGeometry args={[0.24, 0.36, 4]} />
        <meshStandardMaterial color={BLUE} emissive={BLUE} emissiveIntensity={0.55} />
      </mesh>
    </group>
  );
}

/** Both together, for walking round the town. */
export const HeroMarker = () => (
  <>
    <HeroRing />
    <HeroArrow />
  </>
);
