"use client";

import dynamic from "next/dynamic";
import { AssetProvider } from "@/lib/assets";
import { Loading } from "./ui/Loading";

// The app needs WebGL, audio and browser storage, so it only runs in the browser.
const Portal = dynamic(() => import("./Portal"), { ssr: false, loading: () => <Loading /> });

export function GameLoader({ files }: { files: string[] }) {
  return (
    <AssetProvider files={files}>
      <Portal />
    </AssetProvider>
  );
}
