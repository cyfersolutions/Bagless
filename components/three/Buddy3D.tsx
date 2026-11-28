"use client";

import type { Buddy } from "@/lib/content";
import { BUDDY_MODELS } from "@/lib/models";
import { Actor, type Clip } from "./Model";

export function Buddy3D({ buddy, clip = "idle", pace }: { buddy: Buddy; clip?: Clip; pace?: number }) {
  return <Actor key={buddy.id} src={BUDDY_MODELS[buddy.id]} height={2.1} clip={clip} pace={pace} />;
}
