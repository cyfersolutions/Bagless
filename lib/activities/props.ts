// Short names for the models that activities use, sized to fit on a mat.

import { animal, character, fantasy, food, medieval, nature, town } from "../models";
import type { Model } from "../worlds";
import type { Show } from "./engine";

/** Food and kitchen things. `w` is the widest side, `h` the tallest it may be. */
/** These point at the camera as they come, so they are turned side-on. */
const SIDEWAYS = ["banana", "fish"];

export const eat = (name: string, w = 0.85, h = 0.9): Model => ({ src: food(name), w, h, turn: SIDEWAYS.includes(name) ? Math.PI / 2 : 0 });
export const wild = (name: string, h: number, w?: number): Model => ({ src: nature(name), h, w });
export const prop = (name: string, h: number, w?: number): Model => ({ src: fantasy(name), h, w });
export const old = (name: string, h: number, w?: number): Model => ({ src: medieval(name), h, w });
export const kit = (name: string, h: number, w?: number): Model => ({ src: town(name), h, w });

export const foodShow = (name: string, w?: number, h?: number): Show => ({ model: eat(name, w, h) });
export const beast = (name: string, height = 1.1): Show => ({ actor: animal(name), height });
export const folk = (name: string, height = 1.5): Show => ({ actor: character(name), height });
