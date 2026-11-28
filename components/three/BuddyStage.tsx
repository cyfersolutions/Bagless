"use client";

import { Canvas } from "@react-three/fiber";
import type { Buddy } from "@/lib/content";
import { Buddy3D } from "./Buddy3D";
import type { Clip } from "./Model";

/** A small 3D window showing one buddy. */
export default function BuddyStage({ buddy, clip = "idle", portrait }: { buddy: Buddy; clip?: Clip; portrait?: boolean }) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ fov: 32, position: portrait ? [0, 1.7, 3.1] : [0, 1.5, 5.4] }}
      onCreated={({ camera }) => camera.lookAt(0, portrait ? 1.45 : 1.15, 0)}
    >
      <hemisphereLight args={["#ffffff", "#8a8070", 1.6]} />
      <directionalLight position={[3, 6, 5]} intensity={1.8} color="#ffe6c4" />
      <Buddy3D buddy={buddy} clip={clip} />
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.8, 32]} />
        <meshBasicMaterial color="#2b2350" transparent opacity={0.14} />
      </mesh>
    </Canvas>
  );
}
