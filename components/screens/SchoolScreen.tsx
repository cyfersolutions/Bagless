"use client";

import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Gamepad2, LayoutGrid, RotateCcw, Star, Trophy } from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import { playSound, speak } from "@/lib/audio";
import type { Buddy, Chapter, Lesson, Subject } from "@/lib/content";
import { narrate } from "@/lib/narrate";
import type { Progress } from "@/lib/progress";
import { SCHOOL_SUBJECTS, actsFor, type SchoolAt } from "@/lib/schoolhouse";
import { ChunkyButton } from "../ui/ChunkyButton";
import { Loading } from "../ui/Loading";

const SchoolScene = dynamic(() => import("../three/school/SchoolScene"), { ssr: false, loading: () => <Loading /> });

type Props = {
  at: SchoolAt;
  name: string;
  buddy: Buddy;
  subjects: Subject[];
  progress: Progress;
  stars: number;
  onGo: (at: SchoolAt) => void;
  /** For a subject whose classroom isn't built: it opens its village path. */
  onVillage: (subject: Subject) => void;
  /** The living letter has told its whole story. */
  onStoryDone: (lessonId: string) => void;
  /** Opens a lesson's games (part 1) or quiz (part 2). */
  onOpenLesson: (subject: Subject, chapter: number, index: number, lesson: Lesson, part: number) => void;
  /** Leaves the school, to change buddy. */
  onLeave: () => void;
};

/** The whole school: outside, the hall, a corridor and the classrooms. */
export function SchoolScreen(props: Props) {
  const { at, subjects } = props;
  const subject = "subject" in at ? subjects.find((s) => s.id === at.subject) : undefined;
  if (at.room === "class" && subject) return <ClassroomScreen {...props} subject={subject} chapterIndex={at.chapter} begin={at.lesson} />;
  if (at.room === "corridor" && subject) return <CorridorScreen {...props} subject={subject} />;
  if (at.room === "hall") return <HallScreen {...props} />;
  return <OutsideScreen {...props} />;
}

/** Speaks a greeting once, on arriving. */
function useGreeting(line: string, on = true) {
  const said = useRef(false);
  useEffect(() => {
    if (said.current || !on) return;
    said.current = true;
    speak(line);
  }, [line, on]);
}

function Top({ title, back, backLabel, stars, quiet }: { title: string; back: () => void; backLabel: string; stars?: number; /** Keeps the title for screen readers only, where signs need the space. */ quiet?: boolean }) {
  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 z-40 flex items-start justify-between gap-3 p-3 pr-20 sm:p-4 sm:pr-24">
      <ChunkyButton round light label={backLabel} className="pointer-events-auto" onClick={back}>
        <ArrowLeft className="size-8" strokeWidth={3} />
      </ChunkyButton>
      <h1 data-speak className={quiet ? "sr-only" : "school-title pointer-events-auto"}>
        {title}
      </h1>
      {stars === undefined ? (
        <span className="w-16" />
      ) : (
        <div className="pill bg-white text-[#2b2350]! [text-shadow:none]!" aria-label={`${stars} stars collected`}>
          <Star className="size-8 fill-[#ffc83d] text-[#d99a0b]" /> {stars}
        </div>
      )}
    </header>
  );
}

function OutsideScreen({ name, buddy, stars, onGo, onLeave }: Props) {
  useGreeting(`Welcome to school, ${name}! Tap the school to go in.`);
  return (
    <main className="fixed inset-0">
      <SchoolScene room="outside" buddy={buddy} onEnter={() => onGo({ room: "hall" })} />
      <Top title="My School" back={onLeave} backLabel="Change buddy" stars={stars} />
      {/* The licences of these models ask for their makers to be named. */}
      <p data-quiet className="school-credits">
        Schoolhouse and whiteboard by jeremy, lockers by J-Toastie (CC BY 3.0, resized and recoloured). Other school models by Kenney and Quaternius.
      </p>
    </main>
  );
}

function HallScreen({ buddy, subjects, stars, onGo, onVillage }: Props) {
  useGreeting("Which class shall we go to? Tap a door!");
  return (
    <main className="fixed inset-0">
      <SchoolScene room="hall" buddy={buddy} subjects={subjects} onEnter={(s) => (SCHOOL_SUBJECTS.has(s.id) ? onGo({ room: "corridor", subject: s.id }) : onVillage(s))} />
      <Top title="School Hall" back={() => onGo({ room: "outside" })} backLabel="Go outside" stars={stars} />
    </main>
  );
}

/** True on upright screens, which only have room for part of a room. */
function useTall() {
  const [tall, setTall] = useState(() => window.innerWidth < window.innerHeight);
  useEffect(() => {
    const measure = () => setTall(window.innerWidth < window.innerHeight);
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);
  return tall;
}

function CorridorScreen({ buddy, subject, progress, onGo }: Props & { subject: Subject }) {
  const tall = useTall();
  const [focus, setFocus] = useState(0);
  useGreeting(`Here are the ${subject.name} classrooms. Tap a door!`);
  const move = (step: number) => setFocus((f) => Math.min(subject.chapters.length - 1, Math.max(0, f + step)));
  return (
    <main className="fixed inset-0">
      <SchoolScene room="corridor" buddy={buddy} subject={subject} progress={progress} tall={tall} focus={focus} onFocus={setFocus} onEnter={(chapter) => onGo({ room: "class", subject: subject.id, chapter })} />
      <Top quiet title={`${subject.name} corridor`} back={() => onGo({ room: "hall" })} backLabel="Back to the hall" />
      {tall && (
        <div className="absolute inset-x-0 bottom-4 z-40 flex justify-center gap-6">
          <ChunkyButton round light label="The door before" disabled={focus === 0} onClick={() => move(-1)}>
            <ArrowLeft className="size-8" strokeWidth={3} />
          </ChunkyButton>
          <ChunkyButton round light label="The next door" disabled={focus === subject.chapters.length - 1} onClick={() => move(1)}>
            <ArrowRight className="size-8" strokeWidth={3} />
          </ChunkyButton>
        </div>
      )}
    </main>
  );
}

type Show = {
  /** The lesson on the board that has come alive. */
  lesson: number;
  /** Which of its lines it is on. */
  act: number;
  over: boolean;
  /** Changes when the child asks to see it again. */
  run: number;
};

function ClassroomScreen({ buddy, subject, progress, chapterIndex, begin, onGo, onStoryDone, onOpenLesson }: Props & { subject: Subject; chapterIndex: number; begin?: number }) {
  const tall = useTall();
  const chapter: Chapter = subject.chapters[chapterIndex];
  const [show, setShow] = useState<Show | null>(begin === undefined ? null : { lesson: begin, act: 0, over: false, run: 0 });
  const [voice, setVoice] = useState<"quiet" | "loading" | "talking">("quiet");
  useGreeting(`Welcome to class! Tap ${subject.id === "letters" ? "a letter" : "a lesson"} on the board.`, begin === undefined);

  const lesson = show ? chapter.lessons[show.lesson] : null;
  const acts = useMemo(() => (lesson ? actsFor(lesson, subject.id) : []), [lesson, subject.id]);
  const act = show ? acts[show.act] : null;
  const done = lesson ? (progress.lessons[lesson.id]?.done ?? 0) : 0;

  // Kept aside, so a new callback never restarts the line being said.
  const finished = useRef(onStoryDone);
  useEffect(() => {
    finished.current = onStoryDone;
  }, [onStoryDone]);

  // One line at a time. The next begins only after this one has been said in full.
  const line = show && !show.over ? acts[show.act]?.say : undefined;
  const after = show ? acts[show.act + 1]?.say : undefined;
  const step = show ? `${show.lesson}:${show.act}:${show.run}` : "";
  const lessonId = lesson?.id;
  const count = acts.length;
  const index = show?.act ?? 0;
  useEffect(() => {
    if (!line || !lessonId) return;
    return narrate({
      text: line,
      next: after,
      voice: "narrator",
      onVoice: setVoice,
      onTurn: () => {
        if (index < count - 1) setShow((s) => (s ? { ...s, act: s.act + 1 } : s));
        else {
          setShow((s) => (s ? { ...s, over: true } : s));
          playSound("celebrate");
          finished.current(lessonId);
        }
      },
    });
  }, [step, line, after, lessonId, index, count]);

  const wake = (i: number) => setShow((s) => ({ lesson: i, act: 0, over: false, run: (s?.run ?? 0) + 1 }));
  const talking = voice === "talking" && !show?.over;

  return (
    <main className="fixed inset-0">
      <SchoolScene
        room="class"
        buddy={buddy}
        subject={subject}
        chapter={chapter}
        progress={progress}
        tall={tall}
        performance={show && act ? { lesson: show.lesson, act: show.over ? { ...act, move: "wave" } : act, talking } : null}
        onLesson={wake}
      />
      <Top title={`Class ${chapter.title}`} back={() => onGo({ room: "corridor", subject: subject.id })} backLabel="Back to the corridor" />

      {/* The same lessons as the board, for keyboards and screen readers */}
      {!show && (
        <nav aria-label="Lessons on the board" className="sr-only">
          {chapter.lessons.map((l, i) => (
            <button key={l.id} type="button" onClick={() => wake(i)}>
              {l.title}
            </button>
          ))}
        </nav>
      )}
      {!show && <p className="hint">Tap a card on the board</p>}

      {show && lesson && act && (
        // Quiet to taps, so nothing talks over the character.
        <motion.section data-quiet initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="school-stage" aria-label={lesson.title}>
          <p className="school-caption" aria-live="polite">
            {act.say}
          </p>
          {voice === "loading" && !show.over && (
            <span className="animate-pulse rounded-full bg-[#fff3c4] px-3 py-1 font-semibold" role="status">
              Getting the voice…
            </span>
          )}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <ChunkyButton light onClick={() => setShow(null)}>
              <LayoutGrid className="size-7" /> Board
            </ChunkyButton>
            <ChunkyButton color="#3ba9ff" deep="#1a76c9" onClick={() => wake(show.lesson)}>
              <RotateCcw className="size-7" /> Again
            </ChunkyButton>
            {(show.over || done >= 1) && (
              <ChunkyButton color="#4cc36b" deep="#2a8c45" className={show.over ? "invite" : ""} onClick={() => onOpenLesson(subject, chapterIndex, show.lesson, lesson, 1)}>
                <Gamepad2 className="size-7" /> Play
              </ChunkyButton>
            )}
            {done >= 2 && (
              <ChunkyButton color="#ff5a6e" deep="#c9324a" onClick={() => onOpenLesson(subject, chapterIndex, show.lesson, lesson, 2)}>
                <Trophy className="size-7" /> Quiz
              </ChunkyButton>
            )}
            {show.over && show.lesson < chapter.lessons.length - 1 && (
              <ChunkyButton color="#9b5be0" deep="#6a33a8" onClick={() => wake(show.lesson + 1)}>
                Next <ArrowRight className="size-7" />
              </ChunkyButton>
            )}
          </div>
        </motion.section>
      )}
    </main>
  );
}
