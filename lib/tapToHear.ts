import { justSpoke, speak } from "./audio";

const READABLE = "[data-say], button, [data-speak], h1, h2, h3, p, li";

/** Reads aloud whatever the child taps. Anything that already spoke is left alone. */
export function tapToHear(event: MouseEvent) {
  const target = event.target;
  // Game controls are marked quiet: they are pressed constantly while playing.
  if (!(target instanceof Element) || target.closest("input, textarea, form button[type=submit], [data-quiet]")) return;
  const element = target.closest<HTMLElement>(READABLE);
  if (!element || justSpoke()) return;
  const words = element.dataset.say ?? element.getAttribute("aria-label") ?? element.innerText;
  // Emoji and symbols would be read out as their technical names.
  const clean = words.replace(/[\p{Extended_Pictographic}️●▲■★♥◆→·]/gu, " ").replace(/\s+/g, " ").trim();
  if (clean) speak(clean);
}
