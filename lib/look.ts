// KG has a bright, smooth cartoon look with fewer things in it. Older classes
// keep the calmer, more natural colours. Only one class is on screen at a time.

import type { BuddyId } from "./content";
import { WORLDS, type SignColours, type World } from "./worlds";

let bright = false;

export const setBright = (on: boolean) => {
  bright = on;
};

export const isBright = () => bright;

/** Lettering for early readers: very dark letters on cream. */
const CLEAR_SIGN: SignColours = { frame: "#ff9f3d", planks: ["#fffdf3", "#fffdf3"], ink: "#16213e", shadow: "#fffdf3", side: "#d9761a" };

type Palette = { sky: string; ground: string; road: string; verge: string; yard: string };

const BRIGHT: Record<BuddyId, Palette> = {
  wizard: { sky: "#8fd8ff", ground: "#86da55", road: "#ffe39a", verge: "#f6c453", yard: "#ffeab2" },
  cowboy: { sky: "#9ae0ff", ground: "#ffd873", road: "#f0a95c", verge: "#df8f45", yard: "#ffcf8a" },
  doctor: { sky: "#a9e6ff", ground: "#90e06c", road: "#fff0c4", verge: "#ffcf70", yard: "#fff4d2" },
  astronaut: { sky: "#3f52c4", ground: "#9b86f5", road: "#d3c9ff", verge: "#7561d9", yard: "#c3b5ff" },
};

/** Flat, clean colour in place of speckled ground, and a clear sunny light. */
function cartoon(world: World): World {
  const p = BRIGHT[world.id];
  return {
    ...world,
    sky: p.sky,
    light: { sky: "#ffffff", ground: "#b9d9a0", fill: 1.35, sun: "#fffaf0", strength: 1.55 },
    ground: { base: p.ground, specks: [], road: { base: p.road, specks: [] }, verge: p.verge, yard: p.yard },
    paving: false,
    sign: CLEAR_SIGN,
  };
}

const CARTOON = Object.fromEntries(Object.values(WORLDS).map((w) => [w.id, cartoon(w)])) as Record<BuddyId, World>;

/** The buddy's village, in the colours for the current class. */
export const getWorld = (id: BuddyId): World => (bright ? CARTOON[id] : WORLDS[id]);
