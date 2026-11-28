import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { GameLoader } from "@/components/GameLoader";

/** The only places the app looks. Downloaded packs kept in subfolders are ignored. */
const MEDIA_FOLDERS = ["assets/models", "assets/lottie", "assets/audio", "assets/textures", "videos", "dashboard"];

/** Lists the downloaded media. Re-read on each refresh in dev, and once per production build. */
function listMedia(folder: string): string[] {
  const root = join(process.cwd(), "public", folder);
  if (!existsSync(root)) return [];
  return readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isFile() && !entry.name.startsWith("."))
    .map((entry) => `${folder}/${entry.name}`);
}

export default function Home() {
  return <GameLoader files={MEDIA_FOLDERS.flatMap(listMedia)} />;
}
