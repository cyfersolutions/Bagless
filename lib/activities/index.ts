import type { AnyActivity } from "./engine";
import { JUNIOR_ACTIVITIES } from "./junior";
import { SENIOR_ACTIVITIES } from "./senior";

/** Every hands-on activity, by the name a lesson asks for. The water lab has its own screen. */
export const ACTIVITIES: Record<string, AnyActivity> = { ...JUNIOR_ACTIVITIES, ...SENIOR_ACTIVITIES };
