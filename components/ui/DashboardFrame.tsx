"use client";

import { Home } from "lucide-react";
import { useEffect, useState } from "react";

/**
 * The Dashboard page opens already signed in as this Grade 5-B student (Ali Raza, a demo account in the page's own data),
 * so the child never sees its sign-in screen. The page remembers who is signed in under this browser key.
 */
const DASHBOARD_STUDENT = "u_ali";
const DASHBOARD_SESSION_KEY = "bs3uid";

/** Call just before the Dashboard opens, so the page starts on the student's dashboard. */
export function signInDashboardStudent() {
  try {
    window.localStorage.setItem(DASHBOARD_SESSION_KEY, DASHBOARD_STUDENT);
  } catch {
    // Storage can be blocked. The page then simply shows its own sign-in.
  }
}

/**
 * The Dashboard page, shown full screen over the game. It is a separate page served from public/, so the
 * game keeps running behind it and the child comes back to the same place.
 * No `allow="camera"` is given on purpose: the page cannot open the camera from here (it offers a photo upload instead).
 */
export function DashboardFrame({ src, onClose }: { src: string; onClose: () => void }) {
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-white" role="dialog" aria-modal="true" aria-label="Dashboard">
      <div className="dashboard-bar flex shrink-0 items-center gap-4 px-3 pt-2 pb-3">
        <button type="button" onClick={onClose} className="back-key">
          <Home className="size-6" strokeWidth={3} /> Back to world
        </button>
        <h2 className="text-2xl font-bold text-[#2b2350]">My Dashboard</h2>
      </div>
      <div className="relative min-h-0 flex-1">
        <iframe src={src} title="Dashboard" onLoad={() => setLoaded(true)} className="size-full border-0" />
        {!loaded && (
          <p role="status" className="absolute inset-0 grid place-items-center bg-white text-2xl font-semibold text-[#2a62b8]">
            Loading your dashboard…
          </p>
        )}
      </div>
    </div>
  );
}
