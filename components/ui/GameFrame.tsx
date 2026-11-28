"use client";

import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import type { HtmlGame } from "@/lib/games/html";

/**
 * A web-page game, shown full screen over the app, with a way back to the Games list.
 * The camera is not allowed here. Sound is, once the child has tapped something in the game.
 */
export function GameFrame({ game, onClose }: { game: HtmlGame; onClose: () => void }) {
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-white" role="dialog" aria-modal="true" aria-label={game.title}>
      <div className="dashboard-bar flex shrink-0 items-center gap-4 px-3 pt-2 pb-3">
        <button type="button" onClick={onClose} className="back-key">
          <ArrowLeft className="size-6" strokeWidth={3} /> Back to games
        </button>
        <h2 className="text-2xl font-bold text-[#2b2350]">
          <span aria-hidden>{game.emoji}</span> {game.title}
        </h2>
      </div>
      <div className="relative min-h-0 flex-1">
        <iframe
          src={game.src}
          title={game.title}
          allow="autoplay"
          // So the arrow keys work straight away, without tapping the game first.
          onLoad={(e) => {
            setLoaded(true);
            e.currentTarget.focus();
          }}
          className="size-full border-0"
        />
        {!loaded && (
          <p role="status" className="absolute inset-0 grid place-items-center bg-white text-2xl font-semibold text-[#2a62b8]">
            Getting your game ready…
          </p>
        )}
      </div>
    </div>
  );
}
