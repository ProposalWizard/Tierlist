"use client";

/**
 * YOUR GOAL CELEBRATION, CLOSE UP (docs/celebrations/PLAN.md). After your goal the picture cuts to the corner: you
 * run, you celebrate in front of the fans, your team-mates arrive; then back to the match. The scene is data
 * (lib/star/cutscene/celebrations); this puts it on the screen with the score, the sounds and "Tap to skip".
 *
 *   <CelebrationScene id="long-slide" ground={{ capacity: 42000, mood: "floodlit-night", end: "home" }}
 *     you={{ name, number, club, shirt, trim }} board={{ home, away, score, minute }} onDone={(how) => …} />
 *
 * It must never hold the player up. A tap ends it from its first frame. A match mounts it early with `held` (built,
 * standing still, not seen) and takes that off the moment the ball is in; if it is not built by then, the match
 * plays today's view from above instead. How you look is set beforehand with setToonYou, as everywhere.
 *
 * Only on /star-celebrations-dev until Harry says yes (RUL-UI-002).
 */
import { useEffect, useRef, useState } from "react";
import type { Director } from "@/lib/star/cutscene/director";
import { celebrationScene, type CelebrationGround, type CelebrationId } from "@/lib/star/cutscene/celebrations";
import { cutsceneSoundFor } from "@/lib/star/cutscene/sounds";
import { holdMusic } from "@/lib/star/gameMusic";
import { sfxOn, sfxUrl } from "@/lib/star/sfx";

export interface CelebrationYou { name: string; number: number; club: string; shirt: string; trim: string }
export interface BoardTeam { name: string; shirt: string; trim: string }
export interface CelebrationBoard { home: BoardTeam; away: BoardTeam; score: [number, number]; minute: number }

export interface CelebrationSceneProps {
  id: CelebrationId;
  ground: CelebrationGround;
  you: CelebrationYou;
  board?: CelebrationBoard;
  /** Built and standing still on its first frame, silent; take it off to play. */
  held?: boolean;
  /** Start paused at this second (stills). */
  holdAt?: number;
  /** Show "Tap to skip" and end on a tap. */
  skippable?: boolean;
  /** Built, and how long that took on this device; null while it is being built (again). */
  onReady?: (ms: number | null) => void;
  onDone: (how: "end" | "skip" | "failed") => void;
}

/** The goal pop-up (MikeyPopup.tsx) is still up for the first moments; the small score comes in as it leaves. */
const SCORE_IN = 0.85;

export default function CelebrationScene({ id, ground, you, board, held, holdAt, skippable = true, onReady, onDone }: CelebrationSceneProps) {
  const holder = useRef<HTMLDivElement>(null);
  const bug = useRef<HTMLDivElement>(null);
  const dir = useRef<Director | null>(null);
  const playing = useRef(new Set<HTMLAudioElement>());
  const [status, setStatus] = useState<"building" | "ready" | "off">("building");
  const cb = useRef({ onReady, onDone }); cb.current = { onReady, onDone };
  const quiet = useRef(!!held); quiet.current = !!held;
  const key = JSON.stringify([id, ground, you]);

  const hush = () => { playing.current.forEach(fadeOut); playing.current.clear(); };

  useEffect(() => {
    const el = holder.current;
    if (!el) return;
    let dead = false;
    const w = window as unknown as { __styleReady?: boolean };
    setStatus("building"); w.__styleReady = false; cb.current.onReady?.(null);
    // a tick late, so React's test-mode double mount never builds two scenes
    const go = window.setTimeout(async () => {
      const t0 = performance.now();
      try {
        const [{ createDirector }, { toonYou }] = await Promise.all([import("@/lib/star/cutscene/director"), import("@/lib/star/style3d/toon/bodies")]);
        if (dead) return;
        const d = await createDirector(el, celebrationScene(id, ground), {
          career: { club: { name: you.club, shirt: you.shirt, trim: you.trim }, player: { name: you.name, number: you.number, skin: toonYou().skin, hair: toonYou().hair } },
          wallClock: true, holdAt: holdAt ?? 0,
          onOverlay: ({ t }) => {
            const k = Math.min(1, Math.max(0, (t - SCORE_IN) / 0.3));
            if (bug.current) bug.current.style.transform = `translateX(${(-115 * (1 - k) ** 3).toFixed(1)}%)`;
          },
          onSound: (cue, vol) => {
            const name = cutsceneSoundFor(cue);
            if (!name || quiet.current || !sfxOn()) return;
            try {
              const a = new Audio(sfxUrl(name));
              a.volume = Math.min(1, Math.max(0, vol));
              playing.current.add(a); a.onended = () => playing.current.delete(a);
              void a.play().catch(() => {});
            } catch { /* no sound */ }
          },
          onEnd: () => { if (!dead) cb.current.onDone("end"); },
        });
        if (dead) { d.dispose(); return; }
        dir.current = d;
        setStatus("ready"); w.__styleReady = true;
        cb.current.onReady?.(performance.now() - t0);
      } catch (e) {
        console.error("Celebration: could not build", e);
        if (!dead) { setStatus("off"); cb.current.onDone("failed"); }
      }
    }, 0);
    return () => { dead = true; clearTimeout(go); dir.current?.dispose(); dir.current = null; hush(); };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  // made ready: it draws its first frame (everything reaches the graphics card) and then nothing at all, until the goal is in
  useEffect(() => {
    const d = dir.current;
    if (status !== "ready" || !d || holdAt !== undefined) return;
    if (held) { hush(); d.frameSeek(0); } else d.play();
  }, [held, holdAt, status]);
  // the game's music steps aside while it is up
  useEffect(() => { if (held) return; holdMusic("celebration", true); return () => holdMusic("celebration", false); }, [held]);

  return (
    <div className="absolute inset-0 overflow-hidden" data-celebration-scene={status} style={held ? { visibility: "hidden", pointerEvents: "none" } : undefined}>
      <div ref={holder} className="absolute inset-0" />
      {board && <ScoreBug b={board} el={bug} />}
      {skippable && !held && (
        <button type="button" data-celebration-skip aria-label="Skip the celebration" className="absolute inset-0 z-10 cursor-pointer" onClick={() => cb.current.onDone("skip")}>
          <span className="pointer-events-none absolute left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-[12px] font-black text-white" style={{ bottom: "calc(14px + env(safe-area-inset-bottom))" }}>Tap to skip</span>
        </button>
      )}
    </div>
  );
}

/** The roar dies away over 0.4 s, never cut dead (a phone that will not take a volume just stops). */
function fadeOut(a: HTMLAudioElement) {
  const v = a.volume;
  let k = 0;
  const id = window.setInterval(() => { k += 0.125; a.volume = Math.max(0, v * (1 - k)); if (k >= 1) { clearInterval(id); a.pause(); } }, 50);
}

const FONT = "KibBroadcast"; // the goal pop-up's own TV letters (MikeyPopup.tsx)
const CSS = `@font-face { font-family: "${FONT}"; src: url("/star/banners/Oswald-Bold.woff2") format("woff2"); font-weight: 700; font-display: block; }`;

/** The small TV score, top left: both clubs in their colours, the score, the minute. Moved by the scene's own clock. */
function ScoreBug({ b, el }: { b: CelebrationBoard; el: React.RefObject<HTMLDivElement> }) {
  const team = (t: BoardTeam, right?: boolean) => (
    <div style={{ display: "flex", flexDirection: right ? "row-reverse" : "row", alignItems: "center", background: "#0d1526", color: "#f8fafc", minWidth: 0 }}>
      <span style={{ width: 6, alignSelf: "stretch", background: t.shirt, boxShadow: `inset ${right ? 2 : -2}px 0 0 ${t.trim}` }} />
      <span style={{ padding: "0 8px", fontSize: 14, letterSpacing: "0.04em", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "min(136px, 34vw)" }}>{t.name}</span>
    </div>
  );
  return (
    <div className="pointer-events-none absolute left-0 z-10 overflow-hidden" style={{ top: "calc(14px + env(safe-area-inset-top))", paddingLeft: 12 }}>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div ref={el} data-celebration-score style={{ display: "flex", height: 28, width: "max-content", borderTop: "2px solid #ffc21a", fontFamily: `"${FONT}", "Oswald", "Arial Narrow", Impact, sans-serif`, fontWeight: 700, textTransform: "uppercase", transform: "translateX(-115%)" }}>
        {team(b.home)}
        <div style={{ display: "grid", placeItems: "center", padding: "0 9px", fontSize: 16, color: "#0b1020", background: "linear-gradient(180deg,#ffffff,#dfe5ee)" }}>{b.score[0]}–{b.score[1]}</div>
        {team(b.away, true)}
        <div style={{ display: "grid", placeItems: "center", padding: "0 8px", fontSize: 13, color: "#ffc21a", background: "#060b18" }}>{b.minute}&apos;</div>
      </div>
    </div>
  );
}
