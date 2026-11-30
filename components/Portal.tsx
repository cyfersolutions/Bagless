"use client";

import { LogOut, Rocket } from "lucide-react";
import { useEffect, useState } from "react";
import { useAssetSet } from "@/lib/assets";
import { stopAllSound } from "@/lib/audio";
import { landingFor, levelOf, loadSession, readMessage, saveSession, type Session } from "@/lib/session";
import Game from "./Game";

const DASHBOARD = "dashboard/index.html";

/** The front door of the app: sign in, then go to the world or the dashboard. */
export default function Portal() {
  const files = useAssetSet();
  const [session, setSession] = useState<Session | null>(() => {
    const saved = loadSession();
    // Before the sign-in screen loads, the page must not remember anyone.
    saveSession(saved);
    return saved;
  });

  /** Rebuilds the dashboard frame, so it shows the sign-in screen again. */
  const [visit, setVisit] = useState(0);
  const go = (next: Session | null) => {
    saveSession(next);
    setSession(next);
    if (!next) setVisit((v) => v + 1);
  };

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      // Only this site's own pages may say who is signed in.
      if (e.origin !== window.location.origin) return;
      const message = readMessage(e.data);
      if (!message) return;
      if (message.type === "logout") {
        stopAllSound();
        saveSession(null);
        setSession(null);
        return;
      }
      const next: Session = { account: message.account, showing: landingFor(message.account) };
      saveSession(next);
      setSession(next);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  // Without the dashboard page there is nothing to sign in with, so the world opens as before.
  if (!files.has(DASHBOARD)) return <Game />;

  const level = session ? levelOf(session.account) : null;

  if (session && session.showing === "world" && level) {
    return (
      <Game
        key={session.account.id}
        account={{ id: session.account.id, name: session.account.name.split(" ")[0], level }}
        onSignOut={() => {
          stopAllSound();
          go(null);
        }}
      />
    );
  }

  return (
    <main className="fixed inset-0 flex flex-col bg-white">
      {/* Students with a world can go into it from their dashboard. */}
      {session && level && (
        <div className="dashboard-bar flex shrink-0 items-center gap-4 px-3 pt-2 pb-3">
          <button type="button" onClick={() => go({ ...session, showing: "world" })} className="back-key">
            <Rocket className="size-6" strokeWidth={3} /> Go to my world
          </button>
          <h1 className="min-w-0 flex-1 truncate text-2xl font-bold text-[#2b2350]">My Dashboard</h1>
          <button type="button" onClick={() => go(null)} className="back-key">
            <LogOut className="size-6" strokeWidth={3} /> Sign out
          </button>
        </div>
      )}
      <div className="relative min-h-0 flex-1">
        {/* The same frame shows sign-in and then the dashboard, so the page loads only once. */}
        <DashboardPage key={visit} />
      </div>
    </main>
  );
}

function DashboardPage() {
  const [loaded, setLoaded] = useState(false);
  return (
    <>
      <iframe src={`/${DASHBOARD}`} title="Sign in and dashboard" onLoad={() => setLoaded(true)} className="size-full border-0" />
      {!loaded && (
        <p role="status" className="absolute inset-0 grid place-items-center bg-white text-2xl font-semibold text-[#2a62b8]">
          Loading…
        </p>
      )}
    </>
  );
}
