"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, type RefObject } from "react";
import { MathUtils, Vector3, type DirectionalLight } from "three";
import { CAMERA_MAX_Z, CAMERA_MIN_Z, pathX } from "./layout";

/**
 * `follow` keeps the camera on the walking buddy until the child drags the view.
 * `x` is how far the child has panned sideways. `side` leans towards the house
 * in view (-1 left, 1 right) so that all its lessons are on screen.
 */
export type CameraGoal = { z: number; x: number; side: number; zoom: number; follow: boolean };

export const clampCameraZ = (z: number) => MathUtils.clamp(z, CAMERA_MIN_Z, CAMERA_MAX_Z);

/**
 * Mobile-game camera: swipe down to travel up the path, sideways to look around,
 * pinch to zoom. It also carries the sun, so shadows stay sharp.
 */
export function CameraRig({ goal, sunColor, sunStrength }: { goal: RefObject<CameraGoal>; sunColor: string; sunStrength: number }) {
  const element = useThree((s) => s.gl.domElement);
  const look = useRef<{ x: number; z: number } | null>(null);
  const sun = useRef<DirectionalLight>(null);
  const aim = useRef(new Vector3());

  useEffect(() => {
    const pointers = new Map<number, { x: number; y: number; travelled: number }>();
    let pinch = 0;
    const clampZoom = (z: number) => MathUtils.clamp(z, 0.65, 1.3);
    const travel = (dz: number, dx = 0) => {
      goal.current.z = clampCameraZ(goal.current.z + dz);
      goal.current.x = MathUtils.clamp(goal.current.x + dx, -9, 9);
    };
    const distance = () => {
      const [a, b] = [...pointers.values()];
      return Math.hypot(a.x - b.x, a.y - b.y);
    };

    const down = (e: PointerEvent) => {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, travelled: 0 });
      if (pointers.size === 2) pinch = distance();
    };
    const move = (e: PointerEvent) => {
      const last = pointers.get(e.pointerId);
      if (!last) return;
      const dx = e.clientX - last.x;
      const dy = e.clientY - last.y;
      const travelled = last.travelled + Math.hypot(dx, dy);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, travelled });
      if (pointers.size === 1) {
        if (travelled > 8) goal.current.follow = false;
        travel((-dy * 34) / element.clientHeight, (-dx * 22) / element.clientHeight);
      } else if (pointers.size === 2) {
        const next = distance();
        if (pinch > 0 && next > 0) goal.current.zoom = clampZoom((goal.current.zoom * pinch) / next);
        pinch = next;
      }
    };
    const up = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      // Trackpad pinch arrives as a wheel event with the Control key set.
      if (e.ctrlKey) goal.current.zoom = clampZoom(goal.current.zoom + e.deltaY * 0.01);
      else {
        goal.current.follow = false;
        travel(e.deltaY * 0.025, e.deltaX * 0.018);
      }
    };
    const key = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return; // the child is typing
      const dz = e.key === "ArrowUp" ? -4 : e.key === "ArrowDown" ? 4 : 0;
      const dx = e.key === "ArrowLeft" ? -3 : e.key === "ArrowRight" ? 3 : 0;
      if (dz || dx) {
        goal.current.follow = false;
        travel(dz, dx);
      }
    };

    element.addEventListener("pointerdown", down);
    element.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    window.addEventListener("keydown", key);
    return () => {
      element.removeEventListener("pointerdown", down);
      element.removeEventListener("wheel", wheel);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("keydown", key);
    };
  }, [element, goal]);

  useFrame(({ camera, size }, dt) => {
    const aspect = size.width / size.height;
    // Narrow screens need the camera further back.
    const fit = MathUtils.clamp(1.15 / aspect, 1, 1.75);
    const lean = goal.current.side * MathUtils.clamp(4.6 + (1.35 - aspect) * 5.5, 3.4, 8.2);
    const d = goal.current.zoom * fit;
    const ease = 1 - Math.exp(-4.5 * Math.min(dt, 0.05));
    const targetX = pathX(goal.current.z - 3) * 0.5 + goal.current.x + lean;
    look.current ??= { x: targetX, z: goal.current.z };
    look.current.x = MathUtils.lerp(look.current.x, targetX, ease);
    look.current.z = MathUtils.lerp(look.current.z, goal.current.z, ease);
    const { x } = look.current;
    const z = look.current.z - 3;
    camera.position.set(x, 1 + 13 * d, z + 18.5 * d);
    camera.lookAt(x, 1, z);
    if (sun.current) {
      sun.current.position.set(x + 16, 20, z + 10);
      aim.current.set(x, 0, z);
      sun.current.target.position.copy(aim.current);
      sun.current.target.updateMatrixWorld();
    }
  });

  return (
    <directionalLight
      ref={sun}
      color={sunColor}
      intensity={sunStrength}
      castShadow
      shadow-mapSize={[2048, 2048]}
      shadow-camera-left={-28}
      shadow-camera-right={28}
      shadow-camera-top={30}
      shadow-camera-bottom={-30}
      shadow-bias={-0.0004}
      shadow-normalBias={0.02}
    />
  );
}
