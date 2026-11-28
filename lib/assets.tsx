"use client";

import { createContext, useCallback, useContext, useMemo, type ReactNode } from "react";

/**
 * The server lists what is inside public/assets and public/videos. Anything
 * present is used; anything missing falls back to a stand-in built in code.
 */
const AssetContext = createContext<ReadonlySet<string>>(new Set());

export function AssetProvider({ files, children }: { files: string[]; children: ReactNode }) {
  const set = useMemo(() => new Set(files), [files]);
  return <AssetContext.Provider value={set}>{children}</AssetContext.Provider>;
}

/** Returns a function giving the URL of a file under public/, or null if it isn't there. */
export function useAsset() {
  const set = useContext(AssetContext);
  return useCallback((path: string) => (set.has(path) ? `/${path}` : null), [set]);
}

export function useAssetSet() {
  return useContext(AssetContext);
}
