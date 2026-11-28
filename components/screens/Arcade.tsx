"use client";

import { ArrowLeft } from "lucide-react";
import { useEffect } from "react";
import { playSound, speak } from "@/lib/audio";
import type { Buddy, Level } from "@/lib/content";
import { htmlGamesFor } from "@/lib/games/html";
import { gamesFor } from "@/lib/games/library";
import { ChunkyButton } from "../ui/ChunkyButton";

/** All the games for the child's class. */
export function Arcade({ level, buddy, onPlay, onPlayHtml, onBack }: { level: Level; buddy: Buddy; onPlay: (id: string) => void; /** Opens a game that is a web page. */ onPlayHtml: (id: string) => void; onBack: () => void }) {
  useEffect(() => {
    speak("Which game shall we play?", buddy.id);
  }, [buddy.id]);
  return (
    <main className="arcade">
      <header className="flex w-full max-w-5xl items-center gap-3 pr-20">
        <ChunkyButton round light label="Back to the village" onClick={onBack}>
          <ArrowLeft className="size-8" strokeWidth={3} />
        </ChunkyButton>
        <h1 className="rounded-full bg-white px-6 py-2 text-3xl font-bold shadow-lg sm:text-4xl">{level.name} games</h1>
      </header>
      <ul className="grid w-full max-w-5xl gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[...gamesFor(level.id).map((game) => ({ game, html: false })), ...htmlGamesFor(level.id).map((game) => ({ game, html: true }))].map(({ game, html }) => (
          <li key={game.id}>
            <button
              type="button"
              data-say={`${game.title}. ${game.about}.`}
              onClick={() => {
                playSound("magic");
                if (html) onPlayHtml(game.id);
                else onPlay(game.id);
              }}
              className="game-card"
            >
              <span className="text-6xl" aria-hidden>
                {game.emoji}
              </span>
              <strong>{game.title}</strong>
              <span>{game.about}</span>
              <small>{game.kind}</small>
            </button>
          </li>
        ))}
      </ul>
    </main>
  );
}
