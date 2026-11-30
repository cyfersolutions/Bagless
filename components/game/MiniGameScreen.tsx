"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, ArrowUp, Play, RotateCcw, Star } from "lucide-react";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { playSound, speak, startAmbience } from "@/lib/audio";
import type { Buddy } from "@/lib/content";
import type { AnyGame, Beat, Press } from "@/lib/games/engine";
import { Celebrate } from "../ui/Celebrate";
import { ChunkyButton } from "../ui/ChunkyButton";
import { Loading } from "../ui/Loading";

const GameScene = dynamic(() => import("../three/GameScene"), { ssr: false, loading: () => <Loading /> });

/** How often the game moves on, in milliseconds. */
const TICK = 33;

type Phase = "ready" | "playing" | "won";

type Props = {
  game: AnyGame;
  buddy: Buddy;
  /** Called once, when the game is first won. */
  onWin?: () => void;
  /** Shown on the winning card, for leaving the game. */
  onLeave?: () => void;
};

/** Runs a game, taking the keyboard and the on-screen buttons. */
export function MiniGameScreen({ game, buddy, onWin, onLeave }: Props) {
  const [phase, setPhase] = useState<Phase>("ready");
  const [state, setState] = useState<unknown>(game.start);
  // The game's latest state, so keys and the clock always act on the same one.
  const latest = useRef(state);
  const held = useRef({ left: false, right: false });
  const winTold = useRef(false);

  useEffect(() => {
    speak(game.intro);
  }, [game]);

  const apply = useCallback(
    (beat: Beat<unknown>) => {
      latest.current = beat.state;
      setState(beat.state);
      if (beat.sound) playSound(beat.sound);
      if (beat.say) speak(beat.say, buddy.id);
      if (game.won(beat.state)) {
        setPhase("won");
        if (!winTold.current) {
          winTold.current = true;
          onWin?.();
        }
      }
    },
    [game, buddy.id, onWin],
  );

  const press = useCallback(
    (key: Press) => {
      if (phase === "playing") apply(game.press(latest.current, key));
    },
    [phase, game, apply],
  );

  const begin = useCallback(() => {
    startAmbience();
    held.current = { left: false, right: false };
    latest.current = game.start();
    setState(latest.current);
    setPhase("playing");
  }, [game]);

  useEffect(() => {
    if (phase !== "playing") return;
    let before = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      // After a pause, such as another tab, the game carries on gently rather than jumping.
      const dt = Math.min(0.05, (now - before) / 1000);
      before = now;
      if (!document.hidden) apply(game.step(latest.current, dt, held.current));
    }, TICK);
    return () => window.clearInterval(timer);
  }, [phase, game, apply]);

  useEffect(() => {
    const direction = (key: string) => (key === "ArrowLeft" || key === "a" || key === "A" ? "left" : key === "ArrowRight" || key === "d" || key === "D" ? "right" : null);
    const down = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest("input, textarea")) return;
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const way = direction(e.key);
      const space = e.key === " " || e.key === "ArrowUp" || e.key === "w" || e.key === "W";
      if (phase === "ready" && (space || e.key === "Enter")) {
        e.preventDefault();
        begin();
        return;
      }
      if (phase !== "playing") return;
      if (way) {
        e.preventDefault();
        held.current = { ...held.current, [way]: true };
      } else if (space) {
        // Stops the page from also "clicking" whichever button is selected.
        e.preventDefault();
        if (!e.repeat) press(e.key === " " ? "act" : "jump");
      } else if (e.key === "1" || e.key === "2" || e.key === "3") press(e.key);
    };
    const up = (e: KeyboardEvent) => {
      const way = direction(e.key);
      if (way) held.current = { ...held.current, [way]: false };
      else if (e.key === " " && phase === "playing") e.preventDefault();
    };
    const letGo = () => {
      held.current = { left: false, right: false };
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", letGo);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", letGo);
    };
  }, [phase, begin, press]);

  // Tapping a thing in the scene, for the games that are played that way.
  const tap = useCallback(
    (command: string) => {
      if (phase === "playing" && game.tap) apply(game.tap(latest.current, command));
    },
    [phase, game, apply],
  );

  const hold = useCallback((way: "left" | "right", on: boolean) => {
    held.current = { ...held.current, [way]: on };
  }, []);

  const view = game.view(state, false);
  const hud = game.hud(state);

  return (
    <div className="stage game-stage bg-[#bfe9ff] text-[#16213e]">
      <div className="absolute inset-0">
        <Screen game={game} state={state} buddy={buddy} fallback={view} onTap={tap} />
      </div>

      <header className="pointer-events-none absolute inset-x-0 top-0 z-30 flex flex-col items-center gap-2 p-2">
        <p data-speak className="game-task pointer-events-auto">{hud.task}</p>
        <p className="flex items-center gap-2 rounded-full bg-[#16213e] px-4 py-1 text-lg font-bold text-white" role="status">
          {hud.stars && game.tapOnly ? (
            // Big stars fill up, so a child who cannot read numbers can still see how far along they are.
            <span className="flex items-center gap-1" aria-label={hud.score}>
              {Array.from({ length: hud.stars.goal }, (_, i) => (
                <Star key={i} className={i < hud.stars!.got ? "size-9 fill-[#ffd21f] text-[#ffd21f]" : "size-9 fill-transparent text-white/50"} strokeWidth={2.5} />
              ))}
            </span>
          ) : (
            <>
              <Star className="size-5 fill-[#ffd21f] text-[#ffd21f]" /> {hud.score}
            </>
          )}
        </p>
      </header>

      {phase === "playing" && hud.question && (
        <motion.section key={hud.question.story} initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="parchment game-question" aria-label="What will you do?">
          <p data-speak className="text-lg leading-snug font-semibold sm:text-xl">{hud.question.story}</p>
          <h2 data-speak className="text-xl leading-tight font-bold sm:text-2xl">{hud.question.ask}</h2>
          <div className="grid w-full gap-2 sm:grid-cols-3">
            {hud.question.choices.map((choice, i) => (
              <button key={choice} type="button" data-quiet onClick={() => press(String(i + 1) as Press)} className="lab-answer flex items-center gap-2 !text-lg">
                <kbd className="game-key">{i + 1}</kbd>
                <span className="flex-1">{choice}</span>
              </button>
            ))}
          </div>
        </motion.section>
      )}

      {phase === "playing" && !hud.question && !game.tapOnly && (
        <>
          <div className="absolute bottom-3 left-3 z-30 flex gap-3">
            <HoldButton way="left" onHold={hold} />
            <HoldButton way="right" onHold={hold} />
          </div>
          <div className="absolute right-3 bottom-3 z-30 flex gap-3">
            {hud.jump && (
              <button type="button" data-quiet className="game-pad game-pad-act" onPointerDown={() => press("jump")}>
                <ArrowUp className="size-8" strokeWidth={3.5} />
                <span>Jump</span>
              </button>
            )}
            {hud.act && (
              <button type="button" data-quiet className="game-pad game-pad-act" onPointerDown={() => press("act")}>
                <span>{hud.act}</span>
              </button>
            )}
          </div>
        </>
      )}

      <AnimatePresence>
        {phase !== "playing" && (
          <motion.div key={phase} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-40 grid place-items-center bg-[#14243a]/35 p-3">
            <div className="parchment flex max-h-full w-full max-w-md flex-col items-center gap-3 overflow-y-auto p-5 text-center">
              {phase === "won" && <Celebrate name="confetti" />}
              <h2 data-speak className="text-4xl font-bold">{phase === "won" ? "You won!" : game.title}</h2>
              {phase === "ready" && (
                <ul className="flex w-full flex-col gap-2">
                  {game.controls.map((line) => (
                    <li key={line} data-speak className="rounded-2xl bg-white px-4 py-2 text-lg font-semibold">
                      {line}
                    </li>
                  ))}
                  {!game.tapOnly && <li className="text-base font-medium opacity-75">On a tablet, use the buttons on the screen.</li>}
                </ul>
              )}
              <div className="flex flex-wrap justify-center gap-3">
                <ChunkyButton color="#4cc36b" deep="#2a8c45" onClick={begin}>
                  {phase === "won" ? <RotateCcw className="size-7" /> : <Play className="size-7 fill-white" />}
                  {phase === "won" ? "Play again" : "Start"}
                </ChunkyButton>
                {phase === "won" && onLeave && (
                  <ChunkyButton light onClick={onLeave}>
                    More games
                  </ChunkyButton>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** An arrow that moves the buddy for as long as it is pressed. */
function HoldButton({ way, onHold }: { way: "left" | "right"; onHold: (way: "left" | "right", on: boolean) => void }) {
  const Arrow = way === "left" ? ArrowLeft : ArrowRight;
  return (
    <button
      type="button"
      data-quiet
      aria-label={way === "left" ? "Go left" : "Go right"}
      className="game-pad"
      onPointerDown={(e: ReactPointerEvent<HTMLButtonElement>) => {
        // Keeps the button held even if a small finger slides off it.
        e.currentTarget.setPointerCapture(e.pointerId);
        onHold(way, true);
      }}
      onPointerUp={() => onHold(way, false)}
      onPointerCancel={() => onHold(way, false)}
      onLostPointerCapture={() => onHold(way, false)}
    >
      <Arrow className="size-10" strokeWidth={3.5} />
    </button>
  );
}

/** The 3D view. Tall screens ask the game for a narrower layout. */
function Screen({ game, state, buddy, fallback, onTap }: { game: AnyGame; state: unknown; buddy: Buddy; fallback: ReturnType<AnyGame["view"]>; onTap: (command: string) => void }) {
  const [tall, setTall] = useState(() => window.innerWidth < window.innerHeight);
  useEffect(() => {
    const measure = () => setTall(window.innerWidth < window.innerHeight);
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);
  return <GameScene view={tall ? game.view(state, true) : fallback} setting={game.setting} buddy={buddy} onTap={onTap} />;
}
