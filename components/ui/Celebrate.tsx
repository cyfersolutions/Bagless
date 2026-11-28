"use client";

import { LottieSvg } from "lottie-react";
import { useAsset } from "@/lib/assets";

const COLORS = ["#ff5a6e", "#3ba9ff", "#4cc36b", "#ffc83d", "#9b5be0"];

/** Full-screen burst: your Lottie file if present, otherwise CSS confetti. */
export function Celebrate({ name = "confetti" }: { name?: "confetti" | "star-burst" | "sparkle" | "trophy" }) {
  const url = useAsset()(`assets/lottie/${name}.json`);
  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden>
      {url ? (
        <LottieSvg src={url} autoplay loop={false} className="size-full" />
      ) : (
        Array.from({ length: name === "confetti" ? 70 : 22 }, (_, i) => (
          <span
            key={i}
            className="confetti"
            style={{
              left: `${(i * 37) % 100}%`,
              background: COLORS[i % COLORS.length],
              animationDelay: `${(i % 12) * 0.07}s`,
              animationDuration: `${1.6 + (i % 5) * 0.25}s`,
            }}
          />
        ))
      )}
    </div>
  );
}
