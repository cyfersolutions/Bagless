"use client";

import { Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { speak } from "@/lib/audio";
import { SUGGESTIONS, reply, type Reply } from "@/lib/buddyBrain";
import type { Buddy } from "@/lib/content";
import type { Progress } from "@/lib/progress";
import { Panel } from "./Panel";

export type Message = { id: number; from: "child" | "buddy"; text: string; action?: Reply["action"] };

type Props = {
  buddy: Buddy;
  progress: Progress;
  messages: Message[];
  onMessages: (messages: Message[]) => void;
  onAction: (action: NonNullable<Reply["action"]>) => void;
  onClose: () => void;
};

/** Type to the buddy; it answers in writing and out loud. Nothing typed leaves this device. */
export function BuddyChat({ buddy, progress, messages, onMessages, onAction, onClose }: Props) {
  const [draft, setDraft] = useState("");
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (messages.length === 0) speak(buddy.hello, buddy.id);
  }, [messages.length, buddy]);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length]);

  const send = (raw: string) => {
    const text = raw.trim().slice(0, 120);
    if (!text) return;
    const answer = reply(text, buddy, progress);
    const id = messages.length;
    onMessages([...messages, { id, from: "child", text }, { id: id + 1, from: "buddy", ...answer }].slice(-30) as Message[]);
    setDraft("");
    speak(answer.text, buddy.id);
  };

  return (
    <Panel title={`Talk to ${buddy.name}`} onClose={onClose}>
      <div className="flex h-[min(42dvh,22rem)] flex-col gap-2 overflow-y-auto rounded-3xl bg-white/70 p-3" aria-live="polite">
        <p data-speak className="max-w-[85%] self-start rounded-3xl rounded-bl-md px-4 py-2 text-lg font-medium text-white" style={{ background: buddy.color }}>
          {buddy.hello}
        </p>
        {messages.map((m) =>
          m.from === "child" ? (
            <p key={`${m.id}c`} className="max-w-[85%] self-end rounded-3xl rounded-br-md bg-white px-4 py-2 text-lg font-medium shadow">
              {m.text}
            </p>
          ) : (
            <div key={`${m.id}b`} className="flex max-w-[85%] flex-col items-start gap-1 self-start">
              <p data-speak className="rounded-3xl rounded-bl-md px-4 py-2 text-lg font-medium text-white" style={{ background: buddy.color }}>
                {m.text}
              </p>
              {m.action && (
                <button type="button" className="rounded-full border-2 border-[#8a6a3a] bg-[#fff1d2] px-4 py-1 font-semibold" onClick={() => onAction(m.action!)}>
                  {m.action === "homework" ? "Open homework" : "Open my trail"}
                </button>
              )}
            </div>
          ),
        )}
        <div ref={end} />
      </div>
      <div className="flex flex-wrap gap-2">
        {SUGGESTIONS[progress.level ?? "kg"].map((s) => (
          <button key={s} type="button" onClick={() => send(s)} className="rounded-full border-2 border-[#d3b883] bg-white px-4 py-2 text-lg font-semibold">
            {s}
          </button>
        ))}
      </div>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          send(draft);
        }}
      >
        <input value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={120} autoComplete="off" aria-label={`Message to ${buddy.name}`} placeholder="Type here…" className="min-w-0 flex-1 rounded-full border-4 border-[#d3b883] bg-white px-5 py-3 text-xl font-medium outline-none select-text focus:border-[#e0912a]" />
        <button type="submit" aria-label="Send" className="grid size-16 shrink-0 place-items-center rounded-full bg-[#3f9c4c] text-white shadow-[0_4px_0_#276b32]">
          <Send className="size-7" />
        </button>
      </form>
    </Panel>
  );
}
