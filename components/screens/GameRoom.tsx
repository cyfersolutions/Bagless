"use client";

import { X } from "lucide-react";
import { useState } from "react";
import type { Buddy } from "@/lib/content";
import type { GameInfo } from "@/lib/games/library";
import { MiniGameScreen } from "../game/MiniGameScreen";
import { ChunkyButton } from "../ui/ChunkyButton";

/** One game from the games page, filling the screen. */
export function GameRoom({ info, buddy, onClose }: { info: GameInfo; buddy: Buddy; onClose: () => void }) {
  const [game] = useState(info.make);
  return (
    <main className="fixed inset-0 flex flex-col gap-2 bg-[#16213e] p-2 sm:p-3">
      <header className="flex items-center gap-3">
        <ChunkyButton round light label="Back to the games" onClick={onClose}>
          <X className="size-8" strokeWidth={3} />
        </ChunkyButton>
        <h1 className="truncate rounded-full bg-white px-5 py-2 text-2xl font-bold">{info.title}</h1>
      </header>
      <section className="relative min-h-0 flex-1">
        <MiniGameScreen game={game} buddy={buddy} onLeave={onClose} />
      </section>
    </main>
  );
}
