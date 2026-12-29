"use client";

/**
 * THE MAIN MENU THAT GROWS WITH YOUR CAREER (card E1; Harry, 28 Dec 2026). Takes the very same props as MainMenu.tsx
 * and does the same things with them, so whichever look is picked goes straight into app/star-dev/page.tsx. Until then
 * it is only on /star-menu-dev.
 *
 * One photograph fills the screen (lib/star/menu/career/look.ts: which one, and how it sits over the menu); your club,
 * name and number are painted into it once (paint.ts). After that everything that moves is a transform, an opacity, or
 * one small canvas of rain, dust or confetti (Air.tsx), so a weak phone keeps up.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { starLevel } from "@/lib/star/starPoints";
import { lazyScreen } from "@/lib/star/lazyScreen";
import { divisionOf, leagueNameFor } from "@/lib/star/calendar";
import { skinToneHex, hairColourHex } from "@/lib/star/playerIdentity";
import { menuClubName, menuItems, menuScene, newCareerSlot, type MenuItem } from "@/lib/star/menu/mainMenu";
import { hairShape, kitDesign, placePicture, pictureOf, stageOf, type CareerLook, type KitDesign, type Place, type Stage } from "@/lib/star/menu/career/look";
import { paintMenu, type Painted } from "@/lib/star/menu/career/paint";
import { storyLine, storyProgress } from "@/lib/star/storyMode/progress";
import { useIntroGate } from "@/lib/star/loading/introGate";
import { setGameMusicOn, useGameMusicOn } from "@/lib/star/gameMusic";
import { resumeAudio } from "@/lib/star/audioOut";
import { pitchFont } from "@/components/star/ui/pitchFont";
import { clubTheme } from "@/components/star/ui";
import ClubBadge from "@/components/star/ClubBadge";
import type { MainMenuProps } from "../MainMenu";
import OurTrophy, { trophyDrawScale } from "../OurTrophy";
import Sheet from "../Sheet";
import Air, { Glow } from "./Air";
import "../mainMenu.css";
import "./careerMenu.css";

const SaveSlotsPanel = lazyScreen(() => import("@/components/star/SaveSlotsPanel"));
const HowToPlay = lazyScreen(() => import("../HowToPlay"));
const MenuCredits = lazyScreen(() => import("../MenuCredits"));
const ReplaceSaves = lazyScreen(() => import("../ReplaceSaves"));

const LABEL: Record<MenuItem, string> = { continue: "Continue", story: "Story", load: "Load", new: "New career", settings: "Settings" };
const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;

export default function CareerMenu(p: MainMenuProps & { look: CareerLook }) {
  const { career, saves, activeSlot, look } = p;
  const gate = useIntroGate();
  const shown = gate || !!p.forceIn;
  const stars = career ? starLevel(career) : undefined;
  const scene = useMemo(() => menuScene(career, stars), [career, stars]);
  const club = scene.club, stage = stageOf(career, club);
  const theme = club ? clubTheme(club, career) : null;
  const items = menuItems(!!career);
  const wontOpen = saves.find((s) => s.slot === activeSlot && s.wontOpen);
  const [sheet, setSheet] = useState<null | "load" | "credits" | "full" | "how">(null);

  useEffect(() => {
    if (!shown) return;
    const t = window.setTimeout(() => { for (const x of [SaveSlotsPanel, ReplaceSaves, HowToPlay, MenuCredits]) void x.preload().catch(() => {}); }, 1200);
    return () => clearTimeout(t);
  }, [shown]);

  const goRef = useRef<HTMLButtonElement>(null);
  const newCareer = useCallback(() => {
    const slot = newCareerSlot(saves, activeSlot, !!career);
    if (slot === null) { if (p.onCareers) p.onCareers("replace"); else setSheet("full"); }
    else p.onNewGameInSlot(slot);
  }, [saves, activeSlot, career, p]);

  const go = (id: MenuItem) => {
    if (id === "continue") p.onContinue();
    else if (id === "load") { if (p.onCareers) p.onCareers("play"); else setSheet("load"); }
    else if (id === "new") newCareer();
    else if (id === "story") p.onStory?.();
    else p.onSettings?.();
  };

  // Enter: the gold button. Escape: closes a sheet; on the menu itself it is Continue (never a dead end)
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!shown) return;
      if (e.key === "Enter" && !sheet && (e.target === document.body || !e.target)) { goRef.current?.click(); return; }
      if (e.key !== "Escape") return;
      if (sheet) setSheet(null);
      else if (career) p.onContinue();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [sheet, career, p, shown]);

  const primary = items.find((i) => i.primary)!;
  const rest = items.filter((i) => !i.primary && i.id !== "story" && (i.id !== "settings" || p.onSettings));
  const [story, setStory] = useState("Story mode");
  useEffect(() => { setStory(storyLine(storyProgress())); }, []);

  // the picture sits so that nothing that matters is under the menu, however tall the menu is
  const rootRef = useRef<HTMLDivElement>(null), menuRef = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<Place | null>(null);
  useIso(() => {
    const m = menuRef.current, r = rootRef.current;
    if (!m || !r) return;
    const set = () => setPlace(placePicture(look, stage, r.clientWidth, r.clientHeight, m.offsetHeight + 14));
    set();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(set); ro.observe(m); ro.observe(r);
    return () => ro.disconnect();
  }, [look, stage]);

  const kit = useMemo(() => (club ? kitDesign(club, career?.clubKits) : null), [club, career]);
  const name = career ? (career.player.nickname?.trim() || career.player.lastName || career.player.firstName) : "";
  const cups = scene.shelf.slice(0, scene.shelf.length > 3 ? 2 : 3), more = scene.shelf.length - cups.length + scene.moreKinds;

  return (
    <div ref={rootRef} className={`mm-root cm-root ${pitchFont.variable}`} data-cm-look={look} data-cm-stage={stage} data-cm-wide={place?.wide ? "" : undefined} data-mm-tier={scene.tier} data-mm-in={shown ? "" : undefined} style={{ "--cm-shirt": theme?.shirt ?? "#d9a441", "--cm-trim": theme?.trim ?? "#fff2cc" } as CSSProperties}>
      {place && <Picture look={look} stage={stage} place={place} kit={kit} name={name} number={career?.squadNumber ?? 9} club={club ? menuClubName(club) : ""}
        skin={skinToneHex(career?.player.skinTone)} hair={career ? hairShape(career) : "short"} hairHex={hairColourHex(career?.player.hairColour)} root={rootRef} />}
      <div className="cm-shade" aria-hidden />

      <header className="cm-title"><h1 className="mm-display">Road to the<span>Golden Ball</span></h1></header>

      <div className="cm-menu" ref={menuRef}>
        {career ? (
          <div className="cm-who cm-in" style={{ "--i": 0 } as CSSProperties} data-mm-headline>
            <span className="cm-crest">{club ? <ClubBadge club={club} kit={theme ? { shirt: theme.shirt, trim: theme.trim } : undefined} size={44} /> : <BallMark />}</span>
            <span className="cm-lines">
              <b className="mm-display">{club ? menuClubName(club) : `${career.player.firstName} ${career.player.lastName}`}</b>
              <small><i aria-label={`Level ${stars}`}>★{stars}</i>{club ? leagueNameFor(divisionOf(career)) : "On trial"} · {career.retired ? "Retired" : `Season ${career.season}`}</small>
            </span>
            {cups.length > 0 && (
              <span className="cm-cups" aria-label={`Won: ${scene.shelf.map((t) => t.name).join(", ")}`}>
                {cups.map((t) => <OurTrophy key={t.name} name={t.name} height={Math.round(34 * trophyDrawScale(t.name))} />)}
                {more > 0 && <i>+{more}</i>}
              </span>
            )}
          </div>
        ) : wontOpen ? (
          <button type="button" className="mm-note mm-wont-open" onClick={() => go("load")} data-mm-wont-open={wontOpen.slot}>
            Save {wontOpen.slot} won&apos;t open. We&apos;ve kept a copy. Tap to see it.
          </button>
        ) : <p className="cm-first cm-in" style={{ "--i": 0 } as CSSProperties}>{FIRST[look]}</p>}

        <button ref={goRef} type="button" className="cm-go cm-in" style={{ "--i": 1 } as CSSProperties} onClick={() => go(primary.id)} data-mm-item={primary.id}>
          <span><i className="mm-shine" aria-hidden />{LABEL[primary.id]}</span>
        </button>
        <div className="cm-row cm-in" style={{ "--i": 2 } as CSSProperties}>
          {rest.map((it) => (
            <button key={it.id} type="button" className="cm-tile" onClick={() => go(it.id)} data-mm-item={it.id}><TileIcon id={it.id} /><span>{LABEL[it.id]}</span></button>
          ))}
          <Music />
        </div>
        <nav className="cm-links cm-in" style={{ "--i": 3 } as CSSProperties}>
          {p.onStory && <button type="button" onClick={() => go("story")} data-mm-item="story" title={story}>Story mode</button>}
          {p.onHallOfFame && <button type="button" onClick={p.onHallOfFame}>Hall of Fame</button>}
          <button type="button" onClick={() => setSheet("how")}>How to play</button>
          <button type="button" onClick={() => setSheet("credits")}>Credits</button>
          {p.showPlayArea && <a href="/star-play-dev">Play Area</a>}
        </nav>
      </div>

      {sheet === "full" && <Sheet title="Choose a save to replace" onClose={() => setSheet(null)}><ReplaceSaves saves={saves} activeSlot={activeSlot} onReplace={p.onReplaceSlot} /></Sheet>}
      {sheet === "load" && (
        <Sheet title="Load" onClose={() => setSheet(null)}>
          <div className="mm-saves">
            <SaveSlotsPanel saves={saves} activeSlot={activeSlot} onSwitch={(s) => { setSheet(null); p.onLoadSlot(s); }} onStartNew={(s) => { setSheet(null); p.onNewGameInSlot(s); }}
              onDelete={p.onDeleteSlot} glow="#f5b83d" accountScope={p.accountScope} currentCareer={career} onRestored={p.onRestored} onSavesChanged={p.onSavesChanged} fetchOnline={p.fetchOnline} />
          </div>
        </Sheet>
      )}
      {sheet === "how" && <HowToPlay onClose={() => setSheet(null)} />}
      {sheet === "credits" && <Sheet title="Credits" onClose={() => setSheet(null)}><MenuCredits /></Sheet>}
    </div>
  );
}

const FIRST: Record<CareerLook, string> = { you: "Every legend starts here", ball: "Turn it gold", name: "Make them know your name" };

/** The photograph, painted for your career, with you (or the ball) a little nearer than the rest of it. */
function Picture({ look, stage, place, kit, name, number, club, skin, hair, hairHex, root }: {
  look: CareerLook; stage: Stage; place: Place; kit: KitDesign | null; name: string; number: number; club: string; skin: string; hair: ReturnType<typeof hairShape>; hairHex: string; root: React.RefObject<HTMLDivElement>;
}) {
  const back = useRef<HTMLDivElement>(null), front = useRef<HTMLDivElement>(null), box = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"dark" | "painted" | "plain">("dark");
  const { wide } = place;
  const text = name || (look === "name" ? "Your name here" : "You");
  useEffect(() => {
    let live = true;
    const fam = root.current ? getComputedStyle(root.current).getPropertyValue("--font-pitch").trim() : "";
    const block = `${fam ? `${fam}, ` : ""}Impact, "Arial Narrow", sans-serif`, hand = `"Career Marker", "Segoe Print", cursive`;
    const fonts = document.fonts ? Promise.race([Promise.all([document.fonts.load(`60px ${block}`, text), look === "name" ? document.fonts.load(`60px "Career Marker"`, text) : null]), new Promise((r) => setTimeout(r, 2500))]).catch(() => null) : Promise.resolve(null);
    fonts.then(() => paintMenu({ look, stage, wide, kit, name: text, number, club, skin, hair, hairHex, block, hand })).then((r: Painted) => {
      if (!live || !back.current || !front.current) return;
      back.current.replaceChildren(r.back);
      front.current.replaceChildren(...(r.front && r.box ? [r.front] : []));
      if (r.front && r.box) Object.assign(r.front.style, { left: `${r.box[0] * 100}%`, top: `${r.box[1] * 100}%`, width: `${r.box[2] * 100}%`, height: `${r.box[3] * 100}%` });
      setState("painted");
    }).catch(() => { if (live) setState("plain"); });   // no canvas, or a picture did not come: the photograph as it is
    return () => { live = false; };
  }, [look, stage, wide, kit, text, number, club, skin, hair, hairHex, root]);

  // a computer: the picture leans a little with the mouse, the near part more
  useEffect(() => {
    if (!window.matchMedia?.("(hover: hover) and (pointer: fine)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0, tx = 0, ty = 0, x = 0, y = 0;
    const step = () => { x += (tx - x) * 0.07; y += (ty - y) * 0.07; box.current?.style.setProperty("--mx", x.toFixed(3)); box.current?.style.setProperty("--my", y.toFixed(3)); raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.004 ? requestAnimationFrame(step) : 0; };
    const move = (e: PointerEvent) => { tx = (e.clientX / window.innerWidth) * 2 - 1; ty = (e.clientY / window.innerHeight) * 2 - 1; if (!raf) raf = requestAnimationFrame(step); };
    window.addEventListener("pointermove", move);
    return () => { window.removeEventListener("pointermove", move); cancelAnimationFrame(raf); };
  }, []);

  return (
    <div ref={box} className="cm-pic" data-ready={state === "dark" ? undefined : ""} data-cm-paint={state} style={{ left: place.x, top: place.y, width: place.w, height: place.h }} aria-hidden>
      <div className="cm-cam">
        <div className="cm-back" ref={back} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {state === "plain" && <img className="cm-back" src={pictureOf(look, stage, wide)} alt="" draggable={false} />}
        <Glow look={look} stage={stage} wide={wide} />
        <div className="cm-front" ref={front} />
      </div>
      {state !== "dark" && <Air look={look} stage={stage} place={place} name={name} number={number} kit={kit} root={root} />}
    </div>
  );
}

/** Game music on or off: Settings' own switch (MusicButton.tsx), as one of the tiles. */
function Music() {
  const on = useGameMusicOn();
  return (
    <button type="button" className="cm-tile" aria-pressed={on} aria-label={on ? "Game music is on. Turn it off" : "Game music is off. Turn it on"} data-mm-music={on ? "on" : "off"} onClick={() => { resumeAudio(); setGameMusicOn(!on); }}>
      <svg {...SVG}><path d="M9 18V6l11-2.2V16" /><circle cx="6.4" cy="18" r="2.6" /><circle cx="17.4" cy="16" r="2.6" />{!on && <path d="M3.5 3.5l17 17" />}</svg>
      <span>{on ? "Music on" : "Music off"}</span>
    </button>
  );
}

function BallMark() {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/star/loading/ball.webp" alt="" width={36} height={36} draggable={false} />;
}

const SVG = { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.9, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
function TileIcon({ id }: { id: MenuItem }) {
  if (id === "load") return <svg {...SVG}><path d="M3.5 7.5h6l2 2.5h9v8.5a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5z" /></svg>;
  if (id === "new") return <svg {...SVG}><path d="M12 5v14M5 12h14" /></svg>;
  return <svg {...SVG}><circle cx="12" cy="12" r="3.2" /><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7" /></svg>;
}
