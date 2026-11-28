"use client";

import { Html } from "@react-three/drei";
import { createContext, useContext, useRef, type ComponentProps, type ReactNode, type RefObject } from "react";

const LayerContext = createContext<RefObject<HTMLDivElement> | null>(null);

/** Wraps a Canvas and owns the DOM layer that 3D labels are drawn into. */
export function LabelStage({ children }: { children: ReactNode }) {
  const layer = useRef<HTMLDivElement>(null!);
  return (
    <div ref={layer} className="relative size-full overflow-hidden">
      <LayerContext.Provider value={layer}>{children}</LayerContext.Provider>
    </div>
  );
}

/**
 * An HTML label pinned to a 3D point. drei's default container can change just
 * after the Canvas starts, which leaves the first label empty on React 19, so
 * every label gets the same stable layer instead.
 */
export function Label(props: ComponentProps<typeof Html>) {
  const layer = useContext(LayerContext);
  return <Html center portal={layer ?? undefined} {...props} />;
}
