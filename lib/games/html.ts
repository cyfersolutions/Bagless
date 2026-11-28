// Games that are web pages in public/, not made by the game engine. They open full screen from the Games list.

import type { LevelId } from "../content";

/** The folder in public/ that holds the pages and their shared support.js. */
const FOLDER = "Drip's Big Change game";

export type HtmlGame = {
  id: string;
  /** The classes whose Games list shows it. Add "kg" or "junior" to show it there too. */
  levels: LevelId[];
  kind: string;
  emoji: string;
  title: string;
  about: string;
  /** Where the page is served from. Spaces are encoded. */
  src: string;
};

const page = (file: string) => encodeURI(`/${FOLDER}/${file}`);

export const HTML_GAMES: HtmlGame[] = [
  {
    id: "html-drip",
    levels: ["senior"],
    kind: "Puzzle",
    emoji: "💧",
    title: "Drip's Big Change",
    about: "Be ice, water or steam to reach the goal",
    src: page("Drip's Big Change v2.dc.html"),
  },
  {
    id: "html-picnic-pals",
    levels: ["senior"],
    kind: "Letters & numbers",
    emoji: "🧺",
    title: "Picnic Pals",
    about: "Letters, sounds and numbers with a friend",
    src: page("Picnic Pals.dc.html"),
  },
  {
    id: "html-sorting-station",
    levels: ["senior"],
    kind: "Sorting",
    emoji: "📦",
    title: "Sorting Station",
    about: "Drop each thing in the right letter bin",
    src: page("Sorting Station.dc.html"),
  },
];

export const htmlGamesFor = (level: LevelId) => HTML_GAMES.filter((g) => g.levels.includes(level));
export const htmlGameById = (id: string) => HTML_GAMES.find((g) => g.id === id);
