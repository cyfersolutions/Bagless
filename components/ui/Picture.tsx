import type { ShapeName, Visual } from "@/lib/content";

const PATHS: Record<Exclude<ShapeName, "circle" | "square">, string> = {
  triangle: "M50 8 L94 88 L6 88 Z",
  star: "M50 5 L62 37 L96 39 L69 60 L79 93 L50 74 L21 93 L31 60 L4 39 L38 37 Z",
  heart: "M50 90 C10 64 4 42 10 28 C18 8 42 10 50 30 C58 10 82 8 90 28 C96 42 90 64 50 90 Z",
};

/** Renders a lesson picture. `size` is a CSS length. */
export function Picture({ visual, size }: { visual: Visual; size: string }) {
  if (visual.kind === "shape") {
    return (
      <svg viewBox="0 0 100 100" style={{ width: size, height: size }} role="img" aria-label={`${visual.shape} shape`}>
        <g fill={visual.color} stroke="#2b2350" strokeOpacity={0.25} strokeWidth={4} strokeLinejoin="round">
          {visual.shape === "circle" ? <circle cx="50" cy="50" r="42" /> : visual.shape === "square" ? <rect x="10" y="10" width="80" height="80" rx="6" /> : <path d={PATHS[visual.shape]} />}
        </g>
      </svg>
    );
  }
  if (visual.kind === "text") {
    return <span className="px-2 text-center leading-tight font-bold break-words" style={{ fontSize: `clamp(1rem, calc(${size} * 0.17), 2rem)` }}>{visual.text}</span>;
  }
  if (visual.kind === "glyph") {
    return (
      <span className="glyph" style={{ fontSize: `calc(${size} * ${visual.text.length > 1 ? 0.65 : 0.85})` }}>
        {visual.text}
      </span>
    );
  }
  const count = visual.count ?? 1;
  // Groups are laid out in short rows so a child can count them.
  const columns = count <= 3 ? count : count <= 4 ? 2 : count <= 6 ? 3 : count <= 8 ? 4 : 5;
  return (
    <span
      role="img"
      aria-label={`${count} × ${visual.emoji}`}
      className="grid place-items-center leading-none"
      style={{ gridTemplateColumns: `repeat(${columns}, auto)`, gap: "0.1em", fontSize: `calc(${size} * ${count === 1 ? 0.78 : 0.9 / Math.max(columns, 2.2)})` }}
    >
      {Array.from({ length: count }, (_, i) => (
        <span key={i}>{visual.emoji}</span>
      ))}
    </span>
  );
}
