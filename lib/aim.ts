// Turns an arm so that it points at something. It works from where the bones
// are, so it doesn't depend on how a character's skeleton happens to be built.

import { Quaternion, Vector3, type Object3D } from "three";

const from = new Vector3();
const have = new Vector3();
const want = new Vector3();
const turn = new Quaternion();
const world = new Quaternion();
const parent = new Quaternion();

/** Rotates `bone` so the line from it to `tip` heads towards `target`. All in world space. */
export function aimBone(bone: Object3D, tip: Vector3, target: Vector3) {
  bone.getWorldPosition(from);
  have.copy(tip).sub(from).normalize();
  want.copy(target).sub(from).normalize();
  turn.setFromUnitVectors(have, want);
  bone.getWorldQuaternion(world).premultiply(turn);
  bone.parent!.getWorldQuaternion(parent).invert();
  bone.quaternion.copy(parent.multiply(world));
  bone.updateWorldMatrix(false, true);
}

const tip = new Vector3();
const elbow = new Vector3();
const shoulder = new Vector3();

/**
 * Points a whole arm at `target` and returns where the hand ends up. The packs
 * have no hand bone: the lower arm runs along its own up axis, about as long
 * as the upper arm.
 */
export function pointArm(upper: Object3D, lower: Object3D, target: Vector3, hand: Vector3) {
  lower.getWorldPosition(elbow);
  aimBone(upper, elbow, target);
  upper.getWorldPosition(shoulder);
  lower.getWorldPosition(elbow);
  const length = elbow.distanceTo(shoulder);
  const alongBone = () => tip.set(0, 1, 0).applyQuaternion(lower.getWorldQuaternion(world)).multiplyScalar(length).add(lower.getWorldPosition(elbow));
  aimBone(lower, alongBone(), target);
  return hand.copy(alongBone());
}
