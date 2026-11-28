import { apiKey, audioResponse, cached, isVoiceName, refuse, textToSpeech, voiceId } from "@/lib/server/elevenlabs";

const MAX_CHARS = 300;

export async function POST(request: Request) {
  const refused = refuse(request);
  if (refused) return refused;
  const body = await request.json().catch(() => null);
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  const name = body?.voice;
  const guide = isVoiceName(body?.guide) ? body.guide : undefined;
  if (!text || text.length > MAX_CHARS || !isVoiceName(name)) return new Response("Bad request", { status: 400 });

  const voice = voiceId(name, guide);
  // 501 tells the app to use the browser's own voice instead.
  if (!apiKey() || !voice) return new Response("Voice is not set up", { status: 501 });
  try {
    return audioResponse(await cached(`say:${voice}:${text}`, () => textToSpeech(voice, text)));
  } catch {
    return new Response("Voice service failed", { status: 502 });
  }
}
