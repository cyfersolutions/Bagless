import { apiKey, audioResponse, cached, refuse, soundEffect } from "@/lib/server/elevenlabs";

// Only these sounds can be generated, so nobody can spend credits on their own prompts.
const SOUNDS: Record<string, [prompt: string, seconds: number]> = {
  tap: ["soft friendly wooden button click for a children's game", 0.5],
  correct: ["cheerful bright success chime for a children's game", 1],
  wrong: ["gentle soft try-again boop, kind and not scary", 0.8],
  celebrate: ["happy children's game victory fanfare with sparkles", 2.5],
  stamp: ["rubber stamp thump followed by a magical sparkle", 1.2],
  door: ["old wooden cottage door creaking open and closing", 1.6],
  scroll: ["unrolling a paper scroll", 1],
  cow: ["a friendly cow mooing once", 2],
  horse: ["a horse neighing once", 2],
  dog: ["a small friendly dog barking twice", 1.2],
  deer: ["a gentle deer call in a forest", 1.5],
  donkey: ["a donkey braying once", 2],
  fox: ["a small playful fox yip", 1.2],
  splash: ["a small water splash in a stream", 1],
  pop: ["a bright cartoon balloon pop, playful and soft", 0.6],
  jump: ["a bouncy cartoon jump boing", 0.6],
  magic: ["a magical sparkle whoosh for a children's game", 1.4],
  ambience: ["calm village countryside ambience with songbirds and a light breeze, seamless loop", 20],
};

export async function GET(request: Request) {
  const refused = refuse(request);
  if (refused) return refused;
  const name = new URL(request.url).searchParams.get("name") ?? "";
  if (!Object.hasOwn(SOUNDS, name)) return new Response("Unknown sound", { status: 400 });
  if (!apiKey()) return new Response("Sound is not set up", { status: 501 });
  try {
    return audioResponse(await cached(`sfx:${name}`, () => soundEffect(...SOUNDS[name])));
  } catch {
    return new Response("Sound service failed", { status: 502 });
  }
}
