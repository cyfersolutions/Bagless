// The school's cheerful paint box.

export const BRIGHT = ["#ff6b6b", "#ffa94d", "#ffd43b", "#69db7c", "#4dabf7", "#b197fc", "#f783ac", "#3bc9db"];

/** Picks colours in turn, going round again when they run out. */
export const colour = (i: number) => BRIGHT[((i % BRIGHT.length) + BRIGHT.length) % BRIGHT.length];
