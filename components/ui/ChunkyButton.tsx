import type { ReactNode } from "react";

type Props = {
  children: ReactNode;
  color?: string;
  deep?: string;
  round?: boolean;
  light?: boolean;
  disabled?: boolean;
  className?: string;
  label?: string;
  onClick?: () => void;
};

/** The app's one button: a chunky toy key with a big target for small hands. */
export function ChunkyButton({ children, color = "#ffc83d", deep = "#d99a0b", round, light, disabled, className = "", label, onClick }: Props) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      // Disabled buttons take their grey from the stylesheet, which inline colours would override.
      style={disabled ? undefined : { ["--c" as string]: light ? "#ffffff" : color, ["--d" as string]: light ? "#cfc8e0" : deep }}
      className={`chunky ${round ? "chunky-round" : ""} ${light ? "chunky-light" : ""} ${className}`}
    >
      {children}
    </button>
  );
}
