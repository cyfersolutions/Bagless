"use client";

import { motion } from "framer-motion";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { ChunkyButton } from "./ChunkyButton";

/** A parchment sheet over the game, used for homework, attendance and chat. */
export function Panel({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-[60] grid place-items-center p-3">
      <button type="button" aria-label="Close" className="absolute inset-0 bg-[#1d1208]/55" onClick={onClose} />
      <motion.section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        initial={{ y: 60, scale: 0.9, opacity: 0 }}
        animate={{ y: 0, scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 220, damping: 20 }}
        className="parchment relative flex max-h-[92dvh] w-full max-w-3xl flex-col gap-4 overflow-y-auto p-4 sm:p-6"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-3xl font-bold sm:text-4xl">{title}</h2>
          <ChunkyButton round light label="Close" onClick={onClose}>
            <X className="size-7" strokeWidth={3} />
          </ChunkyButton>
        </div>
        {children}
      </motion.section>
    </div>
  );
}
