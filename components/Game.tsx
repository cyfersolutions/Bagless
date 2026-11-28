"use client";

import "@fontsource/fredoka/400.css";
import "@fontsource/fredoka/500.css";
import "@fontsource/fredoka/600.css";
import "@fontsource/fredoka/700.css";
import "@fontsource/andika/400.css";
import "@fontsource/andika/700.css";
import { Volume2, VolumeX } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useAssetSet } from "@/lib/assets";
import { configureAudio, startAmbience, stopSpeaking } from "@/lib/audio";
import { setBright } from "@/lib/look";
import { tapToHear } from "@/lib/tapToHear";
import { buddyById, levelById, type Lesson, type Subject } from "@/lib/content";
import { homeworkLeft, today, totalStars, useProgress } from "@/lib/progress";
import { Islands } from "./screens/Islands";
import { gameById } from "@/lib/games/library";
import { htmlGameById } from "@/lib/games/html";
import { Arcade } from "./screens/Arcade";
import { GameRoom } from "./screens/GameRoom";
import { LessonScreen } from "./screens/LessonScreen";
import { VillageScreen } from "./screens/VillageScreen";
import type { Place } from "./three/VillageScene";
import { ChooseBuddy, ChooseLevel, NameScreen } from "./screens/Welcome";
import { AttendancePanel } from "./ui/AttendancePanel";
import { BuddyChat, type Message } from "./ui/BuddyChat";
import { DashboardFrame, signInDashboardStudent } from "./ui/DashboardFrame";
import { GameFrame } from "./ui/GameFrame";
import { DashboardPanel } from "./ui/DashboardPanel";
import { ChunkyButton } from "./ui/ChunkyButton";
import { Dock, type PanelName } from "./ui/Dock";
import { HomeworkPanel, type HomeworkItem } from "./ui/HomeworkPanel";

type View =
  | { screen: "level" }
  | { screen: "buddy" }
  | { screen: "islands" }
  | { screen: "games" }
  | { screen: "game"; id: string }
  | { screen: "htmlgame"; id: string }
  | { screen: "village"; subject: Subject; place: Place }
  | { screen: "lesson"; subject: Subject; place: Place; lesson: Lesson };

export default function Game() {
  const { progress, update, passPart, checkIn, refreshHomework } = useProgress();
  const files = useAssetSet();
  const [view, setView] = useState<View>(() => ({ screen: !progress.level ? "level" : progress.buddy ? "islands" : "buddy" }));
  const buddy = buddyById(progress.buddy ?? "wizard");
  const level = levelById(progress.level ?? "kg");

  // The first visit of the day opens the attendance trail.
  const [panel, setPanel] = useState<PanelName | null>(() => (progress.level && progress.buddy && !progress.days.includes(today()) ? "attendance" : null));
  const [messages, setMessages] = useState<Message[]>([]);
  // Set before the scenes draw, like the audio settings below.
  setBright(level.id === "kg");
  const left = homeworkLeft(progress);
  const checkedIn = progress.days.includes(today());

  // Runs before the screens' own narration effects on the next change.
  configureAudio({ muted: progress.muted, files, name: progress.name, guide: progress.buddy ?? "wizard" });
  useEffect(() => stopSpeaking, [view.screen]);

  // New homework each day, including when the app is left open overnight, and for a new class.
  useEffect(() => {
    refreshHomework();
    window.addEventListener("focus", refreshHomework);
    return () => window.removeEventListener("focus", refreshHomework);
  }, [refreshHomework, progress.level]);

  // Tap anything to hear it. Browsers allow sound only after the first tap.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      startAmbience();
      tapToHear(e);
    };
    window.addEventListener("click", onClick);
    return () => window.removeEventListener("click", onClick);
  }, []);

  const startHomework = (item: HomeworkItem) => {
    setPanel(null);
    const place: Place = { inside: item.chapterIndex, lesson: item.lessonIndex, from: item.chapterIndex };
    setView({ screen: "lesson", subject: item.subject, place, lesson: item.lesson });
  };

  const lessonId = view.screen === "lesson" ? view.lesson.id : null;
  const onPass = useCallback(
    (partIndex: number, stars?: number) => {
      if (lessonId) passPart(lessonId, partIndex, stars);
    },
    [lessonId, passPart],
  );

  return (
    // Younger children get bigger things to tap.
    <div className={level.id === "kg" ? "level-kg" : undefined}>
      {!progress.name ? (
        <NameScreen onDone={(name) => update({ name })} />
      ) : view.screen === "level" ? (
        <ChooseLevel
          name={progress.name}
          selected={progress.level}
          onChoose={(id) => {
            update({ level: id });
            // A new class means a new conversation, with questions that suit it.
            if (id !== progress.level) setMessages([]);
            setView({ screen: progress.buddy ? "islands" : "buddy" });
            if (progress.buddy && !checkedIn) setPanel("attendance");
          }}
        />
      ) : view.screen === "buddy" ? (
        <ChooseBuddy
          name={progress.name}
          level={level}
          onChangeLevel={() => setView({ screen: "level" })}
          selected={progress.buddy}
          onChoose={(id) => {
            update({ buddy: id });
            setView({ screen: "islands" });
            if (!checkedIn) setPanel("attendance");
          }}
        />
      ) : view.screen === "islands" ? (
        <Islands
          name={progress.name}
          level={level}
          buddy={buddy}
          stars={totalStars(progress)}
          homeworkLeft={left}
          checkedIn={checkedIn}
          onPick={(subject) => setView({ screen: "village", subject, place: { inside: null, lesson: null, from: null } })}
          onHomework={() => setPanel("homework")}
          onAttendance={() => setPanel("attendance")}
          onBack={() => setView({ screen: "buddy" })}
        />
      ) : view.screen === "games" ? (
        <Arcade level={level} buddy={buddy} onPlay={(id) => setView({ screen: "game", id })} onPlayHtml={(id) => setView({ screen: "htmlgame", id })} onBack={() => setView({ screen: "islands" })} />
      ) : view.screen === "game" ? (
        <GameRoom key={view.id} info={gameById(view.id)!} buddy={buddy} onClose={() => setView({ screen: "games" })} />
      ) : view.screen === "htmlgame" ? (
        <GameFrame key={view.id} game={htmlGameById(view.id)!} onClose={() => setView({ screen: "games" })} />
      ) : view.screen === "village" ? (
        <VillageScreen
          key={view.subject.id}
          subject={view.subject}
          buddy={buddy}
          look={level.look}
          progress={progress}
          place={view.place}
          onPlace={(place) => setView({ ...view, place })}
          onOpenLesson={(chapter, index, lesson) =>
            setView({ screen: "lesson", subject: view.subject, place: { inside: chapter, lesson: index, from: chapter }, lesson })
          }
          onHome={() => setView({ screen: "islands" })}
        />
      ) : (
        <LessonScreen
          key={view.lesson.id}
          subject={view.subject}
          lesson={view.lesson}
          buddy={buddy}
          record={progress.lessons[view.lesson.id]}
          onPass={onPass}
          onClose={() => setView({ screen: "village", subject: view.subject, place: view.place })}
        />
      )}

      {progress.name && (view.screen === "islands" || view.screen === "village") && (
        <Dock buddy={buddy} homeworkLeft={left} checkedIn={checkedIn} chat={level.look.chat} dashboard={level.id === "senior"} onOpen={(name) => {
          if (name === "dashboard") signInDashboardStudent();
          setPanel(name);
        }} onGames={() => setView({ screen: "games" })} />
      )}
      {panel === "homework" && <HomeworkPanel progress={progress} onGo={startHomework} onClose={() => setPanel(null)} />}
      {/* Grades 4–5 only. Opens public/dashboard/index.html; the built-in panel is used if that file is missing. */}
      {panel === "dashboard" && level.id === "senior" &&
        (files.has("dashboard/index.html") ? (
          <DashboardFrame src="/dashboard/index.html" onClose={() => setPanel(null)} />
        ) : (
          <DashboardPanel progress={progress} level={level} onClose={() => setPanel(null)} />
        ))}
      {panel === "attendance" && <AttendancePanel progress={progress} buddy={buddy} onCheckIn={checkIn} onClose={() => setPanel(null)} />}
      {panel === "chat" && (
        <BuddyChat buddy={buddy} progress={progress} messages={messages} onMessages={setMessages} onAction={setPanel} onClose={() => setPanel(null)} />
      )}

      {view.screen !== "lesson" && view.screen !== "game" && view.screen !== "htmlgame" && (
        <div className="fixed top-3 right-3 z-50 sm:top-5 sm:right-5">
          <ChunkyButton round light label={progress.muted ? "Turn sound on" : "Turn sound off"} onClick={() => update({ muted: !progress.muted })}>
            {progress.muted ? <VolumeX className="size-8" /> : <Volume2 className="size-8" />}
          </ChunkyButton>
        </div>
      )}
    </div>
  );
}
