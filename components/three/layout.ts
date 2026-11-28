// The village map. The path starts at the bottom of the screen (+z) and climbs away (-z).

export type Point = [x: number, z: number];

export const pathX = (z: number) => Math.sin(z * 0.13) * 2.6;

export const START_Z = 11;
export const END_Z = -72;
export const RIVER_Z = -22.5;
/** How far the camera may travel along the path. */
export const CAMERA_MIN_Z = -60;
export const CAMERA_MAX_Z = 8;

const HOUSE_Z = [0, -15, -32, -47, -62];

/** Chapter buildings, alternating left and right of the path. */
export const SPOTS: Point[] = HOUSE_Z.map((z, i) => [pathX(z) + (i % 2 ? 1 : -1) * 8.2, z]);

export const sideOf = (i: number) => (i % 2 ? 1 : -1);

/** The front door of house `i`. */
export const doorstep = (i: number): Point => [SPOTS[i][0] - sideOf(i) * 0.45, SPOTS[i][1] + 2.1];

export const onPath = (z: number): Point => {
  const clamped = Math.min(START_Z, Math.max(END_Z, z));
  return [pathX(clamped), clamped];
};

/** Walk to the path, follow its bends, then step off at the destination. */
export function route(from: Point, to: Point): Point[] {
  const points: Point[] = [];
  const direction = Math.sign(to[1] - from[1]);
  if (Math.abs(to[1] - from[1]) > 4) {
    for (let z = from[1] + direction; (to[1] - z) * direction > 1.5; z += direction * 1.5) points.push(onPath(z));
  }
  points.push(to);
  return points;
}

/** The buddy climbs over the bridge instead of walking through it. */
export const groundHeight = (x: number, z: number) => {
  const across = Math.abs(z - RIVER_Z);
  return across < 2.6 && Math.abs(x - pathX(z)) < 2 ? Math.cos((across / 2.6) * (Math.PI / 2)) * 0.75 : 0;
};

/** Repeatable "random" numbers, so the village looks the same on every visit. */
export const noise = (n: number) => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};
