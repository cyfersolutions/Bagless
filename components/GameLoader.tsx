"use client";

import dynamic from "next/dynamic";
import { AssetProvider } from "@/lib/assets";
import { Loading } from "./ui/Loading";

// The game needs WebGL, audio and localStorage, so it only runs in the browser.
const Game = dynamic(() => import("./Game"), { ssr: false, loading: () => <Loading /> });

export function GameLoader({ files }: { files: string[] }) {
  return (
    <AssetProvider files={files}>
      <Game />
    </AssetProvider>
  );
}
