/** The pages of a profile. Each loads on its own, and all of them are fetched quietly once the first page is up. */
import { AtSign, Bookmark, Building2, CalendarDays, ChartColumn, Film, Layers, ListChecks, PackageCheck, SquarePlay, type LucideIcon } from "lucide-react";
import type { ComponentType } from "react";
import { cameFrom } from "../lib/back";
import { soon } from "../lib/soon";

const page = (get: () => Promise<{ default: ComponentType }>) => soon(get), video = () => import("../screens/video/Video");
export const PAGES = {
  plan: page(() => import("../screens/plan/Plan")), video: page(video), doc: page(() => import("../screens/script/PageScreen")), board: page(() => import("../screens/boards/BoardScreen")),
  edits: page(() => import("../screens/edits/Edits")), ready: page(() => import("../screens/ready/Ready")),
  series: page(() => import("../screens/series/Series")),
  office: page(() => import("../screens/office/Office")),
  swipe: page(() => import("../screens/swipe/Swipe")), calendar: page(() => import("../screens/calendar/Calendar")), library: page(() => import("../screens/library/Library")),
  results: page(() => import("../screens/results/Results")), accounts: page(() => import("../screens/accounts/Accounts")), settings: page(() => import("../screens/settings/Settings")),
};
export const Save = page(() => import("../screens/save/Save"));
export const AppPage = page(() => import("../screens/app/GetApp"));

export interface Tab { path: string; label: string; short?: string; icon: LucideIcon; /** Other places that belong to it. */ also?: RegExp; low?: boolean; /** Behind More on a phone. */ more?: boolean }
export const TABS: Tab[] = [
  { path: "/plan", label: "Plan", icon: ListChecks, also: /^\/(page|board)\// },
  { path: "/series", label: "Series", icon: Layers, more: true },
  { path: "/edits", label: "Edits", icon: SquarePlay },
  { path: "/ready", label: "Ready to upload", short: "Ready", icon: PackageCheck },
  { path: "/calendar", label: "Calendar", icon: CalendarDays },
  { path: "/results", label: "Results", icon: ChartColumn },
  { path: "/swipe", label: "Swipe file", icon: Bookmark, more: true },
  { path: "/office", label: "Office", icon: Building2, more: true },
  { path: "/library", label: "Library", icon: Film, more: true },
  { path: "/accounts", label: "Accounts", icon: AtSign, low: true, more: true },
];
/** A video belongs to the list it was opened from. */
export const isOn = (t: Tab, at: string) => { const here = at.startsWith("/video/") ? cameFrom().path : at; return here === t.path || here.startsWith(`${t.path}/`) || !!t.also?.test(here); };
/** /?to=ready is Ready to upload in the profile used last: the app's icon has a few of these (web/public/manifest.webmanifest), and it can't know the profile. */
export const tabIn = (search: string) => { const to = new URLSearchParams(search).get("to"); return TABS.some((t) => t.path === `/${to}`) ? to! : "plan"; };
/** Fetches the page this address opens, so the first thing drawn is the page itself and not its waiting lines. */
export async function first(path: string, search: string): Promise<void> {
  const alone = path === "/save" ? Save : path === "/app" ? AppPage : null; if (alone) { await alone.get(); return; }
  const name = path === "/" ? tabIn(search) : path.split("/")[2] ?? "";
  if (name === "video") { const [, m] = await Promise.all([PAGES.video.get(), video()]); await m.begin(new URLSearchParams(search).get("tab") ?? "script"); }
  else await (name === "page" ? PAGES.doc : Object.hasOwn(PAGES, name) ? PAGES[name as keyof typeof PAGES] : null)?.get();
}
/** Fetches the other pages, and the parts of a video, while nothing else is going on. */
export function ready() { const go = async () => { for (const p of Object.values(PAGES)) await p.get().catch(() => null); await video().then((m) => m.begin()).catch(() => null); }; if ("requestIdleCallback" in window) requestIdleCallback(() => void go(), { timeout: 3000 }); else setTimeout(() => void go(), 1200); }
