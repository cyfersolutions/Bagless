"use client";

import { motion } from "framer-motion";
import { Pause, Play, RotateCcw, Volume2 } from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { useAsset } from "@/lib/assets";
import { playSound } from "@/lib/audio";
import type { Buddy, Lesson } from "@/lib/content";
import { isBright } from "@/lib/look";
import { narrate } from "@/lib/narrate";
import { Picture } from "../ui/Picture";

const StoryStage = dynamic(() => import("../three/StoryStage"), { ssr: false });

/**
 * Part 1. The story has pages. For each page, a video named `public/videos/<lesson id>-<page>.mp4`
 * (page 1 is the first) plays in place of the picture, with its own sound, and the next page follows
 * when it ends. A page with no video shows its picture while the buddy reads it.
 * A single `public/videos/<lesson id>.mp4` replaces the whole story.
 */
export function Story({ lesson, buddy, onDone }: { lesson: Lesson; buddy: Buddy; onDone: () => void }) {
  const video = useAsset()(`videos/${lesson.id}.mp4`);
  const [failed, setFailed] = useState(false);
  if (video && !failed) {
    return (
      <div className="stage bg-[#2b2350]">
        <video src={video} autoPlay playsInline onEnded={onDone} onError={() => setFailed(true)} onClick={(e) => void e.currentTarget.play()} className="size-full object-contain" />
      </div>
    );
  }
  return <Storytelling lesson={lesson} buddy={buddy} onDone={onDone} />;
}

function Storytelling({ lesson, buddy, onDone }: { lesson: Lesson; buddy: Buddy; onDone: () => void }) {
  const [page, setPage] = useState(0);
  const [paused, setPaused] = useState(false);
  const [finished, setFinished] = useState(false);
  /** "loading" while the voice is on its way. */
  const [voice, setVoice] = useState<"quiet" | "loading" | "talking">("quiet");
  const [replay, setReplay] = useState(0);
  const current = lesson.story[page];
  // This page's own video, if one has been added. A video that fails to load falls back to the picture.
  const clipUrl = useAsset()(`videos/${lesson.clips ?? lesson.id}-${page + 1}.mp4`);
  const [badClips, setBadClips] = useState<number[]>([]);
  const clip = clipUrl && !badClips.includes(page) ? clipUrl : null;
  const clipRef = useRef<HTMLVideoElement>(null);
  // Some browsers, such as Safari on iPhone, refuse to start a video with sound by themselves.
  const [blocked, setBlocked] = useState(false);
  const next = lesson.story[page + 1]?.text;
  const pages = lesson.story.length;
  const talking = voice === "talking" && !clip;

  // Kept aside, so a new callback never restarts the page that is playing.
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  }, [onDone]);

  // Moves on to the next page, or finishes the story after the last one.
  const turn = () => {
    if (page < pages - 1) setPage(page + 1);
    else {
      setFinished(true);
      done.current();
    }
  };

  // The voice decides when the page turns: only after it has said the whole line.
  // A page with a video has its own sound, so the buddy stays quiet and the video ends the page.
  useEffect(() => {
    if (paused || finished || clip) return;
    playSound(page === 0 ? "magic" : "pop");
    return narrate({
      text: current.text,
      next,
      voice: buddy.id,
      onVoice: setVoice,
      onTurn: () => {
        if (page < pages - 1) setPage(page + 1);
        else {
          setFinished(true);
          done.current();
        }
      },
    });
  }, [page, paused, finished, replay, clip, current.text, next, pages, buddy.id]);

  // Pause and play the page's video together with the story's pause button.
  useEffect(() => {
    const video = clipRef.current;
    if (!video) return;
    if (paused) video.pause();
    else video.play().catch(() => setBlocked(true));
  }, [paused, clip, page]);

  // "Hear it again" starts the page's video from the beginning.
  useEffect(() => {
    const video = clipRef.current;
    if (!video || replay === 0) return;
    video.currentTime = 0;
    video.play().catch(() => setBlocked(true));
  }, [replay]);

  return (
    // Quiet to taps, so touching the picture or words doesn't talk over the story.
    <div data-quiet className="stage flex flex-col bg-[#bfe9ff]">
      <div className="relative min-h-0 flex-1">
        {clip ? (
          <>
            {/* One element for every page, so a browser that allowed it once keeps allowing it. */}
            <video
              key="clip"
              ref={clipRef}
              src={clip}
              autoPlay
              playsInline
              preload="auto"
              onPlaying={() => setBlocked(false)}
              onEnded={turn}
              onError={() => setBadClips((bad) => [...bad, page])}
              onClick={(e) => void e.currentTarget.play()}
              className="absolute inset-0 size-full bg-[#2b2350] object-contain"
            />
            {blocked && !paused && (
              <button
                type="button"
                aria-label="Play the video"
                onClick={() => void clipRef.current?.play()}
                className="absolute top-1/2 left-1/2 grid size-24 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[#ffc83d] text-white shadow-lg"
              >
                <Play className="size-12 fill-white" />
              </button>
            )}
          </>
        ) : (
          <>
            <StoryStage buddy={buddy} page={page} pages={pages} talking={talking} />
            {/* What the buddy is showing. A new page replaces it straight away. */}
            <motion.div
              key={page}
              initial={{ opacity: 0, scale: 0.5, y: 40 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 150, damping: 14 }}
              className="story-board"
            >
              <div className={talking ? "story-bob" : undefined}>
                {/* KG letters and numbers fill the board. A word below leaves less room for the picture. */}
                <Picture visual={current.visual} size={!isBright() ? "min(26vh, 40vw, 15rem)" : current.word ? "min(26vh, 40vw, 24rem)" : "min(58vh, 56vw, 44rem)"} />
              </div>
              {current.word && (
                <p className="story-word">
                  <b>{current.word[0]}</b>
                  {current.word.slice(1)}
                </p>
              )}
            </motion.div>
          </>
        )}
      </div>
      <div className="flex items-center gap-3 bg-white px-4 py-3">
        <button type="button" aria-label="Hear it again" onClick={() => setReplay((n) => n + 1)} className="grid size-14 shrink-0 place-items-center rounded-full bg-[#3ba9ff] text-white">
          <Volume2 className="size-7" />
        </button>
        <p className="story-caption flex-1">{current.text}</p>
        {voice === "loading" && !paused && !finished && !clip && (
          <span className="shrink-0 animate-pulse rounded-full bg-[#fff3c4] px-3 py-1 font-semibold text-[#16213e]" role="status">
            Getting the voice…
          </span>
        )}
      </div>
      <div className="flex items-center gap-4 bg-[#2b2350] px-5 py-3">
        <button
          type="button"
          className="grid size-14 shrink-0 place-items-center rounded-full bg-[#ffc83d] text-white"
          aria-label={finished ? "Watch again" : paused ? "Play story" : "Pause story"}
          onClick={() => {
            if (finished) {
              setPage(0);
              setFinished(false);
              setPaused(false);
            } else setPaused((p) => !p);
          }}
        >
          {finished ? <RotateCcw className="size-7" /> : paused ? <Play className="size-7 fill-white" /> : <Pause className="size-7 fill-white" />}
        </button>
        <div className="flex flex-1 gap-2">
          {lesson.story.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Page ${i + 1}`}
              disabled={i > page && !finished}
              onClick={() => {
                setPage(i);
                setFinished(false);
              }}
              className={`h-4 flex-1 rounded-full ${i < page || finished ? "bg-[#ffc83d]" : i === page ? "bg-white" : "bg-white/25"}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
