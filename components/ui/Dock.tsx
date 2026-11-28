"use client";

import { CalendarCheck, Gamepad2, LayoutDashboard, MessageCircle, ScrollText } from "lucide-react";
import { playSound } from "@/lib/audio";
import type { Buddy } from "@/lib/content";

export type PanelName = "homework" | "attendance" | "chat" | "dashboard";

type Props = { buddy: Buddy; homeworkLeft: number; checkedIn: boolean; chat: boolean; /** Shows the Dashboard button (Grades 4–5). */ dashboard: boolean; onOpen: (panel: PanelName) => void; onGames: () => void };

/** Always within reach: homework, attendance and, for children who can write, the buddy. */
export function Dock({ buddy, homeworkLeft, checkedIn, chat, dashboard, onOpen, onGames }: Props) {
  const items = [
    { name: "homework" as const, label: "Homework", Icon: ScrollText, color: "#b5651d", badge: homeworkLeft ? String(homeworkLeft) : null },
    { name: "attendance" as const, label: "My trail", Icon: CalendarCheck, color: "#c0392b", badge: checkedIn ? null : "!" },
    { name: "chat" as const, label: `Ask ${buddy.name}`, Icon: MessageCircle, color: buddy.color, badge: null },
  ];
  return (
    <nav aria-label="My things" className="dock">
      {/* First in the row, before the games. Grades 4–5 only. */}
      {dashboard && (
        <button
          type="button"
          onClick={() => {
            playSound("scroll");
            onOpen("dashboard");
          }}
          style={{ background: "#2a62b8" }}
          className="dock-button"
        >
          <LayoutDashboard className="size-8" strokeWidth={2.5} />
          <span>Dashboard</span>
        </button>
      )}
      <button
        type="button"
        onClick={() => {
          playSound("magic");
          onGames();
        }}
        style={{ background: "#1e9e5a" }}
        className="dock-button"
      >
        <Gamepad2 className="size-8" strokeWidth={2.5} />
        <span>Games</span>
      </button>
      {items.filter((item) => chat || item.name !== "chat").map(({ name, label, Icon, color, badge }) => (
        <button
          key={name}
          type="button"
          onClick={() => {
            playSound(name === "chat" ? "tap" : "scroll");
            onOpen(name);
          }}
          style={{ background: color }}
          className={badge ? "dock-button dock-alert" : "dock-button"}
        >
          <Icon className="size-8" strokeWidth={2.5} />
          <span>{label}</span>
          {badge && <b aria-hidden>{badge}</b>}
        </button>
      ))}
    </nav>
  );
}
