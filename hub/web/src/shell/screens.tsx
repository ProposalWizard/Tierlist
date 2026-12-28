/** The pages of a profile. Each loads on its own, and all of them are fetched quietly once the first page is up. */
import { AtSign, Bookmark, CalendarDays, ChartColumn, Film, ListChecks, type LucideIcon } from "lucide-react";
import type { ComponentType } from "react";
import { soon } from "../lib/soon";

const page = (get: () => Promise<{ default: ComponentType }>) => soon(get), video = () => import("../screens/video/Video");
export const PAGES = {
  plan: page(() => import("../screens/plan/Plan")), video: page(video), doc: page(() => import("../screens/script/PageScreen")), board: page(() => import("../screens/boards/BoardScreen")),
  swipe: page(() => import("../screens/swipe/Swipe")), calendar: page(() => import("../screens/calendar/Calendar")), library: page(() => import("../screens/library/Library")),
  results: page(() => import("../screens/results/Results")), accounts: page(() => import("../screens/accounts/Accounts")), settings: page(() => import("../screens/settings/Settings")),
};
export const Save = page(() => import("../screens/save/Save"));

export interface Tab { path: string; label: string; short?: string; icon: LucideIcon; /** Other places that belong to it. */ also?: RegExp; low?: boolean }
export const TABS: Tab[] = [
  { path: "/plan", label: "Plan", icon: ListChecks, also: /^\/(video|page|board)\// },
  { path: "/swipe", label: "Swipe file", short: "Swipe", icon: Bookmark },
  { path: "/calendar", label: "Calendar", icon: CalendarDays },
  { path: "/library", label: "Library", icon: Film },
  { path: "/results", label: "Results", icon: ChartColumn },
  { path: "/accounts", label: "Accounts", icon: AtSign, low: true },
];
export const isOn = (t: Tab, at: string) => at === t.path || at.startsWith(`${t.path}/`) || !!t.also?.test(at);
/** Fetches the page this address opens, so the first thing drawn is the page itself and not its waiting lines. */
export async function first(path: string, search: string): Promise<void> {
  const name = path === "/" ? "plan" : path.split("/")[path === "/save" ? 1 : 2] ?? "";
  if (name === "video") { const [, m] = await Promise.all([PAGES.video.get(), video()]); await m.begin(new URLSearchParams(search).get("tab") ?? "script"); }
  else await (name === "save" ? Save : name === "page" ? PAGES.doc : Object.hasOwn(PAGES, name) ? PAGES[name as keyof typeof PAGES] : null)?.get();
}
/** Fetches the other pages, and the parts of a video, while nothing else is going on. */
export function ready() { const go = async () => { for (const p of Object.values(PAGES)) await p.get().catch(() => null); await video().then((m) => m.begin()).catch(() => null); }; if ("requestIdleCallback" in window) requestIdleCallback(() => void go(), { timeout: 3000 }); else setTimeout(() => void go(), 1200); }
