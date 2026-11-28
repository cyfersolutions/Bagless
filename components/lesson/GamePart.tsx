"use client";

import { useEffect, useState } from "react";
import { ACTIVITIES } from "@/lib/activities";
import { speak } from "@/lib/audio";
import type { Buddy, Game, Lesson } from "@/lib/content";
import { JUNIOR_MISSIONS, MISSIONS } from "@/lib/labs/water";
import { MiniGameScreen } from "../game/MiniGameScreen";
import { MissionLab } from "../lab/MissionLab";
import { WaterLab } from "../lab/WaterLab";
import { ChoiceRounds } from "./ChoiceRounds";

/** Part 2: the games and hands-on missions. The child must finish to unlock the quiz. */
export function GamePart({ lesson, buddy, onDone }: { lesson: Lesson; buddy: Buddy; onDone: () => void }) {
  const [game] = useState(lesson.makeGame);
  useEffect(() => {
    // The games and labs read out their own instructions.
    if (game.type === "rounds") speak(game.prompt);
  }, [game.type, game.prompt]);
  if (game.type === "mini") return <Mini game={game} buddy={buddy} onDone={onDone} />;
  if (game.type === "lab") {
    if (game.lab.startsWith("water")) return <WaterLab missions={game.lab === "water" ? MISSIONS : JUNIOR_MISSIONS} buddy={buddy} onDone={onDone} />;
    return <MissionLab activity={ACTIVITIES[game.lab]} buddy={buddy} onDone={onDone} />;
  }
  return <ChoiceRounds questions={game.rounds} tint="#e7f8df" onDone={onDone} />;
}

function Mini({ game, buddy, onDone }: { game: Extract<Game, { type: "mini" }>; buddy: Buddy; onDone: () => void }) {
  const [made] = useState(game.game);
  return <MiniGameScreen game={made} buddy={buddy} onWin={onDone} />;
}
