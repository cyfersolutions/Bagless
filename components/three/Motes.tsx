"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import { Color, Object3D, type InstancedMesh } from "three";
import { noise } from "./layout";

type MotesProps = {
  count: number;
  radius: number;
  from: number;
  to: number;
  /** Trips per second. */
  speed: number;
  size: number;
  colour: string;
  opacity: number;
  /** How far they drift apart on the way. */
  spread?: number;
  grow?: boolean;
};

const dummy = new Object3D();

/** Small round things on the move: bubbles, mist, snow and rising vapour. */
export function Motes({ count, radius, from, to, speed, size, colour, opacity, spread = 0, grow }: MotesProps) {
  const ref = useRef<InstancedMesh>(null);
  const tint = useMemo(() => new Color(colour), [colour]);
  const place = (time: number) => {
    const mesh = ref.current;
    if (!mesh) return;
    for (let i = 0; i < count; i++) {
      const phase = (time * speed * (0.75 + noise(i + 3) * 0.5) + noise(i)) % 1;
      const angle = noise(i + 1) * Math.PI * 2;
      const out = Math.sqrt(noise(i + 2)) * (radius + spread * phase);
      dummy.position.set(Math.cos(angle) * out + Math.sin(time * 2 + i) * 0.03, from + (to - from) * phase, Math.sin(angle) * out);
      // They shrink away at the end of the trip instead of popping out.
      dummy.scale.setScalar(size * (grow ? 0.5 + phase : 1) * Math.min(1, (1 - phase) * 4, phase * 6));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
  useLayoutEffect(() => place(0));
  useFrame(({ clock }) => place(clock.elapsedTime));
  return (
    <instancedMesh key={count} ref={ref} args={[undefined, undefined, count]} frustumCulled={false}>
      <sphereGeometry args={[1, 8, 8]} />
      <meshBasicMaterial color={tint} transparent opacity={opacity} depthWrite={false} />
    </instancedMesh>
  );
}
