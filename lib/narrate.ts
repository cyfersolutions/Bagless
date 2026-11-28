// Reads one story page aloud and says when to turn it. The voice sets the pace:
// the page turns only after the whole line has been said.

import { isTalking, prefetch, speak, stopSpeaking, type Voice } from "./audio";

/** A page stays at least this long, then turns shortly after the voice finishes. */
export const SHORTEST = 3000;
export const BREATH = 1100;
/** A short wait first, so the page's sound can be heard. */
const LEAD = 350;

type Page = {
  text: string;
  /** The next page's words, fetched early so there is no long wait. */
  next?: string;
  voice: Voice;
  /** "loading" while the voice is on its way. */
  onVoice: (state: "quiet" | "loading" | "talking") => void;
  onTurn: () => void;
};

/** Starts reading. Call the returned function when leaving the page early. */
export function narrate({ text, next, voice, onVoice, onTurn }: Page): () => void {
  const began = Date.now();
  let left = false;
  let speaking = false;
  let waiting = 0;
  const tell = () => {
    onVoice("loading");
    speaking = true;
    speak(text, voice, {
      onStart: () => {
        onVoice("talking");
        if (next) prefetch(next, voice);
      },
      onEnd: () => {
        speaking = false;
        onVoice("quiet");
        waiting = window.setTimeout(onTurn, Math.max(BREATH, SHORTEST - (Date.now() - began)));
      },
      // Something else spoke, such as a tapped button. Once it is quiet, read this page again.
      onCancel: () => {
        speaking = false;
        if (left) return;
        onVoice("quiet");
        const retry = () => {
          if (isTalking()) waiting = window.setTimeout(retry, 500);
          else tell();
        };
        waiting = window.setTimeout(retry, 700);
      },
    });
  };
  waiting = window.setTimeout(tell, LEAD);
  return () => {
    left = true;
    window.clearTimeout(waiting);
    onVoice("quiet");
    // Only our own line is stopped, never praise that has started since.
    if (speaking) stopSpeaking();
  };
}
