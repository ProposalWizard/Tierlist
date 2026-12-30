"use client";

/**
 * HOW TO PLAY (card E6; Harry, 30 Dec 2026: "make it look better, more like the actual game looks"). Four steps, each a
 * short silent film of the real game. A phone shows one at a time, edge to edge: swipe, tap Next, or tap a bar. A wide
 * screen shows all four side by side. With less motion asked for, the still is shown. The trial still teaches by doing,
 * so this never grows into a tutorial. Films: public/star/menu/how/<id>.mp4 and .webp; film them again when the match,
 * the kick screen or Home changes its look.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import "./howToPlay.css";

/** The words match the game's own hints (CanvasMatch "Pull back from the ball, then let go", "Tap the part of the ball…"). */
export const HOW_TO_PLAY: { id: string; title: string; text: string; alt: string; wide?: string }[] = [
  { id: "aim", title: "Aim", text: "Pull back from the ball, then let go. Further back is a harder shot.", alt: "The match from above: a finger pulls back from the ball and an arrow grows towards goal" },
  { id: "strike", title: "Strike", text: "Tap the spot on the ball where your boot should hit it.", alt: "The ball up close: a tap low on one side, and it flies" },
  { id: "week", title: "Your week", text: "Train, then tap Play. Keep an eye on your energy.", alt: "Your player at home, the training screen, and the green Play button", wide: "week-wide" /* the whole phone screen, for the tall cards of a computer */ },
  { id: "goal", title: "The goal", text: "Win, move up to bigger clubs and lift the Golden Ball.", alt: "Your player lifts the Golden Ball" },
];
const LAST = HOW_TO_PLAY.length - 1;
const src = (id: string, ext: "mp4" | "webp") => `/star/menu/how/${id}.${ext}`;

function Film({ id, alt, on, still }: { id: string; alt: string; on: boolean; still: boolean }) {
  const v = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const el = v.current;
    if (!el) return;
    if (!on) { el.pause(); return; }
    el.currentTime = 0;
    el.play().catch(() => { /* low power mode: the still stays */ });
  }, [id, on, still]);
  if (still) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="hp-film" src={src(id, "webp")} alt={alt} />;
  }
  return <video ref={v} className="hp-film" src={src(id, "mp4")} poster={src(id, "webp")} aria-label={alt} muted loop playsInline preload={on ? "auto" : "metadata"} />;
}

export default function HowToPlay({ onClose }: { onClose: () => void }) {
  const [at, setAt] = useState(0);
  const [wide, setWide] = useState(false);
  const [still, setStill] = useState(false);
  useEffect(() => {
    const w = window.matchMedia("(min-width: 900px)"), m = window.matchMedia("(prefers-reduced-motion: reduce)");
    const set = () => { setWide(w.matches); setStill(m.matches); };
    set();
    w.addEventListener("change", set); m.addEventListener("change", set);
    return () => { w.removeEventListener("change", set); m.removeEventListener("change", set); };
  }, []);
  const go = useCallback((d: number) => setAt((n) => Math.min(LAST, Math.max(0, n + d))), []);
  useEffect(() => {
    if (wide) return;
    const key = (e: KeyboardEvent) => { if (e.key === "ArrowRight") go(1); else if (e.key === "ArrowLeft") go(-1); };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [go, wide]);
  const from = useRef<number | null>(null);
  const last = wide || at === LAST;

  return (
    <div className="hp-root" role="dialog" aria-modal aria-label="How to play" data-how-to-play data-hp-at={at}
      onPointerDown={(e) => { from.current = e.clientX; }}
      onPointerUp={(e) => { const d = from.current === null ? 0 : e.clientX - from.current; from.current = null; if (!wide && Math.abs(d) > 45) go(d < 0 ? 1 : -1); }}>
      <header className="hp-top">
        <h2 className="mm-display hp-title">How to play</h2>
        {!wide && <div className="hp-bars">
          {HOW_TO_PLAY.map((c, i) => <button key={c.id} type="button" aria-label={`${i + 1}. ${c.title}`} aria-current={i === at ? "step" : undefined} data-seen={i <= at ? "" : undefined} onClick={() => setAt(i)} />)}
        </div>}
      </header>
      <ol className="hp-list">
        {HOW_TO_PLAY.map((c, i) => (
          <li key={c.id} className="hp-step" data-hp-film={c.id} data-on={wide || i === at ? "" : undefined} aria-hidden={!wide && i !== at}>
            <Film id={(wide && c.wide) || c.id} alt={c.alt} on={wide || i === at} still={still} />
            <div className="hp-words"><b className="mm-display"><i aria-hidden>{i + 1}</i>{c.title}</b><span>{c.text}</span></div>
          </li>
        ))}
      </ol>
      <div className="hp-foot">
        {!wide && at > 0 && <button type="button" className="mm-display hp-back" onClick={() => go(-1)}>Back</button>}
        <button type="button" className="mm-display hp-ok" onClick={last ? onClose : () => go(1)} autoFocus>{last ? "Got it" : "Next"}</button>
        {!last && <button type="button" className="hp-skip" onClick={onClose}>Close</button>}
      </div>
    </div>
  );
}
