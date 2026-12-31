/**
 * THE NEW SETTINGS, WHERE EVERYTHING IS. Every row Settings has ever shown has one line here: where it lives now, who sees
 * it, and who asked for it. The pages are drawn from these lists, so a row that is not here is not in Settings, and
 * tests/star/settingsHome.mts fails if one of the old rows has no home.
 */
import type { DeviceId } from "./device";

/** A page you can open. `first` is the first page. */
export type PageId = "first" | "account" | "match" | "graphics" | "you" | "help" | "team" | "packs" | "openings" | "code" | "delete" | "credits";
export const PAGE_TITLE: Record<PageId, string> = {
  first: "Settings", account: "Account and saves", match: "Match", graphics: "Graphics", you: "Your player", help: "Help", team: "Team tools",
  packs: "Texture pack", openings: "Opening", code: "Move a career", delete: "Delete my account", credits: "Thank you",
};

/** Rows that are not a plain switch, choice or slider: each is drawn by its own piece (components/star/settings/rows). */
export type OwnRow =
  | "who" | "signIn" | "careers" | "code" | "testerSave" | "signOut" | "deleteAccount"
  | "fullScreen" | "homeScreen" | "cameraReset" | "testBack" | "packs" | "openings"
  | "yourLook" | "penaltyRunup" | "freeKickRunup"
  | "howToPlay" | "problem" | "discord" | "credits"
  | "mainMenu" | "exit" | "teamTools";
export type RowId = DeviceId | OwnRow;

/** What is on each page, in order. */
export const ON_PAGE = {
  /** One tap, on the first page itself. (An iPhone's browser has no full screen: homeScreen on Graphics says the way.) */
  quick: ["sound", "music", "vibration", "fullScreen"],
  account: ["who", "signIn", "careers", "code", "testerSave", "signOut", "deleteAccount"],
  match: ["match3d", "camDistance", "camHeight", "cameraReset", "names", "afterPass", "skipLineup", "simple", "testBack"],
  graphics: ["quality3d", "packs", "skin", "openings", "homeScreen"],
  you: ["yourLook", "penaltyRunup", "freeKickRunup"],
  help: ["howToPlay", "problem", "discord", "credits"],
  foot: ["mainMenu", "exit", "teamTools"],
} as const satisfies Record<string, readonly RowId[]>;

/** The ⚙ over a match: only what matters mid-game, all on one page. */
export const IN_MATCH = ["match3d", "camDistance", "camHeight", "cameraReset", "names", "afterPass", "quality3d", "packs"] as const satisfies readonly RowId[];

export interface OldRow {
  /** The row's words in the Settings of 29 Dec 2026. */
  was: string;
  /** Who saw it. */
  who: "player" | "team";
  /** Where it is now. `team`: on Team tools. */
  now: RowId | "team";
  asked: string;
}
/** Settings as it was on 29 Dec 2026, row by row (Settings, Updates and Dev tabs). */
export const OLD_ROWS: OldRow[] = [
  { was: "Full screen", who: "player", now: "fullScreen", asked: "Harry" },
  { was: "Sound effects", who: "player", now: "sound", asked: "Harry" },
  { was: "Game music", who: "player", now: "music", asked: "Mikey, 21 Oct" },
  { was: "Vibration", who: "player", now: "vibration", asked: "App round, 19 Nov" },
  { was: "3D quality", who: "player", now: "quality3d", asked: "Harry, 5 Oct" },
  { was: "Texture pack", who: "player", now: "packs", asked: "Harry, 13 Oct" },
  { was: "Skip the line-up", who: "player", now: "skipLineup", asked: "Harry and Mikey, v0.23.1" },
  { was: "Simple mode: just the football", who: "player", now: "simple", asked: "Harry, 24 Dec" },
  { was: "Join our Discord", who: "player", now: "discord", asked: "Leo, 19 Nov" },
  { was: "Match view 3D", who: "player", now: "match3d", asked: "Harry" },
  { was: "Player names", who: "player", now: "names", asked: "Harry" },
  { was: "After you pass", who: "player", now: "afterPass", asked: "Harry, 14 Oct" },
  { was: "Camera distance", who: "player", now: "camDistance", asked: "Harry, 28 Dec" },
  { was: "Camera height", who: "player", now: "camHeight", asked: "Harry, 28 Dec" },
  { was: "Reset camera", who: "player", now: "cameraReset", asked: "Harry, 28 Dec" },
  { was: "UI: New | Old", who: "player", now: "team", asked: "Harry, 1 Oct" },
  { was: "UI look: Glass | Pitch", who: "player", now: "skin", asked: "Harry, 1 Nov" },
  { was: "Opening", who: "player", now: "openings", asked: "Harry, card B2" },
  { was: "Your look", who: "player", now: "yourLook", asked: "Harry, 9 Oct" },
  { was: "Penalty run-up", who: "player", now: "penaltyRunup", asked: "Harry" },
  { was: "Free-kick run-up", who: "player", now: "freeKickRunup", asked: "Harry" },
  { was: "Saves", who: "player", now: "careers", asked: "Harry" },
  { was: "Copy code / Paste code", who: "player", now: "code", asked: "Harry, 3 Oct" },
  { was: "Exit career", who: "player", now: "exit", asked: "Harry, 28 Sep" },
  { was: "Data credits", who: "player", now: "credits", asked: "Harry, 20 Oct" },
  { was: "Main menu", who: "player", now: "mainMenu", asked: "Harry" },
  { was: "Tester save", who: "player", now: "testerSave", asked: "Harry" },
  { was: "Updates: Hitboxes & jumping", who: "player", now: "team", asked: "Leo, 14 Oct" },
  { was: "Updates: Shot power", who: "player", now: "team", asked: "Leo, 14 Oct" },
  { was: "Updates: Contact field", who: "player", now: "team", asked: "Leo, 14 Oct" },
  { was: "Updates: Keeper feel", who: "player", now: "team", asked: "Leo, 14 Oct" },
  { was: "Updates: Team-mate shots", who: "player", now: "team", asked: "Leo, 14 Oct" },
  { was: "Updates: Keeper pro", who: "player", now: "team", asked: "Leo, 14 Oct" },
  { was: "Updates: Shots", who: "player", now: "team", asked: "Leo, 14 Oct" },
  { was: "Updates: Ball physics", who: "player", now: "team", asked: "Leo, 14 Oct" },
  { was: "Updates: Match radar", who: "player", now: "team", asked: "Leo, 14 Oct" },
  { was: "Updates: UI (a second time)", who: "player", now: "team", asked: "Leo, 14 Oct" },
  { was: "Speed readout", who: "team", now: "team", asked: "Harry, 13 Oct" },
  { was: "Transition clips", who: "team", now: "team", asked: "Harry, 28 Nov" },
  { was: "Live chances", who: "team", now: "team", asked: "Leo, 30 Oct" },
  { was: "Kick screen", who: "team", now: "team", asked: "Leo, 30 Oct" },
  { was: "Leo's 26 Oct update", who: "team", now: "team", asked: "Leo" },
  { was: "Test career", who: "team", now: "careers", asked: "Harry, 28 Nov" },
  { was: "Admin mode", who: "team", now: "team", asked: "Harry, 18 Oct" },
  { was: "Admin pages", who: "team", now: "team", asked: "Harry, 18 Oct" },
  { was: "Speed test", who: "team", now: "team", asked: "Harry, 28 Nov" },
  { was: "Speed test, guided", who: "team", now: "team", asked: "Harry, 28 Nov" },
  { was: "Old lag test", who: "team", now: "team", asked: "Harry, 20 Oct" },
  { was: "Show developer info", who: "team", now: "team", asked: "v0.15 round" },
  { was: "Headers & volleys (test)", who: "team", now: "team", asked: "Test round" },
  { was: "Skip ahead", who: "team", now: "team", asked: "Harry" },
  { was: "Money", who: "team", now: "team", asked: "Harry" },
  { was: "Career", who: "team", now: "team", asked: "Harry" },
  { was: "Squad", who: "team", now: "team", asked: "Harry" },
  { was: "Refresh photos", who: "team", now: "team", asked: "Harry" },
  { was: "Report a problem", who: "player", now: "problem", asked: "X37, 30 Dec" },
  { was: "Save with Google", who: "player", now: "signIn", asked: "Card C2" },
  { was: "Back up your careers (phone app)", who: "player", now: "signIn", asked: "Card C4" },
  { was: "Goal replays", who: "team", now: "team", asked: "Leo" },
];
