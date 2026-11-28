// Hands-on activities, with no 3D or React in them. An activity holds its own
// state, reacts to commands, and describes what should stand in the scene. The
// 3D scene only draws that description, so every mission can be tested alone.

import type { Sound } from "../audio";
import type { Model } from "../worlds";

export type Vec3 = [number, number, number];

export type Fx = "steam" | "smoke" | "flame" | "drops" | "frost";

type Base = {
  /** Keep this stable: a thing whose position changes glides to its new place. */
  id: string;
  at: Vec3;
  turn?: number;
  /** The command sent when this is tapped. */
  tap?: string;
  /** Words on a sign under it. */
  label?: string;
  ring?: "pick" | "good" | "bad";
  /** For things that move all the time: follow closely instead of gliding. */
  live?: boolean;
};

export type Thing = Base &
  (
    | { type: "model"; model: Model }
    | { type: "actor"; src: string; height: number }
    /** A wooden board standing up, with big writing. */
    | { type: "board"; text: string; width: number; big?: boolean }
    /** A flat mat on the ground. */
    | { type: "pad"; size: [number, number]; colour: string; round?: boolean }
    | { type: "block"; size: Vec3; colour: string; opacity?: number; tilt?: number }
    /** A slice of a round pizza. Angles are in radians. */
    | { type: "wedge"; radius: number; from: number; to: number }
    /** A coin lying flat with its value on top. */
    | { type: "coin"; value: number }
    | { type: "balloon"; colour: string; text?: string; big?: boolean }
    /** A throwing star in the games. */
    | { type: "star" }
    | { type: "fx"; fx: Fx; amount?: number }
  );

export type Scene = {
  things: Thing[];
  /** How wide a view is needed, in scene units. */
  width: number;
};

/** What stands behind the activity. */
export type Setting = "garden" | "market" | "farm" | "kitchen" | "library" | "forest" | "open";

export type Button = { id: string; label: string; on?: boolean; main?: boolean };

export type Outcome<S> = { state: S; say?: string; sound?: Sound };

export type Predict = { question: string; options: string[]; answer: number };

export type Mission<S> = {
  id: string;
  title: string;
  task: string;
  /** A guess to make before trying. Guessing wrong costs nothing. */
  predict?: Predict;
  /** What the child should have noticed. */
  learned: string;
  setup: (previous: S) => S;
  done: (s: S) => boolean;
  hint: (s: S) => string;
  /** Commands that complete the mission. "wait:5" lets five seconds pass. Used by the tests. */
  solve: string[];
};

export type Activity<S> = {
  setting: Setting;
  start: S;
  missions: Mission<S>[];
  act: (s: S, command: string) => Outcome<S>;
  /** For things that happen over time. */
  step?: (s: S, dt: number) => S;
  view: (s: S, tall: boolean) => Scene;
  buttons: (s: S) => Button[];
  /** Short facts shown on screen, such as a price or a count. */
  readout?: (s: S) => string[];
};

// Every activity keeps its own kind of state, so the list of them can't name one.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyActivity = Activity<any>;

/** How one item looks. */
export type Show = { model: Model } | { actor: string; height: number } | { text: string; width?: number } | { coin: number };

export function thingFor(show: Show, base: Base): Thing {
  if ("model" in show) return { ...base, type: "model", model: show.model };
  if ("actor" in show) return { turn: 0.6, ...base, type: "actor", src: show.actor, height: show.height };
  if ("coin" in show) return { ...base, type: "coin", value: show.coin };
  return { ...base, type: "board", text: show.text, width: show.width ?? 1.1 };
}

/* ---------- Layout ---------- */

/** Rows of places centred on x = 0. Extra rows go further back, or further forward. */
export function grid(count: number, columns: number, spacing: number, depth: number, z: number, towards: 1 | -1 = -1): Vec3[] {
  const cols = Math.max(1, Math.min(columns, count));
  const rows = Math.ceil(count / cols);
  return Array.from({ length: count }, (_, i): Vec3 => {
    const row = Math.floor(i / cols);
    const inRow = row === rows - 1 ? count - row * cols : cols;
    return [((i % cols) - (inRow - 1) / 2) * spacing, 0, z + towards * row * depth];
  });
}

/** The same shuffle every time, so a puzzle never starts already solved by luck. */
export function mixed<T>(list: readonly T[], seed: number): T[] {
  const keyed = list.map((item, i) => ({ item, key: Math.abs(Math.sin((i + 1) * 91.7 + seed * 13.3) * 43758.5453) % 1 }));
  return keyed.sort((a, b) => a.key - b.key).map((k) => k.item);
}

const seedOf = (text: string) => [...text].reduce((n, c) => n + c.charCodeAt(0), 0);

/* ---------- Shared parts of the puzzle activities ---------- */

type Story = { id: string; title: string; task: string; predict?: Predict; learned: string; hint: string };

type Solvable = { round: number; solved: boolean };

function missionsFor<R extends Story, S extends Solvable>(rounds: R[], fresh: (index: number) => S, solve: (round: R) => string[]): Mission<S>[] {
  return rounds.map((round, index) => ({
    id: round.id,
    title: round.title,
    task: round.task,
    predict: round.predict,
    learned: round.learned,
    setup: () => fresh(index),
    done: (s) => s.round === index && s.solved,
    hint: () => round.hint,
    solve: solve(round),
  }));
}

export const right = <S extends Solvable>(state: S): Outcome<S> => ({ state: { ...state, solved: true }, say: "That's right!", sound: "correct" });
export const notYet = <S>(state: S, say: string): Outcome<S> => ({ state, say, sound: "wrong" });
export const tapped = <S>(state: S, say?: string): Outcome<S> => ({ state, say, sound: "tap" });

export const split = (command: string): [string, string] => {
  const at = command.indexOf(":");
  return at < 0 ? [command, ""] : [command.slice(0, at), command.slice(at + 1)];
};

const CHECK: Button = { id: "check", label: "Check my answer", main: true };

/* ---------- Sorting things into groups ---------- */

export type Bin = { id: string; label: string; colour: string };
export type SortItem = { id: string; label: string; show: Show; bin: string; /** Said if it is put in the wrong group. */ why: string };
export type SortRound = Story & { bins: Bin[]; items: SortItem[] };

type SortState = { round: number; placed: Record<string, string>; picked: string | null; wrong: string[]; solved: boolean };

export function sorting(setting: Setting, rounds: SortRound[]): Activity<SortState> {
  const fresh = (round: number): SortState => ({ round, placed: {}, picked: null, wrong: [], solved: false });
  return {
    setting,
    start: fresh(0),
    missions: missionsFor(rounds, fresh, (r) => [...r.items.flatMap((i) => [`item:${i.id}`, `bin:${i.bin}`]), "check"]),
    act(s, command) {
      if (s.solved) return { state: s };
      const [verb, id] = split(command);
      const r = rounds[s.round];
      if (verb === "item") {
        const item = r.items.find((i) => i.id === id);
        if (!item) return { state: s };
        if (s.placed[id]) {
          const placed = { ...s.placed };
          delete placed[id];
          return tapped({ ...s, placed, picked: id, wrong: [] }, `${item.label}. Choose its group.`);
        }
        return tapped({ ...s, picked: s.picked === id ? null : id }, item.label);
      }
      if (verb === "bin") {
        const bin = r.bins.find((b) => b.id === id);
        if (!bin) return { state: s };
        if (!s.picked) return tapped(s, `${bin.label}. First tap a thing to move.`);
        return tapped({ ...s, placed: { ...s.placed, [s.picked]: id }, picked: null, wrong: [] });
      }
      if (verb === "check") {
        if (Object.keys(s.placed).length < r.items.length) return notYet(s, "Put everything into a group first.");
        const wrong = r.items.filter((i) => s.placed[i.id] !== i.bin);
        if (!wrong.length) return right({ ...s, wrong: [], picked: null });
        return notYet({ ...s, wrong: wrong.map((i) => i.id) }, `Look at ${wrong[0].label} again. ${wrong[0].why}`);
      }
      return { state: s };
    },
    view(s, tall) {
      const r = rounds[s.round];
      const binWidth = tall ? 1.6 : 3;
      const binSpots = grid(r.bins.length, 3, binWidth + 0.2, 0, 1.5);
      const words = r.items.some((i) => "text" in i.show);
      const gap = tall ? 1.7 : words ? 1.95 : 1.75;
      const waiting = grid(r.items.length, tall ? 3 : 6, gap, tall ? 2.2 : 1.9, -1.1);
      const things: Thing[] = r.bins.map((bin, k) => ({
        type: "pad",
        id: `bin-${bin.id}`,
        at: binSpots[k],
        size: [binWidth, 2.3],
        colour: bin.colour,
        tap: `bin:${bin.id}`,
        label: bin.label,
      }));
      r.items.forEach((item, i) => {
        const home = s.placed[item.id];
        let at = waiting[i];
        // Word cards take two to a row inside a group. Other things fit three.
        const across = tall || words ? 2 : 3;
        if (home) {
          const k = r.bins.findIndex((b) => b.id === home);
          const mates = r.items.filter((x) => s.placed[x.id] === home);
          const n = mates.indexOf(item);
          at = [binSpots[k][0] + ((n % across) - (across - 1) / 2) * (binWidth / across), 0.05, binSpots[k][2] - 0.65 + Math.floor(n / across) * (words ? 0.95 : 0.75)];
        }
        // Cards shrink to fit the space they are in.
        const show = "text" in item.show ? { ...item.show, width: Math.min(item.show.width ?? 1.1, home ? binWidth / across - 0.06 : gap - 0.1) } : item.show;
        things.push(
          thingFor(show, {
            id: item.id,
            at: s.picked === item.id ? [at[0], at[1] + 0.35, at[2]] : at,
            tap: `item:${item.id}`,
            label: home || "text" in item.show ? undefined : item.label,
            ring: s.picked === item.id ? "pick" : s.wrong.includes(item.id) ? "bad" : s.solved ? "good" : undefined,
          }),
        );
      });
      return { things, width: tall ? 6 : Math.max(10.5, r.bins.length * (binWidth + 0.2) + 0.8, Math.min(6, r.items.length) * gap + 0.6) };
    },
    buttons: (s) => [...rounds[s.round].bins.map((b) => ({ id: `bin:${b.id}`, label: `→ ${b.label}` })), CHECK],
    readout: (s) => {
      const picked = rounds[s.round].items.find((i) => i.id === s.picked);
      return picked ? [`Holding: ${picked.label}`] : [];
    },
  };
}

/* ---------- Putting cards in order ---------- */

export type Card = { id: string; label: string; show: Show };
export type OrderRound = Story & {
  cards: Card[];
  /** The labels in the right order. Cards not named here are there to trick. */
  answer: string[];
  sign?: string;
  props?: Thing[];
};

type OrderState = { round: number; picked: string[]; wrong: number | null; solved: boolean };

export function ordering(setting: Setting, rounds: OrderRound[]): Activity<OrderState> {
  const fresh = (round: number): OrderState => ({ round, picked: [], wrong: null, solved: false });
  const solution = (r: OrderRound) => {
    const used = new Set<string>();
    return r.answer.map((label) => {
      const card = r.cards.find((c) => c.label === label && !used.has(c.id))!;
      used.add(card.id);
      return `card:${card.id}`;
    });
  };
  return {
    setting,
    start: fresh(0),
    missions: missionsFor(rounds, fresh, (r) => [...solution(r), "check"]),
    act(s, command) {
      if (s.solved) return { state: s };
      const [verb, id] = split(command);
      const r = rounds[s.round];
      if (verb === "card") {
        const card = r.cards.find((c) => c.id === id);
        if (!card) return { state: s };
        if (s.picked.includes(id)) return tapped({ ...s, picked: s.picked.filter((p) => p !== id), wrong: null }, card.label);
        if (s.picked.length >= r.answer.length) return notYet(s, "Every space is full. Tap a card to take it back.");
        return tapped({ ...s, picked: [...s.picked, id], wrong: null }, card.label);
      }
      if (verb === "clear") return tapped({ ...s, picked: [], wrong: null });
      if (verb === "check") {
        if (s.picked.length < r.answer.length) return notYet(s, "Fill every space first.");
        const wrong = r.answer.findIndex((label, i) => r.cards.find((c) => c.id === s.picked[i])?.label !== label);
        if (wrong < 0) return right({ ...s, wrong: null });
        return notYet({ ...s, wrong }, `Look at number ${wrong + 1} again. ${r.hint}`);
      }
      return { state: s };
    },
    view(s, tall) {
      const r = rounds[s.round];
      const across = tall ? 3 : 6;
      const gap = tall ? 1.75 : 1.85;
      const spaces = grid(r.answer.length, across, gap, 1.7, 1, 1);
      const shuffled = mixed(r.cards, seedOf(r.id));
      const waiting = grid(r.cards.length, across, gap, tall ? 2.3 : 1.7, -1.2);
      const things: Thing[] = [...(r.props ?? [])];
      spaces.forEach((at, i) => things.push({ type: "pad", id: `space-${i}`, at, size: [gap - 0.2, 1.35], colour: s.wrong === i ? "#ff8f8f" : "#fff0c2", label: String(i + 1) }));
      shuffled.forEach((card, i) => {
        const place = s.picked.indexOf(card.id);
        const at = place < 0 ? waiting[i] : spaces[place];
        things.push(
          thingFor(card.show, {
            id: card.id,
            at: [at[0], place < 0 ? 0 : 0.05, at[2]],
            tap: `card:${card.id}`,
            label: "text" in card.show ? undefined : card.label,
            ring: s.solved && place >= 0 ? "good" : s.wrong !== null && place === s.wrong ? "bad" : undefined,
          }),
        );
      });
      if (r.sign) things.push({ type: "board", id: "sign", at: [0, 0.35, -3], text: r.sign, width: Math.min(tall ? 4.5 : 7, 1.5 + r.sign.length * 0.3) });
      return { things, width: tall ? 6 : Math.max(10, Math.min(r.cards.length, across) * gap + 1) };
    },
    buttons: () => [{ id: "clear", label: "Start again" }, CHECK],
  };
}

/* ---------- Choosing and collecting things ---------- */

export type Supply = { id: string; label: string; show: Show; tags: string[]; value?: number };

export type CollectRound = Story & {
  supplies: Supply[];
  /** What the chosen things go onto. */
  into: { label: string; colour: string; round?: boolean };
  /** Each supply can be chosen only once. Otherwise there is an endless amount. */
  once?: boolean;
  /** Things already there when the mission starts. */
  begin?: string[];
  /** Says what is still wrong, or null when it is right. */
  judge: (picked: Supply[]) => string | null;
  sign?: string;
  readout?: (picked: Supply[]) => string[];
  props?: Thing[];
  answer: string[];
};

type CollectState = { round: number; picked: { key: number; id: string }[]; next: number; solved: boolean };

const MOST = 20;

export function collecting(setting: Setting, rounds: CollectRound[]): Activity<CollectState> {
  const fresh = (round: number): CollectState => {
    const begin = rounds[round].begin ?? [];
    return { round, picked: begin.map((id, key) => ({ key, id })), next: begin.length, solved: false };
  };
  const chosen = (s: CollectState) => s.picked.map((p) => rounds[s.round].supplies.find((x) => x.id === p.id)!);
  return {
    setting,
    start: fresh(0),
    // The answer lists what should end up there, so first clear whatever it started with.
    missions: missionsFor(rounds, fresh, (r) => [...(r.begin ?? []).map((_, key) => `remove:${key}`), ...r.answer.map((id) => `add:${id}`), "check"]),
    act(s, command) {
      if (s.solved) return { state: s };
      const [verb, id] = split(command);
      const r = rounds[s.round];
      if (verb === "add") {
        const supply = r.supplies.find((x) => x.id === id);
        if (!supply) return { state: s };
        if (r.once && s.picked.some((p) => p.id === id)) return { state: s };
        if (s.picked.length >= MOST) return notYet(s, "That's too many! Take some away.");
        return tapped({ ...s, picked: [...s.picked, { key: s.next, id }], next: s.next + 1 }, supply.label);
      }
      if (verb === "remove") return tapped({ ...s, picked: s.picked.filter((p) => p.key !== Number(id)) });
      if (verb === "clear") return tapped(fresh(s.round));
      if (verb === "check") {
        const problem = r.judge(chosen(s));
        return problem ? notYet(s, problem) : right(s);
      }
      return { state: s };
    },
    view(s, tall) {
      const r = rounds[s.round];
      // A long shelf gets more columns, so that it needs fewer rows.
      const many = r.supplies.length > (tall ? 9 : 12);
      const shelf = grid(r.supplies.length, tall ? (many ? 4 : 3) : many ? 8 : 6, tall ? (many ? 1.35 : 1.7) : many ? 1.4 : 1.75, 2, -1.1);
      const padWidth = tall ? 5.2 : 8;
      const across = tall ? 4 : 7;
      const heap = grid(s.picked.length, across, padWidth / across, 0.8, 0.9, 1);
      const things: Thing[] = [
        ...(r.props ?? []),
        { type: "pad", id: "into", at: [0, 0, 1.7], size: [padWidth, 2.5], colour: r.into.colour, round: r.into.round, label: r.into.label },
      ];
      r.supplies.forEach((supply, i) => {
        if (r.once && s.picked.some((p) => p.id === supply.id)) return;
        // An endless supply stays put, so its copy needs its own name.
        // A coin already shows its number, so it needs no name under it.
        things.push(thingFor(supply.show, { id: r.once ? supply.id : `shelf-${supply.id}`, at: shelf[i], tap: `add:${supply.id}`, label: "coin" in supply.show ? undefined : supply.label }));
      });
      s.picked.forEach((p, i) => {
        const supply = r.supplies.find((x) => x.id === p.id)!;
        things.push(thingFor(supply.show, { id: r.once ? supply.id : `pick-${p.key}`, at: [heap[i][0], 0.05, heap[i][2]], tap: `remove:${p.key}`, ring: s.solved ? "good" : undefined }));
      });
      if (r.sign) things.push({ type: "board", id: "sign", at: [0, 0.35, -3], text: r.sign, width: Math.min(tall ? 4.5 : 7, 1.5 + r.sign.length * 0.24) });
      return { things, width: tall ? 6 : 11 };
    },
    buttons: () => [{ id: "clear", label: "Start again" }, CHECK],
    readout: (s) => rounds[s.round].readout?.(chosen(s)) ?? [],
  };
}

/* ---------- Sharing into equal groups ---------- */

export type GroupRound = Story & {
  crates: number;
  item: Show;
  /** How many there are to share. Left out when there is no limit. */
  total?: number;
  judge: (counts: number[], left: number) => string | null;
  /** Commands that make the right groups. */
  answer: string[];
  readout?: string[];
};

type GroupState = { round: number; counts: number[]; solved: boolean };

const PER_CRATE = 10;

export function grouping(setting: Setting, rounds: GroupRound[], crate: Model): Activity<GroupState> {
  const fresh = (round: number): GroupState => ({ round, counts: Array.from({ length: rounds[round].crates }, () => 0), solved: false });
  const leftOf = (s: GroupState) => {
    const total = rounds[s.round].total;
    return total === undefined ? Infinity : total - s.counts.reduce((a, b) => a + b, 0);
  };
  return {
    setting,
    start: fresh(0),
    missions: missionsFor(rounds, fresh, (r) => [...r.answer, "check"]),
    act(s, command) {
      if (s.solved) return { state: s };
      const [verb, id] = split(command);
      const r = rounds[s.round];
      const i = Number(id);
      if (verb === "crate") {
        if (leftOf(s) < 1) return notYet(s, "There are none left to share.");
        if (s.counts[i] >= PER_CRATE) return notYet(s, "This crate is full.");
        return tapped({ ...s, counts: s.counts.map((c, k) => (k === i ? c + 1 : c)) });
      }
      if (verb === "takeout") return tapped({ ...s, counts: s.counts.map((c, k) => (k === i ? Math.max(0, c - 1) : c)) });
      if (verb === "deal") {
        if (leftOf(s) < s.counts.length) return notYet(s, "There aren't enough left to give one to every crate.");
        if (s.counts.some((c) => c >= PER_CRATE)) return notYet(s, "A crate is full.");
        return tapped({ ...s, counts: s.counts.map((c) => c + 1) }, "One more in every crate.");
      }
      if (verb === "clear") return tapped(fresh(s.round));
      if (verb === "check") {
        const problem = r.judge(s.counts, leftOf(s));
        return problem ? notYet(s, problem) : right(s);
      }
      return { state: s };
    },
    view(s, tall) {
      const r = rounds[s.round];
      const spots = grid(r.crates, tall ? 2 : 5, tall ? 2.6 : 2.25, 2.4, 0.4, 1);
      const things: Thing[] = [];
      spots.forEach((at, k) => {
        things.push({ type: "pad", id: `mat-${k}`, at, size: [2, 2.1], colour: "#f3d9a4", tap: `crate:${k}`, label: `Crate ${k + 1}: add 1` });
        things.push({ type: "model", id: `crate-${k}`, at: [at[0], 0, at[2] - 0.75], model: crate, tap: `crate:${k}` });
        // Two rows of five make the amounts easy to count.
        for (let n = 0; n < s.counts[k]; n++) {
          things.push(thingFor(r.item, { id: `in-${k}-${n}`, at: [at[0] + ((n % 5) - 2) * 0.37, 0.05, at[2] + 0.05 + Math.floor(n / 5) * 0.5], tap: `takeout:${k}`, ring: s.solved ? "good" : undefined }));
        }
      });
      const left = leftOf(s);
      const spare = grid(Number.isFinite(left) ? left : 8, tall ? 8 : 14, tall ? 0.6 : 0.65, 0.65, -1.8);
      spare.forEach((at, n) => things.push(thingFor(r.item, { id: `spare-${n}`, at })));
      return { things, width: tall ? 6 : Math.max(10, r.crates * 2.25 + 0.8) };
    },
    buttons: () => [{ id: "deal", label: "Give 1 to every crate" }, { id: "clear", label: "Start again" }, CHECK],
    readout: (s) => rounds[s.round].readout ?? [],
  };
}
