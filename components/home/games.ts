import { NAME as RAIDERS } from "@/components/royale/name";
import { GAME_PATH } from "@/lib/star/gamePath";
import { NAME as TACKLE_STORM } from "@/lib/survivors/name";
import { withoutPaused } from "@/lib/rankingsPaused";

/**
 * THE GAMES ON THE PUBLIC HOME (Harry, 12 Nov 2026).
 * The same public games as the site menu (components/GameSidebar.tsx). A game
 * goes here only when anyone can open its page. Squad Builder is not here: it
 * is testers only.
 */
export const MAIN_GAME = {
  name: "Road to the Golden Ball",
  href: GAME_PATH,
  line: "A football career game. Start as a kid at a trial, play your matches and work your way to the top.",
} as const;

export type TileId = "draft" | "ttt" | "tenable" | "rankings" | "blind" | "fansfc";

export interface HomeGame {
  id: TileId;
  name: string;
  /** 3 to 5 words. */
  line: string;
  href: string;
}

const ALL_MORE_GAMES: HomeGame[] = [
  { id: "draft", name: "Draft", line: "Pick your dream eleven", href: "/draft" },
  { id: "ttt", name: "Tic Tac Toe", line: "Name players, win squares", href: "/tic-tac-toe" },
  { id: "tenable", name: "Ten-A-Ball", line: "Ten answers to find", href: "/tenable" },
  { id: "rankings", name: "Rankings", line: "Sort players into tiers", href: "/tierlists" },
  { id: "blind", name: "Blind Rankings", line: "Rank them one by one", href: "/blind-rankings" },
  // Fans FC (Harry, 1 Dec 2026): the club our followers run. Its own game, not
  // part of Road to the Golden Ball; open in every launch mode.
  { id: "fansfc", name: "Fans FC", line: "Followers run the club", href: "/fans-fc" },
];

/** The tiles shown. Rankings and Blind Rankings drop out while paused (lib/rankingsPaused.ts). */
export const MORE_GAMES: HomeGame[] = withoutPaused(ALL_MORE_GAMES);

/**
 * Games only the team and testers can open (TeamGames.tsx shows them to those
 * people only). Picture: public/home/thumbs/<id>.webp, 600 x 600.
 */
export const TEAM_GAMES: { name: string; href: string; art: string }[] = [
  { name: "Pro Career", href: "/pro-career", art: "/home/thumbs/procareer.webp" },
  { name: "Unsaveable", href: "/unsaveable", art: "/home/thumbs/unsaveable.webp" },
  { name: "Read the Game", href: "/read-the-game", art: "/home/thumbs/readthegame.webp" },
  { name: "Mind the Window", href: "/mind-the-window", art: "/home/thumbs/mindthewindow.webp" },
  { name: RAIDERS, href: "/stadium-royale", art: "/home/thumbs/stadiumroyale.webp" },
  { name: "Cup Run", href: "/cup-run", art: "/home/thumbs/cuprun.webp" },
  { name: TACKLE_STORM, href: "/last-man-on", art: "/home/thumbs/lastmanon.webp" },
  { name: "Football Chess", href: "/football-chess", art: "/home/thumbs/footballchess.webp" },
  { name: "Gaffers", href: "/gaffers", art: "/home/thumbs/gaffers.webp" },
  { name: "Mo and Barry", href: "/mb", art: "/home/thumbs/mossbramble.webp" },
];

export type HomeLook = "a" | "b" | "c" | "d";
export const HOME_LOOKS: { id: HomeLook; name: string }[] = [
  { id: "a", name: "Stadium night" },
  { id: "b", name: "Friv Classic" },
  { id: "c", name: "Clean arcade" },
  { id: "d", name: "Cream phone" },
];
export function pickLook(v: string | string[] | undefined): HomeLook {
  const s = (Array.isArray(v) ? v[0] : v ?? "").toLowerCase();
  return s === "b" || s === "c" || s === "d" ? s : "a";
}
