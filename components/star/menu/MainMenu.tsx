"use client";

/**
 * THE MAIN MENU (Harry, 28 Nov 2026, 14:05): "Yes that intro is great, then click to get into the main
 * menu with load/play etc. Maybe we need to make a new one that matches. I'd love a dynamic start
 * screen that matches where your career is. Based on club/achievements."
 *
 * It follows the opening (components/star/loading/BootScreen.tsx: the app icon, then "Tap to start") in
 * the same look: golden hour, the title's Anton capitals and gold, confetti and glints kept quiet. It
 * replaces the old title screen (TitleScreen.tsx, kept in git) in the New UI; the Old UI keeps its own.
 *
 * THE BACKGROUND is built from the career (lib/star/menu/mainMenu.ts): five tiers by division and what
 * you have won, your club's colours (the light, the banners, the scarves), your trophies on plinths.
 * Pictures we already had, 2D and CSS only, each dark until it has decoded.
 *
 * THE CHOICES only decide where to go, through the handlers app/star-dev/page.tsx already had (the
 * same ones the old title used): Continue lowers the menu (one tap into the game), Load opens the
 * saves (SaveSlotsPanel: online slots, "on another device", Backups), New career, Settings. Escape,
 * ✕ and a tap outside close every sheet; nothing here can trap anyone.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { CareerState } from "@/lib/star/types";
import type { OnlineSlotsAnswer, SaveSlotSummary } from "@/lib/star/storage";
import { starLevel } from "@/lib/star/starPoints";
import { lazyScreen } from "@/lib/star/lazyScreen";
import { menuClubName, menuItems, menuScene, newCareerSlot, type MenuItem, type MenuScene, type MenuTrophy } from "@/lib/star/menu/mainMenu";
import { storyLine, storyProgress } from "@/lib/star/storyMode/progress";
import { useIntroGate } from "@/lib/star/loading/introGate";
import { pitchFont } from "@/components/star/ui/pitchFont";
import { clubTheme, type ClubTheme } from "@/components/star/ui";
import ClubBadge from "@/components/star/ClubBadge";
import MenuPlayer, { MenuSilhouette } from "./MenuPlayer";
import FitName from "./FitName";
import OurTrophy, { trophyDrawScale } from "./OurTrophy";
import { MENU_NO_SAVE, menuHasPlayer, TRIAL_KIT, type MenuNoSave } from "@/lib/star/menu/menuPlayer";
import "./mainMenu.css";

/** The saves list (online slots, Backups) downloads only when Load is opened, and quietly once the menu is up. */
const SaveSlotsPanel = lazyScreen(() => import("@/components/star/SaveSlotsPanel"));

const HowToPlay = lazyScreen(() => import("./HowToPlay"));
const ReplaceSaves = lazyScreen(() => import("./ReplaceSaves"));

export interface MainMenuProps {
  /** The save that is open now (the last one played), or null. */
  career: CareerState | null;
  saves: SaveSlotSummary[];
  activeSlot: number;
  onContinue: () => void;
  onNewGameInSlot: (slot: number) => void;
  onLoadSlot: (slot: number) => void;
  onDeleteSlot: (slot: number) => void;
  /** New career with every save in use: keep a copy, clear this slot, open the new career. False: nothing changed. */
  onReplaceSlot: (slot: number) => Promise<boolean>;
  /** A backup restored from Load → Backups (page.tsx handleRestoredSave). */
  onRestored?: (slot: number, career: CareerState, closed: boolean) => void;
  /** A slot changed on this device: read the saves again (SaveSlotsPanel). */
  onSavesChanged?: () => void;
  /** The account the saves belong to (Load's "Replace online copy"). */
  accountScope?: string;
  onSettings?: () => void;
  /** Story mode ("Half Each", its own mode): a line of its own under Continue. */
  onStory?: () => void;
  onHallOfFame?: () => void;
  hallCount?: number;
  showPlayArea?: boolean;
  /** Test pages: play the entrance at once, whatever the opening is doing. */
  forceIn?: boolean;
  /** Test pages: answer Load's online check without a server. */
  fetchOnline?: () => Promise<OnlineSlotsAnswer>;
  /** Test pages: what the menu shows with no save (default MENU_NO_SAVE, the icon's cup). */
  noSave?: MenuNoSave;
}

const LABEL: Record<MenuItem, string> = { continue: "Continue", story: "Story", load: "Load", new: "New career", settings: "Settings" };

export default function MainMenu(p: MainMenuProps) {
  const { career, saves, activeSlot } = p;
  const gate = useIntroGate();
  const shown = gate || !!p.forceIn;
  const stars = career ? starLevel(career) : undefined;
  const scene = useMemo(() => menuScene(career, stars), [career, stars]);
  const theme = scene.club ? clubTheme(scene.club, career) : null;
  const items = menuItems(!!career);
  // the open save is there but will not open: said here, never passed off as no save (card D7)
  const wontOpen = saves.find((s) => s.slot === activeSlot && s.wontOpen);
  const [sheet, setSheet] = useState<null | "load" | "credits" | "full" | "how">(null);

  // the saves list: fetched in the background once the menu is up, so Load opens at once
  useEffect(() => {
    if (!shown) return;
    const t = window.setTimeout(() => { void SaveSlotsPanel.preload().catch(() => {}); void ReplaceSaves.preload().catch(() => {}); void HowToPlay.preload().catch(() => {}); }, 1200);
    return () => clearTimeout(t);
  }, [shown]);

  const newCareer = useCallback(() => {
    const slot = newCareerSlot(saves, activeSlot, !!career);
    if (slot === null) setSheet("full");
    else p.onNewGameInSlot(slot);
  }, [saves, activeSlot, career, p]);

  const go = (id: MenuItem) => {
    if (id === "continue") p.onContinue();
    else if (id === "load") setSheet("load");
    else if (id === "new") newCareer();
    else if (id === "story") p.onStory?.();
    else p.onSettings?.();
  };

  // Escape: closes a sheet; on the menu itself it is Continue (never a dead end)
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || !shown) return;
      if (sheet) setSheet(null);
      else if (career) p.onContinue();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [sheet, career, p, shown]);

  const primary = items.find((i) => i.primary)!;
  const rest = items.filter((i) => !i.primary && i.id !== "story" && (i.id !== "settings" || p.onSettings));
  // how far you are in the story: read when the menu is up (the server has no save)
  const [story, setStory] = useState("Story mode");
  useEffect(() => { setStory(storyLine(storyProgress())); }, []);
  const tint = theme?.glow ?? "#f5b83d";
  // your own player beside the plinth (MenuPlayer.tsx): any save; none: the icon's cup (or the test silhouette)
  const withPlayer = menuHasPlayer(career, scene.tier);
  const noSave = p.noSave ?? MENU_NO_SAVE;

  // the ground line sits just over the menu, however tall the menu is (a Play Area line, a short phone): the menu's
  // own height, measured before the first paint and on every change, is --mm-menu-h (the CSS's 300 px until then)
  const rootRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;
  useIso(() => {
    const m = menuRef.current, r = rootRef.current;
    if (!m || !r) return;
    const set = () => r.style.setProperty("--mm-menu-h", `${Math.round(m.offsetHeight + 24)}px`);
    set();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(set);
    ro.observe(m);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={rootRef} className={`mm-root ${pitchFont.variable}`} data-mm-tier={scene.tier} data-mm-in={shown ? "" : undefined} data-mm-has-player={withPlayer ? "" : undefined} style={{ "--mm-tint": tint } as CSSProperties}>
      <Backdrop scene={scene} theme={theme}>
        {withPlayer && career && scene.tier !== "first" && <MenuPlayer career={career} tier={scene.tier} shown={shown} kit={theme ? { shirt: theme.shirt, trim: theme.trim } : TRIAL_KIT} />}
        {!career && noSave === "silhouette" && <MenuSilhouette />}
      </Backdrop>

      <header className="mm-title">
        <div className="mm-caps">Knowitball</div>
        <h1 className="mm-display">Road to the<span>Golden Ball</span></h1>
      </header>

      <div className="mm-menu" ref={menuRef}>
        <div className="mm-headline" data-mm-headline>{scene.headline}</div>
        {!career && wontOpen && (
          <button type="button" className="mm-note mm-wont-open" onClick={() => setSheet("load")} data-mm-wont-open={wontOpen.slot}>
            Save {wontOpen.slot} won&apos;t open. We&apos;ve kept a copy. Tap to see it.
          </button>
        )}
        {primary.id === "continue" && career ? (
          <button type="button" className="mm-continue mm-rise" style={{ "--i": 0 } as CSSProperties} onClick={() => go("continue")} data-mm-item="continue" autoFocus>
            <span className="mm-card">
              <span className="mm-crest">
                {scene.club ? <ClubBadge club={scene.club} kit={theme ? { shirt: theme.shirt, trim: theme.trim } : undefined} size={40} /> : <BallMark />}
              </span>
              <span className="mm-who">
                <FitName first={career.player.firstName} last={career.player.lastName} />
                <span className="mm-sub">{scene.club ? menuClubName(scene.club) : "On trial"} · {career.retired ? "Retired" : `Season ${career.season}`} · Age {career.player.age}</span>
              </span>
              <span className="mm-stars" aria-label={`${stars} stars`}>★{stars}</span>
            </span>
            <span className="mm-gold"><i className="mm-shine" aria-hidden /><span className="mm-play" aria-hidden>▶</span>Continue</span>
          </button>
        ) : (
          <button type="button" className="mm-continue mm-rise mm-solo" style={{ "--i": 0 } as CSSProperties} onClick={() => go(primary.id)} data-mm-item={primary.id} autoFocus>
            <span className="mm-gold"><i className="mm-shine" aria-hidden /><span className="mm-play" aria-hidden>＋</span>{LABEL[primary.id]}</span>
          </button>
        )}
        {p.onStory && items.some((i) => i.id === "story") && (
          <button type="button" className="mm-story mm-rise" style={{ "--i": 1 } as CSSProperties} onClick={() => go("story")} data-mm-item="story">
            <span className="mm-display"><b>Half</b> Each</span><small>{story}</small><i aria-hidden>▶</i>
          </button>
        )}
        <div className="mm-row" style={{ gridTemplateColumns: `repeat(${rest.length}, minmax(0, 1fr))` }}>
          {rest.map((it, k) => (
            <button key={it.id} type="button" className="mm-tile mm-rise" style={{ "--i": k + 2 } as CSSProperties} onClick={() => go(it.id)} data-mm-item={it.id}>
              <TileIcon id={it.id} />
              <span>{LABEL[it.id]}</span>
            </button>
          ))}
        </div>
        <nav className="mm-links mm-rise" style={{ "--i": rest.length + 2 } as CSSProperties}>
          {p.onHallOfFame && <button type="button" onClick={p.onHallOfFame}>Hall of Fame{p.hallCount ? ` · ${p.hallCount}` : ""}</button>}
          <button type="button" onClick={() => setSheet("how")}>How to play</button>
          <button type="button" onClick={() => setSheet("credits")}>Credits</button>
          {p.showPlayArea && <a href="/star-play-dev">Play Area</a>}
        </nav>
      </div>

      {sheet === "full" && <Sheet title="Choose a save to replace" onClose={() => setSheet(null)}><ReplaceSaves saves={saves} activeSlot={activeSlot} onReplace={p.onReplaceSlot} /></Sheet>}
      {sheet === "load" && (
        <Sheet title="Load" onClose={() => setSheet(null)}>
          <div className="mm-saves">
            <SaveSlotsPanel
              saves={saves}
              activeSlot={activeSlot}
              onSwitch={(s) => { setSheet(null); p.onLoadSlot(s); }}
              onStartNew={(s) => { setSheet(null); p.onNewGameInSlot(s); }}
              onDelete={p.onDeleteSlot}
              glow="#f5b83d"
              accountScope={p.accountScope}
              currentCareer={career}
              onRestored={p.onRestored}
              onSavesChanged={p.onSavesChanged}
              fetchOnline={p.fetchOnline}
            />
          </div>
        </Sheet>
      )}
      {sheet === "how" && <HowToPlay onClose={() => setSheet(null)} />}
      {sheet === "credits" && (
        <Sheet title="Credits" onClose={() => setSheet(null)}>
          <div className="mm-credits">
            <div className="mm-caps">Knowitball</div>
            <div className="mm-display mm-credits-title">Road to the <span>Golden Ball</span></div>
            <p>Made by Harry, Mikey and Leo</p>
            <p className="mm-dim">knowitball.co.uk</p>
          </div>
        </Sheet>
      )}
    </div>
  );
}

/** A picture that stays dark until it has decoded, then fades up (never a pop, never a half-drawn frame). */
function Plate({ src, className, style }: { src: string; className: string; style?: CSSProperties }) {
  const [ready, setReady] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let alive = true;
    const done = () => { if (alive) setReady(true); };
    if (el.complete && el.naturalWidth) { (el.decode ? el.decode() : Promise.resolve()).then(done, done); }
    else { el.onload = () => { (el.decode ? el.decode() : Promise.resolve()).then(done, done); }; el.onerror = done; }
    return () => { alive = false; };
  }, [src]);
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={ref} src={src} alt="" decoding="async" draggable={false} className={`mm-plate ${className}`} data-ready={ready ? "" : undefined} style={style} />;
}

/** Confetti: few, slow, gold and white with a touch of the club colour. [x %, delay s, fall s, spin deg]. */
const CONFETTI: [number, number, number, number][] = Array.from({ length: 16 }, (_, i) => {
  const r = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
  return [Math.round(r(1) * 100), +(r(2) * 6).toFixed(2), +(5 + r(3) * 4).toFixed(2), Math.round(r(4) * 720 - 360)];
});
/** Camera flashes in the stands: [x %, y %, delay s]. */
const FLASHES: [number, number, number][] = [[14, 34, 0.6], [82, 31, 1.5], [33, 38, 2.6], [64, 36, 3.4], [8, 40, 4.4], [91, 39, 5.1], [50, 33, 6.0], [24, 30, 7.2]];

function Backdrop({ scene, theme, children }: { scene: MenuScene; theme: ClubTheme | null; children?: React.ReactNode }) {
  const { tier } = scene;
  const conf = ["#f5c542", "#fff4cf", "#e8b130", "#ffffff", theme?.shirt ?? "#ffd86b", theme?.trim ?? "#f5c542"];
  return (
    <div className="mm-bg" aria-hidden>
      {tier === "first" ? (
        // the app icon at the intro's last pose (BootScreen .lc-im: the crowd at 1.07, the cup at 1.13), so the
        // fade from "Tap to start" lands on the same picture
        <div className="mm-icon">
          <Plate src="/star/loading/intro-icon.webp" className="mm-icon-far" />
          <div className="mm-icon-rays" />
          <Plate src="/star/loading/intro-icon-cup.webp" className="mm-icon-near" />
        </div>
      ) : (
        <div className={`mm-set mm-set-${tier}`}>
          {scene.picture && <Plate src={scene.picture} className="mm-photo" />}
          {tier === "grassroots" && <div className="mm-dusk" />}
          {(tier === "top" || tier === "legend" || tier === "league") && FLASHES.slice(0, tier === "league" ? 4 : 8).map(([x, y, d], k) => (
            <i key={k} className="mm-flash" style={{ left: `${x}%`, top: `${y}%`, "--d": `${d}s` } as CSSProperties} />
          ))}
          {tier === "legend" && <div className="mm-rays" />}
        </div>
      )}
      {/* your club's light over the stands */}
      {theme && <div className="mm-tint" />}
      {theme && scene.scarves && <Banners theme={theme} club={scene.club!} />}
      {theme && scene.scarves && <Scarves theme={theme} tier={tier} />}
      {children}
      <Shelf shelf={scene.shelf} more={scene.moreKinds} tier={tier} theme={theme} />
      {scene.confetti && (
        <div className="mm-conf">
          {CONFETTI.map(([x, d, dur, r], k) => <i key={k} style={{ left: `${x}%`, "--d": `${d}s`, "--dur": `${dur}s`, "--r": `${r}deg`, background: conf[k % conf.length] } as CSSProperties} />)}
        </div>
      )}
      <div className="mm-shade" />
    </div>
  );
}

/** Two club banners hanging from the stand roof, crest on each, swaying a little. */
function Banners({ theme, club }: { theme: ClubTheme; club: string }) {
  const flag = (side: "l" | "r") => (
    <div className={`mm-banner mm-banner-${side}`} style={{ "--shirt": theme.shirt, "--trim": theme.trim } as CSSProperties}>
      <span className="mm-banner-cloth" />
      <span className="mm-banner-crest"><ClubBadge club={club} kit={{ shirt: theme.shirt, trim: theme.trim }} size={30} /></span>
    </div>
  );
  return <>{flag("l")}{flag("r")}</>;
}

/** Scarves held up in the crowd, in the club's two colours. [x %, lift px, tilt deg, delay s]. */
const SCARVES: [number, number, number, number][] = [[6, 0, -8, 0], [17, 6, 5, 0.4], [29, 2, -4, 0.9], [41, 7, 7, 0.2], [53, 1, -6, 0.7], [65, 5, 4, 1.1], [77, 0, -7, 0.5], [89, 6, 6, 0.8]];
function Scarves({ theme, tier }: { theme: ClubTheme; tier: MenuScene["tier"] }) {
  const n = tier === "grassroots" ? 4 : tier === "league" ? 6 : 8;
  return (
    <div className={`mm-scarves mm-scarves-${tier}`} style={{ "--shirt": theme.shirt, "--trim": theme.trim } as CSSProperties}>
      {SCARVES.filter((_, i) => n >= 8 || i % Math.ceil(8 / n) === 0).slice(0, n).map(([x, lift, tilt, d], k) => (
        <i key={k} style={{ left: `${x}%`, "--lift": `${lift}px`, "--tilt": `${tilt}deg`, "--d": `${d}s` } as CSSProperties} />
      ))}
    </div>
  );
}

/** The trophies' heights on the plinth by rank (the biggest in the middle). */
const CUP_PX = [128, 96, 76] as const;

/** Your trophies on lit plinths, the biggest in the middle. Nothing won yet: your crest (or the ball) on the centre spot. */
function Shelf({ shelf, more, tier, theme }: { shelf: MenuTrophy[]; more: number; tier: MenuScene["tier"]; theme: ClubTheme | null }) {
  if (tier === "first") return null;
  if (!shelf.length) {
    return (
      <div className="mm-shelf mm-shelf-empty">
        <div className="mm-spot" />
        <div className="mm-plinth-one" style={theme ? { "--shirt": theme.shirt } as CSSProperties : undefined}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/star/loading/ball-gold.webp" alt="" className="mm-ball" draggable={false} />
        </div>
      </div>
    );
  }
  // middle out: the biggest in the centre, then right, left, right, left
  const order: (MenuTrophy & { rank: number })[] = [];
  shelf.forEach((t, i) => {
    const item = { ...t, rank: i };
    if (i === 0) order.push(item);
    else if (i % 2 === 1) order.push(item);
    else order.unshift(item);
  });
  return (
    <div className="mm-shelf" data-mm-shelf={shelf.map((t) => t.name).join("|")} data-mm-n={shelf.length}>
      <div className="mm-spot" />
      <div className="mm-cups">
        {order.map((t) => (
          <div key={t.name} className={`mm-cup mm-cup-${Math.min(t.rank, 2)}`} title={t.name}>
            {/* our own design (the trophy cabinet's shape), never a real trophy's picture */}
            <OurTrophy name={t.name} height={Math.round(CUP_PX[Math.min(t.rank, 2)] * trophyDrawScale(t.name))} style={{ "--h": CUP_PX[Math.min(t.rank, 2)] * trophyDrawScale(t.name) } as CSSProperties} />
            {t.count > 1 && <span className="mm-count">×{t.count}</span>}
          </div>
        ))}
      </div>
      <div className="mm-plinth" style={{ "--n": shelf.length } as CSSProperties} />
      {more > 0 && <div className="mm-more">+{more} more</div>}
    </div>
  );
}

function BallMark() {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/star/loading/ball.webp" alt="" width={34} height={34} draggable={false} />;
}

function TileIcon({ id }: { id: MenuItem }) {
  const common = { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  if (id === "load") return <svg {...common}><path d="M4 7h16M4 12h16M4 17h10" /></svg>;
  if (id === "new") return <svg {...common}><path d="M12 5v14M5 12h14" /></svg>;
  if (id === "settings") return <svg {...common}><circle cx="12" cy="12" r="3.2" /><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7" /></svg>;
  return <svg {...common}><path d="M8 5l11 7-11 7z" /></svg>;
}

function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="mm-sheet-back" onClick={onClose} role="dialog" aria-modal aria-label={title}>
      <div className="mm-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="mm-sheet-head">
          <div className="mm-display mm-sheet-title">{title}</div>
          <button type="button" className="mm-x" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <div className="mm-sheet-body">{children}</div>
      </div>
    </div>
  );
}
