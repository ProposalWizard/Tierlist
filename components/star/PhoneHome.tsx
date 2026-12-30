"use client";
import { afterChance, newKickRun } from "@/lib/star/kickabout";
import { PACKED_APP } from "@/lib/app/packed";

/**
 * THE PHONE AS A HOME SCREEN — apps, not just a feed.
 *
 * PROTOTYPE (home-screen proto, 27 Sep 2026). Harry: "inside phone we shld
 * just make it a usable hud thing that u can access stuff through anyway not
 * just a social media page / imagine u can go in and play an even worse
 * football game on ur phone / like infinite highlights is just in the phone".
 *
 * A grid of apps inside the same drawn phone (PhoneFrame). Social, Kickabout,
 * League, Fixtures and Messages open INSIDE the phone; so do Shop, Store, Casino, Owner,
 * Garden, Sponsors and Settings (`apps`, Harry 27 Nov 2026; PhoneApps.tsx),
 * each with "Open full screen" where the real screen is too big. The bar at the
 * bottom of the phone takes you back to the grid.
 *
 * Reskinned in the home screen's look (28 Sep 2026, Harry: "all the pages
 * should just be reskinned to fit the new home screen vibe"): a wallpaper
 * lit in your club's colours, glossy app icons that press in, the four apps
 * you use most in a dock, notification badges that pop, and an app that
 * zooms out of its icon when it opens (and back into it when it closes).
 *
 * Kickabout is the real match (one engine): EnginePlay, playing random
 * highlights one after another the way Infinite Highlights does, drawn
 * small enough to fit the phone's screen.
 */
import { nextFixtureFor, byFixtureDate } from "@/lib/star/competitions";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CareerState } from "@/lib/star/types";
import { divisionOf, fixtureDateLabel } from "@/lib/star/calendar";
import { CLUB_SHORT_NAMES } from "@/lib/star/clubs";
import { kitsOf } from "@/lib/star/kits";
import { SCENARIO_KINDS, type Scenario } from "@/lib/star/canvasEngine";
import { withoutSwitchedOff } from "@/lib/star/switchedOffKinds";
import { nextHighlight, newSimMemory, buildSimScenario, pictureKey } from "@/lib/star/gallerySim";
import { mulberry32 } from "@/lib/star/season";
import { formatMoney, formatWallet, MONEY_SIGN } from "@/lib/star/money";
import { SOCIAL_SEEN, MSGS_SEEN, readLS, writeLS, buildMessages, msgKey, socialUnread, type Msg } from "@/lib/star/phoneUnread";
import { brandsOf } from "@/lib/star/sponsorDeals";
import PhoneFrame from "./PhoneFrame";
import { AppStore } from "./UnlockChain";
import MediaFeed from "./MediaFeed";
import LeagueScreen from "./LeagueScreen";
import { ScoutPane } from "./MatchWeekPanes";
import EnginePlay from "./EnginePlay";
import PhoneAppView, { NATIVE_APPS, type NativeApp, type PhoneAppActions } from "./PhoneApps";
import ClubBadge from "./ClubBadge";
import type { ChanceResolved } from "./CanvasMatch";
import type { HubPhase } from "./HomeHub";
import { HOME3D_IN_CAREER } from "@/lib/star/home3d/flag";
import { clockOf, hhmm, longDate, dateOf, todayList } from "@/lib/star/life/clock";
import { visitsToday } from "@/lib/star/life/dayPlan";
import { ClubCard, CountUp, RiseIn, Glow, Badge, EmptySlots, glowOf, rgba, useClubTheme } from "./ui";

type AppId = "social" | "kickabout" | "squad" | "fixtures" | "messages" | "appstore" | "scout" | "relationships";
type Leave = HubPhase | "settings" | "relations";
interface App { id: AppId | Leave; label: string; icon: string; bg: [string, string]; /** The open app's heading when longer than the icon's label. */ title?: string }

const APPS: App[] = [
  { id: "social", label: "Social", icon: "💬", bg: ["#34d399", "#047857"] },
  { id: "kickabout", label: "Kickabout", icon: "⚽", bg: ["#a3e635", "#15803d"] },
  // League is in the bar; Relationships, Squad and Fixtures & results live
  // here (master plan step 4, Mikey 22 Oct 2026).
  { id: "relations", label: "Relationships", icon: "❤️", bg: ["#fb7185", "#be123c"] },
  { id: "squad", label: "Squad", icon: "👥", bg: ["#fcd34d", "#d97706"] },
  { id: "fixtures", label: "Fixtures", title: "Fixtures & results", icon: "🏟️" /* 📅 draws a fixed "JUL 17" on phones */, bg: ["#38bdf8", "#0369a1"] },
  { id: "messages", label: "Messages", icon: "💌", bg: ["#f472b6", "#e11d48"] },
  { id: "shop-kib", label: "Shop", icon: "🛍️", bg: ["#fb923c", "#ea580c"] },
  { id: "store", label: "Store", icon: "🛒", bg: ["#fcd34d", "#7c3aed"] },
  // Not in the packed phone app: no casino there at all (Mikey, 5 Nov 2026).
  ...(PACKED_APP ? [] : [{ id: "casino-menu", label: "Casino", icon: "🎰", bg: ["#facc15", "#dc2626"] } as App]),
  { id: "sponsors", label: "Sponsors", icon: "🤝", bg: ["#2dd4bf", "#0f766e"] },
  { id: "ownership", label: "Owner", icon: "🏛️", bg: ["#818cf8", "#4338ca"] },
  { id: "garden", label: "Garden", icon: "🌳", bg: ["#22c55e", "#166534"] },
  ...(HOME3D_IN_CAREER ? [{ id: "home-3d", label: "Your house", icon: "🏠", bg: ["#f59e0b", "#92400e"] } as App] : []),
  { id: "settings", label: "Settings", icon: "⚙️", bg: ["#9ca3af", "#4b5563"] },
];
/** The dock: the four apps that open inside the phone and get used most. */
const DOCK = new Set<string>(["social", "messages", "fixtures", "kickabout"]);
const INSIDE = new Set<string>(["social", "kickabout", "squad", "fixtures", "messages", "appstore", "scout"]);
/** The gaffer's scout report, opened from his message (not an icon on the grid). */
const SCOUT_APP: App = { id: "scout", label: "Scout report", icon: "🔍", bg: ["#34d399", "#047857"] };
/** Unlock chain (lib/star/unlocks.ts): the App Store, shown only on a new
 *  career's phone, where the apps it does not start with are added. */
const APP_STORE_ICON: App = { id: "appstore", label: "App Store", icon: "🅰️", bg: ["#60a5fa", "#1d4ed8"] };
const short = (club: string) => CLUB_SHORT_NAMES[club] ?? club.replace(/\s+(FC|AFC)$/i, "");
const appOf = (id: AppId | NativeApp | "relations") => (id === "appstore" ? APP_STORE_ICON : id === "scout" ? SCOUT_APP : APPS.find((a) => a.id === (id === "relationships" ? "relations" : id))!);

export default function PhoneHome({ career, onToggleLike, onVote, onLeave, onClose, installed, onInstall, isNew, onOpened, hallChase, relations, relationsIntro, fill = false, onPhoneHome, onApp, apps, startApp }: {
  career: CareerState;
  /** Open on this app (Back from a screen it opened). Absent: the home screen. */
  startApp?: string | null;
  /** Every app works INSIDE the phone (Harry 27 Nov 2026: "each app has to work natively inside the
   *  phone"; the flat phone too since K6): Sponsors, Shop, Store, Casino, Owner, Garden, Your house and
   *  Settings open in it (PhoneApps.tsx), with the page's own handlers; a screen too big for the phone has
   *  an "Open full screen" button. Absent (the test pages): they leave the phone. */
  apps?: PhoneAppActions;
  /** The 3D phone test page: the phone fills its box exactly (it sits on the
   *  3D phone's glass, where a measured size would be the bent one). Absent: measured, as before. */
  fill?: boolean;
  /** The nav bar's Home on the phone's own home screen (the 3D phone test
   *  page: back to the game's Home). Absent: dimmed there, as before. */
  onPhoneHome?: () => void;
  /** The app open inside the phone (null: the home screen). The game's 3D phone
   *  (HousePhone.tsx) brings the glass flat to your face for Kickabout. Absent: nothing. */
  onApp?: (id: string | null) => void;
  /** Relationships drawn INSIDE the phone, like Squad (Mikey's playtest, 24 Oct
   *  2026). Absent: the app leaves the phone for the Relations page, as before. */
  relations?: React.ReactNode;
  /** Its one-line tour the first time it is opened. */
  relationsIntro?: React.ReactNode;
  /** Your Hall of Fame chase line, for the team-mate's record message (phoneUnread.ts). */
  hallChase?: string | null;
  onToggleLike?: (postId: string) => void;
  onVote?: (postId: string, index: number) => void;
  /** `from`: the app inside the phone whose "Open full screen" was pressed, so Back returns to it. */
  onLeave: (ph: Leave, from?: string) => void;
  /** Put the phone down: back to Home. Harry got stuck on the phone's home
   *  screen with no way out (1 Oct 2026, 04:36). */
  onClose?: () => void;
  /** Unlock chain: which apps are on the phone yet. Absent = all of them. */
  installed?: (id: string) => boolean;
  onInstall?: (id: string) => void;
  /** An app just added to the phone, not opened yet: it wears "NEW"
   *  (lib/star/unlocks.ts appIsNew; navigation round 1). */
  isNew?: (id: string) => boolean;
  /** An app was opened: its "NEW" goes. */
  onOpened?: (id: string) => void;
}) {
  const theme = useClubTheme(career);
  const [app, setApp] = useState<AppId | NativeApp | null>(() =>
    startApp === "relationships" && relations ? "relationships" : apps && startApp && NATIVE_APPS.has(startApp) ? startApp as NativeApp : null);
  const screenRef = useRef<HTMLDivElement>(null);
  // the status bar shows the game time (the career clock, lib/star/life/clock.ts; Harry, 27 Nov 2026).
  // Menus stop the clock: the phone shows the time it was when you picked it up.
  const dateLabel = hhmm(clockOf(career).m);

  // The phone's size: a real phone's shape, but a little wider than the feed's
  // old 390:844 so the apps have room on a small screen.
  const boxRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    const on = () => {
      const r = boxRef.current?.getBoundingClientRect();
      if (!r) return;
      const h = r.height - 8;
      const w = Math.min(r.width - 16, Math.round(h * 0.6));
      setSize({ w, h });
    };
    on();
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);

  // Badges. Read once the page is in the browser (localStorage), then kept
  // in state so opening an app clears its badge straight away.
  const msgs = useMemo(() => buildMessages(career, hallChase), [career, hallChase]);
  const [seenMsgs, setSeenMsgs] = useState<Set<string> | null>(null);
  const [socialSeen, setSocialSeen] = useState<number | null>(null);
  useEffect(() => {
    try { setSeenMsgs(new Set(JSON.parse(readLS(MSGS_SEEN) ?? "[]") as string[])); } catch { setSeenMsgs(new Set()); }
    const s = Number(readLS(SOCIAL_SEEN));
    setSocialSeen(Number.isFinite(s) && s > 0 ? s : -1);
  }, []);
  const lastPostAt = useMemo(() => Math.max(0, ...(career.media?.posts ?? []).map((p) => p.at)), [career.media]);
  const badges: Partial<Record<AppId | Leave, number>> = {
    // Sponsor offers waiting for an answer (lib/star/sponsorDeals.ts).
    sponsors: brandsOf(career).offers.length,
    messages: seenMsgs ? msgs.filter((m) => !seenMsgs.has(msgKey(m))).length : 0,
    // Never opened here before: only what the last match stirred up counts,
    // not a whole season of history.
    social: socialUnread(career, socialSeen),
  };
  const markSeen = (id: AppId) => {
    if (id === "messages") {
      const all = new Set(Array.from(seenMsgs ?? []).concat(msgs.map(msgKey)));
      setSeenMsgs(all);
      writeLS(MSGS_SEEN, JSON.stringify(Array.from(all).slice(-40)));
    }
    if (id === "social") {
      setSocialSeen(lastPostAt || 1);
      writeLS(SOCIAL_SEEN, String(lastPostAt || 1));
    }
  };

  const open = (id: AppId | Leave, from?: HTMLElement | null) => {
    if (isNew?.(id)) onOpened?.(id);
    if (id === "relations" && relations) { setApp("relationships"); return; }
    if (apps && NATIVE_APPS.has(id)) { setApp(id as NativeApp); return; }
    if (!INSIDE.has(id)) return onLeave(id as Leave);
    markSeen(id as AppId);
    // An app opens on the tap's own frame: no zoom out of the icon (Harry,
    // 14 Oct 2026: "If I click on something, it should just go straight in").
    setApp(id as AppId);
  };
  const goHome = () => setApp(null);
  const onAppRef = useRef(onApp);
  onAppRef.current = onApp;
  useEffect(() => { onAppRef.current?.(app); }, [app]);

  return (
    <div ref={boxRef} className="flex h-full w-full items-center justify-center overflow-hidden">
      {(size || fill) && (
        <div style={fill ? { width: "100%", height: "100%" } : { width: size!.w, height: size!.h }}>
          <PhoneFrame statusLabel={dateLabel} wallpaper={wallpaper(theme.glow, theme.trim)} rim={theme.glow} ownHomeBar
            onBack={app !== null ? goHome : onClose} backLabel={app !== null ? "Back to home screen" : "Close phone"}
            onHome={app !== null ? goHome : onPhoneHome}>
            <div ref={screenRef} className="relative flex min-h-0 flex-1 flex-col">
              {app === null && <Grid career={career} glow={theme.glow} badges={badges} onOpen={open} onClose={onClose} installed={installed} isNew={isNew} />}
              {app !== null && (
                <div
                  key={app}
                  className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-t-[22px]"
                  style={{ background: `radial-gradient(110% 38% at 50% 0%, ${rgba(theme.glow, 0.24)} 0%, transparent 70%), linear-gradient(180deg, #0b1220, #05080f)` }}
                >
                  {app === "social" && <MediaFeed career={career} mode="browse" onToggleLike={onToggleLike} onVote={onVote} inPhone />}
                  {app === "kickabout" && <Kickabout ready best={career.kickaboutBest} onBest={apps && ((kickaboutBest) => apps.onCareer({ ...career, kickaboutBest }))} />}
                  {app === "squad" && (
                    <AppShell app={appOf("squad")}>
                      <div className="kib-noscroll min-h-0 flex-1 overflow-y-auto px-2 pb-2 text-[12px]"><LeagueScreen career={career} compact view="squad" hideTabs /></div>
                    </AppShell>
                  )}
                  {app === "scout" && (
                    <AppShell app={appOf("scout")}>
                      <div className="kib-noscroll min-h-0 flex-1 overflow-y-auto px-2 pb-2 text-[12px]"><ScoutPane career={career} fixture={nextFixtureFor(career)} /></div>
                    </AppShell>
                  )}
                  {app === "relationships" && relations && (
                    <AppShell app={appOf("relations")}>
                      <div data-tour="phone-relations" className="kib-noscroll min-h-0 flex-1 overflow-y-auto px-2 pb-2">{relations}</div>
                      {relationsIntro}
                    </AppShell>
                  )}
                  {app === "fixtures" && <Fixtures career={career} glow={theme.glow} />}
                  {app === "messages" && <Messages msgs={msgs} onOpen={(to) => (to === "scout" ? setApp("scout") : apps ? setApp("sponsors") : onLeave("sponsors"))} />}
                  {apps && NATIVE_APPS.has(app) && (
                    <AppShell app={appOf(app as NativeApp)}>
                      <PhoneAppView id={app as NativeApp} career={career} act={apps} glow={theme.glow} onFull={(to) => onLeave(to, app)}
                        // only the 3D phone is held in your house: put down, you are standing in it
                        onPutDown={fill ? onClose : undefined} />
                    </AppShell>
                  )}
                  {app === "appstore" && <AppStore career={career} onInstall={(id) => onInstall?.(id)} />}
                </div>
              )}
            </div>
          </PhoneFrame>
        </div>
      )}
    </div>
  );
}

/** The home screen's wallpaper: your club's colours glowing out of the dark. */
function wallpaper(glow: string, trim: string): React.CSSProperties {
  const second = glowOf(trim, glow);
  return {
    background: `radial-gradient(120% 55% at 15% 0%, ${rgba(glow, 0.62)} 0%, transparent 62%), radial-gradient(100% 50% at 100% 100%, ${rgba(second, 0.38)} 0%, transparent 60%), linear-gradient(165deg, #0c1629 0%, #05080f 70%)`,
  };
}

function AppIcon({ app, size = 50, badge = 0, index = 0, onOpen, label = true, off = false, fresh = false }: {
  app: App; size?: number; badge?: number; index?: number; label?: boolean;
  /** Just arrived on the phone and never opened: a "NEW" tag. */
  fresh?: boolean;
  /** An app you do not have yet: a blacked-out shape, like New Star Soccer's
   *  empty slots (Harry, P90). Tapping it opens the App Store. */
  off?: boolean;
  onOpen: (id: AppId | Leave, from?: HTMLElement | null) => void;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  if (off) return (
    <button onClick={() => onOpen("appstore", ref.current)} aria-label="Not installed yet — open the App Store" data-app-off className="kib-press flex min-w-0 flex-col items-center gap-1">
      <span ref={ref} className="relative grid aspect-square place-items-center rounded-[28%]" style={{ width: size, background: "linear-gradient(160deg, #0b0f17, #020304)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,.07), 0 7px 14px -6px rgba(0,0,0,.8)" }}>
        <span className="text-white" style={{ fontSize: size * 0.48, filter: "brightness(0) opacity(.55)" }}>{app.icon}</span>
      </span>
      {label && <span className="w-full text-center text-[9.5px] font-bold text-white/25">???</span>}
    </button>
  );
  return (
    <button onClick={() => onOpen(app.id, ref.current)} data-tour={`app-${app.id}`} className="kib-press flex min-w-0 flex-col items-center gap-1">
      <span
        ref={ref}
        className="relative grid aspect-square place-items-center rounded-[28%]"
        style={{
          width: size,
          fontSize: size * 0.48,
          background: `linear-gradient(160deg, ${app.bg[0]}, ${app.bg[1]})`,
          boxShadow: "inset 0 1px 0 rgba(255,255,255,.5), inset 0 -3px 6px rgba(0,0,0,.25), 0 7px 14px -6px rgba(0,0,0,.8)",
        }}
      >
        <span aria-hidden className="pointer-events-none absolute inset-x-[6%] top-[4%] h-[46%] rounded-t-[40%] bg-gradient-to-b from-white/35 to-transparent" />
        <span className="relative" style={{ filter: "drop-shadow(0 2px 2px rgba(0,0,0,.35))" }}>{app.icon}</span>
        <Badge count={badge} />
        {fresh && badge === 0 && (
          <span data-app-new className="absolute -right-1.5 -top-1.5 rounded-full bg-amber-400 px-1.5 py-[2px] text-[8.5px] font-black uppercase leading-none tracking-wide text-gray-950 ring-2 ring-black/40">New</span>
        )}
      </span>
      {label && <span className="w-full truncate text-center text-[9.5px] font-bold leading-tight text-white" style={{ textShadow: "0 1px 3px rgba(0,0,0,.9)" }}>{app.label}</span>}
    </button>
  );
}

function Grid({ career, glow, badges, onOpen, onClose, installed, isNew }: {
  career: CareerState; glow: string; badges: Partial<Record<AppId, number>>;
  onOpen: (id: AppId | Leave, from?: HTMLElement | null) => void;
  onClose?: () => void;
  installed?: (id: string) => boolean;
  isNew?: (id: string) => boolean;
}) {
  const next = nextFixtureFor(career);
  // A new career's phone shows every app, the ones it does not have yet
  // blacked out (NSS-style), plus the App Store that gets them.
  const grid = installed
    ? [...APPS.filter((a) => !DOCK.has(a.id)), APP_STORE_ICON]
    : APPS.filter((a) => !DOCK.has(a.id));
  const dock = APPS.filter((a) => DOCK.has(a.id));
  return (
    <div className="flex min-h-0 flex-1 flex-col px-3 pt-2">
      <TodayWidget career={career} />
      {/* A widget, the way a phone's home screen has one. */}
      {next ? <NextMatchWidget career={career} next={next} /> : (
        <ClubCard glow={glow} className="rounded-[20px] px-3 py-2">
          <div className="text-[9px] font-black uppercase tracking-[0.18em] text-amber-200">Season complete</div>
          <div className="text-[11px] font-bold text-white/75">{MONEY_SIGN}{formatWallet(career.money)} in the bank</div>
        </ClubCard>
      )}
      <div className="mt-2 grid grid-cols-4 gap-x-2 gap-y-2">
        {grid.map((a, i) => (
          <AppIcon key={a.id} app={a} index={i} badge={badges[a.id as AppId] ?? 0} onOpen={onOpen} off={!!installed && a.id !== "appstore" && !installed(a.id)} fresh={!!isNew?.(a.id)} />
        ))}
      </div>
      <div className="min-h-0 flex-1" />
      {/* The dock. */}
      <div
        className="mb-1 grid grid-cols-4 gap-2 rounded-[22px] px-2.5 pb-2 pt-2"
        style={{ background: "rgba(255,255,255,.11)", backdropFilter: "blur(10px)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.18), 0 8px 20px -10px rgba(0,0,0,.8)" }}
      >
        {dock.map((a, i) => (
          <AppIcon key={a.id} app={a} index={grid.length + i} badge={badges[a.id as AppId] ?? 0} onOpen={onOpen} off={!!installed && !installed(a.id)} fresh={!!isNew?.(a.id)} />
        ))}
      </div>
      {/* Back (PhoneFrame's nav bar) puts the phone down from here. */}
    </div>
  );
}

/**
 * The time and the Today and next list (the career clock, lib/star/life/clock.ts; mockup
 * people-plan/1-clock-and-phone.png): the big time, the date, now, who is coming, when to leave.
 */
function TodayWidget({ career }: { career: CareerState }) {
  const s = clockOf(career);
  // who is coming round today (lib/star/life/dayPlan.ts), then the match
  const all = todayList(career, undefined, visitsToday(career, s.d));
  const rows = all.filter((r) => !r.now).slice(0, 2);
  const now = all[0];
  return (
    <div className="mb-2 shrink-0 px-1 leading-tight" data-phone-today>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[34px] font-black leading-none tracking-tight text-white" style={{ fontVariantNumeric: "tabular-nums" }}>{hhmm(s.m)}</span>
        <span className="truncate text-[11px] font-bold text-white/70">{longDate(dateOf(career, s.d))}</span>
      </div>
      <div className="mt-1.5 rounded-[14px] px-2.5 py-1.5" style={{ background: "rgba(255,255,255,.08)" }}>
        <div className="text-[8.5px] font-black uppercase leading-tight tracking-[0.18em] text-amber-300">Today and next</div>
        {[now, ...rows].map((r, i) => (
          <div key={i} className="grid gap-2 py-[3px]" style={{ gridTemplateColumns: "50px 1fr", borderTop: i ? "1px solid rgba(255,255,255,.07)" : "none" }}>
            <span className={`leading-tight text-[10.5px] font-black ${r.now ? "text-emerald-300" : "text-white/70"}`}>{r.when}</span>
            <span className="min-w-0">
              <span className="block truncate text-[11px] font-black leading-tight text-white">{r.what}</span>
              {r.sub && <span className="block truncate text-[9.5px] font-semibold leading-tight text-white/60">{r.sub}</span>}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function NextMatchWidget({ career, next }: { career: CareerState; next: CareerState["fixtures"][number] }) {
  const me = career.player.club;
  const home = next.home ? me : next.opponent;
  const away = next.home ? next.opponent : me;
  const hk = kitsOf(home, career.clubKits?.[home]).home;
  const ak = kitsOf(away, career.clubKits?.[away]).home;
  return (
    <ClubCard duel={[glowOf(hk.shirt, hk.trim), glowOf(ak.shirt, ak.trim)]} className="kit-rise relative shrink-0 overflow-hidden rounded-[20px] px-3 pb-1.5 pt-1.5 leading-tight">
      <div className="flex items-center justify-between">
        <span className="text-[8.5px] font-black uppercase tracking-[0.2em] text-emerald-300">Next match</span>
        <span className="truncate pl-2 text-[9.5px] font-black text-white/70">
          {fixtureDateLabel(career.player.startYear, career.season, next.week, next.kind, divisionOf(career))}
        </span>
      </div>
      <div className="mt-1 flex items-center gap-2">
        <Crest club={home} kit={hk} />
        <div className="min-w-0 flex-1 truncate text-center text-[13px] font-black text-white">
          {short(home)} <span className="text-white/45">v</span> {short(away)}
        </div>
        <Crest club={away} kit={ak} />
      </div>
      <div className="text-center text-[10px] font-bold leading-tight text-white/65">
        {MONEY_SIGN}<CountUp value={career.money} format={(n) => formatMoney(Math.round(n))} className="font-black text-yellow-200" /> in the bank
      </div>
    </ClubCard>
  );
}

function Crest({ club, kit }: { club: string; kit: { shirt: string; trim: string } }) {
  return (
    <div className="relative grid h-8 w-8 shrink-0 place-items-center">
      <Glow color={glowOf(kit.shirt, kit.trim)} alpha={0.5} className="inset-0 blur-md" />
      <div className="relative" style={{ filter: "drop-shadow(0 2px 3px rgba(0,0,0,.6))" }}>
        <ClubBadge club={club} kit={kit} size={28} />
      </div>
    </div>
  );
}

function AppShell({ app, children, right }: { app: App; children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 items-center gap-2 border-b border-white/10 px-3 pb-2 pt-1.5">
        <span
          className="relative grid h-7 w-7 shrink-0 place-items-center rounded-[9px] text-[15px]"
          style={{ background: `linear-gradient(160deg, ${app.bg[0]}, ${app.bg[1]})`, boxShadow: "inset 0 1px 0 rgba(255,255,255,.45), 0 4px 8px -3px rgba(0,0,0,.7)" }}
        >
          {app.icon}
        </span>
        <span className="flex-1 text-[14px] font-black tracking-tight text-white">{app.title ?? app.label}</span>
        {right}
      </div>
      {children}
    </div>
  );
}

/**
 * KICKABOUT — Infinite Highlights on your phone. The real match through
 * EnginePlay, one random chance after another, with a running score,
 * the goals you have scored in a row and your best ever (kept in the career).
 */
function Kickabout({ ready, best, onBest }: { ready: boolean; best?: number; onBest?: (n: number) => void }) {
  const stream = useRef<{ rng: () => number; mem: ReturnType<typeof newSimMemory>; last?: string } | null>(null);
  if (!stream.current) stream.current = { rng: mulberry32((Date.now() & 0xffff) + 7), mem: newSimMemory() };
  const kinds = withoutSwitchedOff(SCENARIO_KINDS);
  const openOn = useCallback((): Scenario => {
    const st = stream.current!;
    const spec = nextHighlight(kinds, st.rng, st.mem, st.last);
    const sc = buildSimScenario(spec ?? { kind: "one_on_one", seed: 1 } as never);
    st.last = pictureKey(sc);
    return sc;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [score, setScore] = useState(() => newKickRun(best));
  const onResolved = useCallback((r: ChanceResolved) => setScore((s) => afterChance(s, r)), []);
  const keep = useRef(onBest);
  keep.current = onBest;
  useEffect(() => { if (score.best > (best ?? 0)) keep.current?.(score.best); }, [score.best, best]);

  // The match is 4:7 (it was 5:8 until its picture grew taller, and the bottom 48 px, with "Pull back from the ball",
  // were cut off). Fit it to the phone's screen by height as well as width.
  const areaRef = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    // Layout size, not the on-screen box: the app may still be zooming in.
    const el = areaRef.current;
    if (ready && el) setW(Math.floor(Math.min(el.clientWidth - 8, (el.clientHeight - 8) * (4 / 7))));
  }, [ready]);
  return (
    <AppShell
      app={appOf("kickabout")}
      right={
        <span className="flex items-end gap-3 text-center tabular-nums" data-kickabout-run={score.run} data-kickabout-best={score.best}>
          {([["Goals", `${score.goals}/${score.chances}`, "text-white"], ["In a row", score.run, "text-emerald-300"], ["Best", score.best, "text-amber-300"]] as const).map(([label, n, tone]) => (
            <span key={label} className="leading-none">
              <span className={`block text-[16px] font-black ${tone}`}>{n}</span>
              <span className="mt-1 block text-[10px] font-bold text-white/80">{label}</span>
            </span>
          ))}
        </span>
      }
    >
      <div ref={areaRef} className="flex min-h-0 flex-1 items-start justify-center overflow-hidden pt-1">
        {w > 0 && (
          <div style={{ width: w }} className="overflow-hidden rounded-xl" >
            <EnginePlay openOn={openOn} bare fitParent onChanceResolved={onResolved} />
          </div>
        )}
      </div>
    </AppShell>
  );
}

/**
 * FIXTURES & RESULTS (Mikey, 22 Oct 2026, 40:25-41:30): every game of the
 * season in date order, league, cups and Europe, from the first to the last.
 * A played game shows its score; the next game is lit and the list opens on it.
 */
function fixtureLabel(f: CareerState["fixtures"][number]): { top: string; sub?: string } {
  if (!f.competition || f.kind === "league") return { top: `MW${f.week}` };
  const c = f.competition;
  const top = /Champions/.test(c) ? "UCL" : /Europa/.test(c) ? "UEL" : /Conference/.test(c) ? "UECL"
    : c === "FA Cup" ? "FA Cup" : c === "League Cup" ? "Lg Cup" : /Trophy/.test(c) ? "Trophy" : c.replace(/ (Cup|Shield)$/, "").slice(0, 8);
  // Short enough for the 50 px column ("Third Qua…" was cut; sweep, 29 Oct 2026).
  const ORD: Record<string, string> = { First: "1", Second: "2", Third: "3", Fourth: "4", Fifth: "5", Sixth: "6" };
  const round = f.round
    ?.replace("League phase", "League").replace("Round of ", "R").replace("Matchday ", "MD")
    .replace(/^(First|Second|Third|Fourth|Fifth|Sixth) Qualifying( Round)?$/, (_m, o: string) => `Q${ORD[o]}`)
    .replace(/^(First|Second|Third|Fourth|Fifth|Sixth) Round$/, (_m, o: string) => `R${ORD[o]}`)
    .replace(/^Quarter-?[Ff]inals?$/, "QF").replace(/^Semi-?[Ff]inals?$/, "SF");
  const sub = [round, f.leg ? `L${f.leg}` : ""].filter(Boolean).join(" ");
  return { top, sub: sub || undefined };
}

function Fixtures({ career, glow }: { career: CareerState; glow: string }) {
  const list = [...career.fixtures].sort(byFixtureDate(career));
  const nextIdx = list.findIndex((f) => !f.played);
  const nextRef = useRef<HTMLDivElement>(null);
  useEffect(() => { nextRef.current?.scrollIntoView({ block: "center" }); }, []);
  return (
    <AppShell app={appOf("fixtures")}>
      <div className="kib-noscroll min-h-0 flex-1 overflow-y-auto py-1" data-phone-fixtures>
        {list.length === 0 && <EmptySlots rows={5} icon="📅" />}
        {list.map((f, i) => {
          const date = fixtureDateLabel(career.player.startYear, career.season, f.week, f.kind, divisionOf(career));
          const us = f.home ? f.homeScore : f.awayScore, them = f.home ? f.awayScore : f.homeScore;
          const res = f.played && us !== undefined && them !== undefined ? (us > them ? "W" : us === them ? "D" : "L") : null;
          // A draw is yellow-orange (Mikey's playtest, 24 Oct 2026: "not dark green").
          const tone = res === "W" ? "from-emerald-400 to-emerald-600" : res === "L" ? "from-red-500 to-red-700" : "from-amber-400 to-orange-500";
          const next = i === nextIdx;
          const body = (
            <div className="flex items-center gap-2 px-2.5 py-1.5">
              <span className="w-[50px] shrink-0 text-[9px] font-black leading-tight text-amber-200">
                <span className="block truncate">{fixtureLabel(f).top}</span>
                {fixtureLabel(f).sub && <span className="block truncate text-[8px] text-amber-200/70">{fixtureLabel(f).sub}</span>}
              </span>
              <ClubBadge club={f.opponent} kit={kitsOf(f.opponent, career.clubKits?.[f.opponent]).home} size={20} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12px] font-black text-white">{short(f.opponent)} <span className="text-white/60">({f.home ? "H" : "A"})</span></span>
                {!f.played && <span className="block truncate text-[9px] font-bold text-white/60">{date}</span>}
              </span>
              {res ? (
                <span className={`flex shrink-0 items-center gap-1 rounded-md bg-gradient-to-b ${tone} px-1.5 py-[1px] text-[11px] font-black tabular-nums text-white shadow`}>
                  {us}-{them} {res}
                </span>
              ) : null}
            </div>
          );
          return next ? (
            <div key={`${f.week}-${f.opponent}-${f.kind}`} ref={nextRef} data-fixture-next>
              {/* The next game glows blue: no "Next" label (Mikey's playtest, 24 Oct 2026). */}
              <div className="relative mx-2 mb-1 rounded-xl bg-sky-500/15" style={{ boxShadow: "inset 0 0 0 1.5px rgba(56,189,248,.9), 0 0 14px rgba(56,189,248,.55)" }}>{body}</div>
            </div>
          ) : (
            <div key={`${f.week}-${f.opponent}-${f.kind}`} className={`mx-2 mb-1 rounded-xl ring-1 ring-white/[0.06] ${f.played ? "bg-white/[0.05]" : "bg-white/[0.025]"}`}>{body}</div>
          );
        })}
      </div>
    </AppShell>
  );
}

function Messages({ msgs, onOpen }: { msgs: Msg[]; onOpen: (to: "scout" | "sponsors") => void }) {
  return (
    <AppShell app={appOf("messages")}>
      <div className="kib-noscroll min-h-0 flex-1 space-y-2 overflow-y-auto px-2.5 pt-2.5">
        {msgs.length === 0 && <EmptySlots rows={4} icon="🔔" />}
        {msgs.length > 0 && <div className="text-center text-[9px] font-black uppercase tracking-[0.2em] text-white/40">Today</div>}
        {msgs.map((m, i) => (
          <RiseIn key={i} index={i} step={70}>
            <div className="flex items-end gap-2">
              <span
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[15px]"
                style={{ background: `linear-gradient(160deg, ${m.tone[0]}, ${m.tone[1]})`, boxShadow: "inset 0 1px 0 rgba(255,255,255,.4), 0 4px 8px -3px rgba(0,0,0,.7)" }}
              >
                {m.icon}
              </span>
              <div className="min-w-0 max-w-[82%]">
                <div className="mb-0.5 pl-1 text-[9.5px] font-black text-white/60">{m.from}</div>
                {m.open ? (
                  <button
                    onClick={() => onOpen(m.open!)}
                    data-msg-open={m.open}
                    data-tour={`msg-${m.open}`}
                    className="kib-press block rounded-2xl rounded-bl-md px-3 py-1.5 text-left text-[11.5px] font-bold leading-snug text-white"
                    style={{ background: "linear-gradient(180deg, rgba(52,211,153,.32), rgba(16,185,129,.16))", boxShadow: "inset 0 1px 0 rgba(255,255,255,.18), inset 0 0 0 1px rgba(52,211,153,.4)" }}
                  >
                    {m.text} <span className="font-black text-emerald-200">→</span>
                  </button>
                ) : (
                  <div
                    className="rounded-2xl rounded-bl-md px-3 py-1.5 text-[11.5px] font-bold leading-snug text-white"
                    style={{ background: "linear-gradient(180deg, rgba(255,255,255,.14), rgba(255,255,255,.07))", boxShadow: "inset 0 1px 0 rgba(255,255,255,.12)" }}
                  >
                    {m.text}
                  </div>
                )}
              </div>
            </div>
          </RiseIn>
        ))}
      </div>
    </AppShell>
  );
}
