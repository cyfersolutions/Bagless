"use client";

import { useEffect, useRef } from "react";
import { isBoiling, isEmpty, type Water } from "@/lib/labs/water";

const WIDTH = 220;
const HEIGHT = 140;
const COUNT = 36;

type Dot = { x: number; y: number; vx: number; vy: number };

const random = (from: number, to: number) => from + Math.random() * (to - from);

/**
 * A pretend super-magnifier showing the particles in the pot. In a solid they
 * wiggle in rows, in a liquid they slide around each other, and in a gas they
 * fly far apart. Warmer particles move faster.
 */
export function Magnifier({ sim }: { sim: Water }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef(sim);
  useEffect(() => {
    latest.current = sim;
  }, [sim]);

  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    const dots: Dot[] = Array.from({ length: COUNT }, () => ({ x: random(10, WIDTH - 10), y: random(80, HEIGHT - 10), vx: random(-1, 1), vy: random(-1, 1) }));
    let frame = 0;
    const draw = (time: number) => {
      const s = latest.current;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      if (!isEmpty(s)) {
        const solid = Math.round((COUNT * s.ice) / (s.ice + s.liquid));
        const gas = isBoiling(s) ? 9 : 0;
        const warmth = 0.25 + Math.max(0, s.temp + 20) / 80;
        dots.forEach((dot, i) => {
          if (i < solid) {
            // Neat rows. Each particle shakes about its own place.
            const column = i % 9;
            const row = Math.floor(i / 9);
            const shake = 0.5 + warmth;
            const x = 38 + column * 18 + Math.sin(time * 0.02 + i * 2) * shake;
            const y = HEIGHT - 16 - row * 18 + Math.cos(time * 0.023 + i * 3) * shake;
            dot.x += (x - dot.x) * 0.2;
            dot.y += (y - dot.y) * 0.2;
          } else {
            const flying = i >= COUNT - gas;
            const speed = flying ? 3.2 : warmth * 0.8;
            dot.x += dot.vx * speed;
            dot.y += dot.vy * speed;
            if (Math.random() < 0.03) {
              dot.vx = random(-1, 1);
              dot.vy = random(-1, 1);
            }
            // Liquid particles stay together at the bottom. Gas fills the whole space.
            const top = flying ? 8 : HEIGHT - 62;
            if (dot.x < 8 || dot.x > WIDTH - 8) dot.vx *= -1;
            if (dot.y > HEIGHT - 8) dot.vy = -Math.abs(dot.vy);
            if (dot.y < top) dot.vy = Math.abs(dot.vy);
            dot.x = Math.min(WIDTH - 8, Math.max(8, dot.x));
            dot.y = Math.min(HEIGHT - 8, flying ? Math.max(8, dot.y) : dot.y < top ? dot.y + 2 : dot.y);
          }
          ctx.beginPath();
          ctx.arc(dot.x, dot.y, 7, 0, Math.PI * 2);
          ctx.fillStyle = i < solid ? "#7fc8f0" : i >= COUNT - gas ? "#ff9d5c" : "#2e8fe0";
          ctx.fill();
          ctx.strokeStyle = "rgb(0 0 0 / 0.25)";
          ctx.stroke();
        });
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);

  const parts = [sim.ice > 0.02 && "solid", sim.liquid > 0.02 && "liquid", isBoiling(sim) && "gas"].filter(Boolean);

  return (
    <figure className="flex flex-col items-center gap-1">
      <canvas ref={canvas} width={WIDTH} height={HEIGHT} className="w-full rounded-2xl border-4 border-[#3ba9ff] bg-[#eef8ff]" aria-label="Particles in the pot" />
      <figcaption data-speak className="text-center text-sm leading-tight font-semibold">
        {parts.length ? `Particles: ${parts.join(" + ")}` : "The pot is empty"}
        <small className="block font-medium opacity-70">A drawing. Real particles are far too small to see.</small>
      </figcaption>
    </figure>
  );
}
