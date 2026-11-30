// Where a living letter's face, arms and legs go. Every letter has a different
// shape, so the places are worked out from the letter's own ink: the eyes and
// mouth must sit on solid parts, not in a gap such as the middle of a U.

/** The letter drawn on a grid. `ink[y * width + x]` is true where it is solid. Row 0 is the top. */
export type Ink = { width: number; height: number; ink: boolean[] };

/** All positions are shares of the grid: x from the left, y from the top. */
export type Body = {
  box: { left: number; right: number; top: number; bottom: number };
  /** The two eyes, left then right, and their size as a share of the grid's height. */
  eyes: [[number, number], [number, number]];
  eye: number;
  mouth: [number, number];
  mouthWidth: number;
  /** Where the arms leave the sides, and the legs leave the bottom. */
  arms: [[number, number], [number, number]];
  legs: [[number, number], [number, number]];
};

export function bodyOf({ width, height, ink }: Ink): Body {
  const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < width && y < height && ink[Math.floor(y) * width + Math.floor(x)];
  let left = width;
  let right = 0;
  let top = height;
  let bottom = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!ink[y * width + x]) continue;
      left = Math.min(left, x);
      right = Math.max(right, x + 1);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y + 1);
    }
  }
  if (right <= left) [left, right, top, bottom] = [0, width, 0, height];
  const w = right - left;
  const h = bottom - top;
  const size = Math.max(w, h);

  /** How much of a round patch is solid, 0 to 1. */
  const cover = (cx: number, cy: number, rx: number, ry: number) => {
    let hit = 0;
    let all = 0;
    for (let i = -4; i <= 4; i++) {
      for (let j = -4; j <= 4; j++) {
        if ((i * i + j * j) / 16 > 1) continue;
        all += 1;
        if (solid(cx + (i / 4) * rx, cy + (j / 4) * ry)) hit += 1;
      }
    }
    return hit / all;
  };

  const eyeR = size * 0.085;
  const middle = left + w / 2;
  // Try pairs of places for the eyes: level with each other, high up, either side of the middle.
  let best = { score: -Infinity, y: top + h * 0.35, a: middle - eyeR * 1.2, b: middle + eyeR * 1.2 };
  for (let fy = 0.1; fy <= 0.62; fy += 0.02) {
    const y = top + h * fy;
    for (let gap = eyeR * 2.1; gap <= w; gap += w / 24) {
      for (let shift = -0.22; shift <= 0.22; shift += 0.04) {
        const a = middle + shift * w - gap / 2;
        const b = a + gap;
        const onInk = Math.min(cover(a, y, eyeR * 0.8, eyeR * 0.8), cover(b, y, eyeR * 0.8, eyeR * 0.8));
        // Solid ink matters most. After that: close together, near the middle and fairly high.
        const score = onInk * 10 - Math.abs(gap - eyeR * 2.6) / size - Math.abs(shift) * 1.5 - Math.abs(fy - 0.3) * 1.2;
        if (score > best.score) best = { score, y, a, b };
      }
    }
  }

  const mouthWidth = size * 0.2;
  const between = (best.a + best.b) / 2;
  let mouth = { score: -Infinity, x: between, y: best.y + eyeR * 2.4 };
  for (let y = best.y + eyeR * 1.7; y <= bottom - size * 0.05; y += size / 60) {
    for (let x = left + mouthWidth / 2; x <= right - mouthWidth / 2; x += w / 40) {
      const score = cover(x, y, mouthWidth * 0.45, size * 0.05) * 10 - Math.abs(x - between) / (size * 0.12) - Math.abs(y - best.y - eyeR * 2.5) / (size * 0.1);
      if (score > mouth.score) mouth = { score, x, y };
    }
  }

  /** The outermost solid point on one side, at or near a height. */
  const side = (fy: number, from: -1 | 1): [number, number] => {
    for (let step = 0; step < h; step++) {
      for (const y of [top + h * fy + step, top + h * fy - step]) {
        for (let i = 0; i < w; i++) {
          const x = from < 0 ? left + i : right - 1 - i;
          // Only count ink near that side, so an arm never starts in the middle.
          if (i < w * 0.35 && solid(x, y)) return [x + 0.5, y];
        }
      }
    }
    return [from < 0 ? left : right, top + h * fy];
  };

  /** The lowest solid point in a column, looking sideways until one is near the bottom. */
  const foot = (fx: number): [number, number] => {
    let found: [number, number] = [left + w * fx, bottom];
    let lowest = -1;
    for (let dx = -w * 0.25; dx <= w * 0.25; dx++) {
      const x = left + w * fx + dx;
      for (let y = bottom - 1; y >= top; y--) {
        if (!solid(x, y)) continue;
        const score = y - Math.abs(dx) * 0.35;
        if (score > lowest) {
          lowest = score;
          found = [x, y];
        }
        break;
      }
    }
    return found;
  };

  const share = ([x, y]: [number, number]): [number, number] => [x / width, y / height];
  let legs: [[number, number], [number, number]] = [foot(0.28), foot(0.72)];
  // A letter standing on one stem, such as P or I, gets its two legs close together under it.
  if (Math.abs(legs[1][0] - legs[0][0]) < size * 0.14) {
    const centre = (legs[0][0] + legs[1][0]) / 2;
    const low = Math.max(legs[0][1], legs[1][1]);
    legs = [
      [centre - size * 0.07, low],
      [centre + size * 0.07, low],
    ];
  }

  return {
    box: { left: left / width, right: right / width, top: top / height, bottom: bottom / height },
    eyes: [share([best.a, best.y]), share([best.b, best.y])],
    eye: eyeR / height,
    mouth: share([mouth.x, mouth.y]),
    mouthWidth: mouthWidth / width,
    arms: [share(side(0.58, -1)), share(side(0.58, 1))],
    legs: [share(legs[0]), share(legs[1])],
  };
}
