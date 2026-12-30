"use client";

/**
 * THE MAIN MENU (cards E1 and E2; Harry, 28 and 30 Dec 2026: "I like the idea of a changing homescreen per career but it
 * has to look amazing"; "You, but … use your current players model (also has to match where you are in your career)"; "bits
 * at the bottom shouldnt take up 2 lines"). It follows the opening (components/star/loading/BootScreen.tsx).
 *
 * THE PICTURE. One photograph fills the screen, the place your career has reached (lib/star/menu/career/look.ts: a park, a
 * rainy ground, a floodlit one, a full stadium, the night of the Golden Ball), and in it stands your own 3D player from
 * behind, as he is in this save (YouStanding.tsx). What else moves is a transform or an opacity (Air.tsx).
 *
 * THE LAYOUT. Three, on the same picture (Designs.tsx); the game shows MENU_DESIGN (lib/star/menu/career/line.ts), the
 * other two are on /star-menu-dev until Harry picks. In all three the small things at the bottom stand on ONE line.
 *
 * THE CHOICES only decide where to go, through the handlers app/star-dev/page.tsx has: Continue lowers the menu (one tap
 * into the game), Load opens the careers page, New career, Settings, Story mode. Escape, ✕ and a tap outside close every
 * sheet; nothing here can trap anyone.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { CareerState } from "@/lib/star/types";
import type { SaveSlotSummary } from "@/lib/star/storage";
import { starLevel } from "@/lib/star/starPoints";
import { lazyScreen } from "@/lib/star/lazyScreen";
import { menuItems, menuScene, newCareerSlot, type MenuItem } from "@/lib/star/menu/mainMenu";
import { framePicture, kitDesign, placeOf, spot, stageOf, type Place, type Stage } from "@/lib/star/menu/career/look";
import { LINE_LABEL, MENU_DESIGN, bottomLine, type Design, type LineItem } from "@/lib/star/menu/career/line";
import { YOU_ASIDE, YOU_BOX } from "@/lib/star/menu/career/box";
import { menuYou } from "@/lib/star/menu/career/youStill";
import { storyLine, storyProgress } from "@/lib/star/storyMode/progress";
import { useIntroGate, useIntroHold } from "@/lib/star/loading/introGate";
import { musicInGame } from "@/lib/star/gameMusic";
import { pitchFont } from "@/components/star/ui/pitchFont";
import { clubTheme } from "@/components/star/ui";
import MusicButton from "../MusicButton";
import Sheet from "../Sheet";
import Air, { Glow } from "./Air";
import YouStanding from "./YouStanding";
import { Icon, OneButton, TitleWords, TwoCards, type MenuBits } from "./Designs";
import "../mainMenu.css";
import "./careerMenu.css";

const HowToPlay = lazyScreen(() => import("../HowToPlay"));
const MenuCredits = lazyScreen(() => import("../MenuCredits"));

export interface MainMenuProps {
  /** The save that is open now (the last one played), or null. */
  career: CareerState | null;
  saves: SaveSlotSummary[];
  activeSlot: number;
  onContinue: () => void;
  onNewGameInSlot: (slot: number) => void;
  /** Load, and New career with every place taken: the careers page (card D1). */
  onCareers: (mode: "play" | "replace") => void;
  onSettings?: () => void;
  /** Story mode ("Half Each", its own mode). */
  onStory?: () => void;
  /** Playing without an account: the way to sign in. */
  onSignIn?: () => void;
  /** A career played before signing in has no save yet (components/guest/AfterSignIn.tsx): his name, and the way back to it. */
  waitingCareer?: { name: string; onOpen: () => void } | null;
  onHallOfFame?: () => void;
  hallCount?: number;
  showPlayArea?: boolean;
  /** Test pages: play the entrance at once, whatever the opening is doing. */
  forceIn?: boolean;
  /** Test pages: another layout than the game's. */
  design?: Design;
}

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;

export default function CareerMenu(p: MainMenuProps) {
  const { career, saves, activeSlot, design = MENU_DESIGN } = p;
  const gate = useIntroGate(), hold = useIntroHold();
  const shown = gate || !!p.forceIn;
  const stars = career ? starLevel(career) : undefined;
  const scene = useMemo(() => menuScene(career, stars), [career, stars]);
  const club = scene.club, stage = stageOf(career, club);
  const theme = club ? clubTheme(club, career) : null;
  // the open save is there but will not open: said here, never passed off as no save (card D7)
  const wontOpen = !career ? saves.find((s) => s.slot === activeSlot && s.wontOpen) : undefined;
  const [sheet, setSheet] = useState<null | "credits" | "how" | "more">(null);

  useEffect(() => {
    if (!shown) return;
    const t = window.setTimeout(() => { for (const x of [HowToPlay, MenuCredits]) void x.preload().catch(() => {}); }, 1200);
    return () => clearTimeout(t);
  }, [shown]);

  const newCareer = useCallback(() => {
    const slot = newCareerSlot(saves, activeSlot, !!career);
    if (slot === null) p.onCareers("replace");
    else p.onNewGameInSlot(slot);
  }, [saves, activeSlot, career, p]);

  const go = (id: MenuItem) => {
    if (id === "continue") p.onContinue();
    else if (id === "load") p.onCareers("play");
    else if (id === "new") newCareer();
    else if (id === "story") p.onStory?.();
    else p.onSettings?.();
  };
  const small = (id: LineItem) => {
    if (id === "hall") { setSheet(null); p.onHallOfFame?.(); }
    else if (id === "how" || id === "credits" || id === "more") setSheet(id);
    else if (id !== "play") go(id);
  };

  // Enter: the gold button. The arrows go from choice to choice. Escape: closes a sheet; on the menu itself it is Continue (never a dead end)
  const rootRef = useRef<HTMLDivElement>(null), menuRef = useRef<HTMLDivElement>(null), goRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!shown) return;
      if (e.key === "Escape") { if (sheet) setSheet(null); else if (career) p.onContinue(); return; }
      if (sheet) return;
      const nowhere = !document.activeElement || document.activeElement === document.body;
      if (e.key === "Enter" && nowhere) { goRef.current?.click(); return; }
      const step = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
      if (!step) return;
      const all = Array.from(menuRef.current?.querySelectorAll<HTMLElement>("button, a") ?? []), at = all.indexOf(document.activeElement as HTMLElement);
      if (!all.length) return;
      e.preventDefault();
      (at < 0 ? goRef.current ?? all[0] : all[(at + step + all.length) % all.length]).focus();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [sheet, career, p, shown]);

  // how far you are in the story: read when the menu is up (the server has no save)
  const [story, setStory] = useState("Story mode");
  useEffect(() => { setStory(storyLine(storyProgress())); }, []);

  // the picture sits so that nothing that matters is under the menu, however tall the menu is
  const [place, setPlace] = useState<Place | null>(null);
  useIso(() => {
    const m = menuRef.current, r = rootRef.current;
    if (!m || !r) return;
    const set = () => setPlace((was) => { const n = framePicture(stage, r.clientWidth, r.clientHeight, m.offsetHeight + 14); return was && JSON.stringify(was) === JSON.stringify(n) ? was : n; });
    set();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(set); ro.observe(m); ro.observe(r);
    return () => ro.disconnect();
  }, [stage, design]);

  const has = { career: !!career, story: !!p.onStory, settings: !!p.onSettings, hall: !!p.onHallOfFame, play: !!p.showPlayArea };
  const { line, more } = bottomLine(design, has);
  const bits: MenuBits = {
    career, club, theme, stars: stars ?? 1, scene, story, line, goRef, go, small, hallCount: p.hallCount ?? 0,
    primary: menuItems(!!career).find((i) => i.primary)!.id as "continue" | "new", has,
    notes: (
      <>
        {wontOpen && (
          <button type="button" className="mm-note mm-wont-open cm-in" onClick={() => go("load")} data-mm-wont-open={wontOpen.slot}>
            Save {wontOpen.slot} won&apos;t open. We&apos;ve kept a copy. Tap to see it.
          </button>
        )}
        {p.waitingCareer && (
          <button type="button" className="mm-note mm-wont-open cm-in" onClick={p.waitingCareer.onOpen} data-mm-waiting>
            {p.waitingCareer.name} needs a save. Tap to pick one.
          </button>
        )}
      </>
    ),
  };
  const Menu = design === 1 ? OneButton : design === 3 ? TitleWords : TwoCards;

  return (
    <div ref={rootRef} className={`mm-root cm-root ${pitchFont.variable}`} data-cm-design={design} data-cm-stage={stage} data-cm-wide={place?.wide ? "" : undefined} data-mm-tier={scene.tier} data-mm-in={shown ? "" : undefined}
      style={{ "--cm-shirt": theme?.shirt ?? "#d9a441", "--cm-trim": theme?.trim ?? "#fff2cc" } as CSSProperties}>
      {place && <Picture stage={stage} place={place} career={career} club={club} go={shown || hold} />}
      <div className="cm-shade" aria-hidden />

      <header className="cm-title"><h1 className="mm-display">Road to the<span>Golden Ball</span></h1></header>
      {p.onSignIn && <button type="button" className="cm-sign cm-in" onClick={p.onSignIn} data-mm-sign-in>Sign in</button>}
      {musicInGame() && <MusicButton />}

      <div data-bubble-clear="1" className="cm-menu" ref={menuRef}><Menu {...bits} /></div>

      {sheet === "more" && (
        <Sheet title="More" onClose={() => setSheet(null)}>
          <div className="cm-more">
            {more.map((id) => (id === "play"
              ? <a key={id} href="/star-play-dev" data-mm-item={id}><Icon id={id} /><span>{LINE_LABEL[id]}</span><i aria-hidden>›</i></a>
              : <button key={id} type="button" onClick={() => small(id)} data-mm-item={id}><Icon id={id} /><span>{LINE_LABEL[id]}{id === "hall" && p.hallCount ? ` · ${p.hallCount}` : ""}</span><i aria-hidden>›</i></button>))}
          </div>
        </Sheet>
      )}
      {sheet === "how" && <HowToPlay onClose={() => setSheet(null)} />}
      {sheet === "credits" && <Sheet title="Credits" onClose={() => setSheet(null)}><MenuCredits /></Sheet>}
    </div>
  );
}

/** The place, and you in it a little nearer than the rest. It comes in as the opening goes out, on the opening's own push forward. */
function Picture({ stage, place, career, club, go }: { stage: Stage; place: Place; career: CareerState | null; club: string | null; go: boolean }) {
  const cam = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState<string | null>(null);
  const { wide } = place, src = placeOf(stage, wide), look = useMemo(() => menuYou(career, stage), [career, stage]);
  const kit = useMemo(() => (club ? kitDesign(club, career?.clubKits) : null), [club, career]);

  // a computer: the picture leans a little with the mouse, the near part more
  useEffect(() => {
    if (!window.matchMedia?.("(hover: hover) and (pointer: fine)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0, tx = 0, ty = 0, x = 0, y = 0;
    const step = () => { x += (tx - x) * 0.07; y += (ty - y) * 0.07; cam.current?.style.setProperty("--mx", x.toFixed(3)); cam.current?.style.setProperty("--my", y.toFixed(3)); raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.004 ? requestAnimationFrame(step) : 0; };
    const move = (e: PointerEvent) => { tx = (e.clientX / window.innerWidth) * 2 - 1; ty = (e.clientY / window.innerHeight) * 2 - 1; if (!raf) raf = requestAnimationFrame(step); };
    window.addEventListener("pointermove", move);
    return () => { window.removeEventListener("pointermove", move); cancelAnimationFrame(raf); };
  }, []);

  const [l, t, r, b] = YOU_BOX[stage], aside = wide ? 0 : YOU_ASIDE[stage] ?? 0, [x0, y0] = spot(stage, wide, l + aside, t), [x1, y1] = spot(stage, wide, r + aside, b);
  return (
    <div ref={cam} className="cm-pic" data-ready={ready === src ? "" : undefined} style={{ left: place.x, top: place.y, width: place.w, height: place.h }} aria-hidden>
      <div className="cm-cam">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="cm-back" src={src} alt="" draggable={false} ref={(i) => { if (i?.complete && i.naturalWidth) setReady(src); }} onLoad={() => setReady(src)} />
        <Glow stage={stage} wide={wide} />
        <div className="cm-front"><YouStanding look={look} first={!career} go={go} box={[x0, y0, x1 - x0, y1 - y0]} w={Math.round((x1 - x0) * place.w)} h={Math.round((y1 - y0) * place.h)} /></div>
      </div>
      {ready && <Air stage={stage} place={place} kit={kit} />}
    </div>
  );
}
