"use client";
/**
 * THE TALK SCREEN: every conversation in the game puts its words on the screen through this one component
 * (Harry, 25 Dec 2026). Career stories use it (components/star/life/Telltale.tsx) and so does the story mode.
 *
 * What the player sees
 *  - a phone held upright: a speech bubble by the speaker's head, its tail towards his mouth, short answers at the
 *    bottom. It follows him smoothly, never covers a face and never leaves the screen;
 *  - a computer or a phone on its side (and whenever `head` says nobody is in shot): a film subtitle at the bottom,
 *    his name in his colour, the answers in a column on the right.
 *
 * What happens, in order (the parent only hands over one line at a time)
 *  1. `line` comes in alone. Its words appear at once, in under half a second. A long line is cut into short pieces
 *     by itself (talkText.ts splitPages), one after the other.
 *  2. Each piece stays up for a slow reader (0.35 s + 0.28 s a word). A tap anywhere, Space or Enter goes on sooner.
 *  3. Then: with `answers`, they come in and it waits for one (`onAnswer`); without, `onAdvance` is called once and
 *     the parent hands over the next line. So give `answers` only with the last line before the player speaks.
 *  4. `clock` seconds run from the moment the answers are on the screen; at zero the last `silent` answer is picked
 *     with `timedOut` true. It stops while the page is in the background.
 *
 * Keys: 1 to 9 pick an answer, 0 says nothing, Space and Enter go on. A tap on the words while the answers are up
 * reads the line again. `hidden` (the place is still loading, a cut scene is on) hides the words and stops time.
 *
 * It fills its parent (`position: absolute; inset: 0`); the parent draws the place behind it. The camera should leave
 * the top fifth of an upright phone free for the bubble, and the bottom third free for the answers.
 *
 * The checker (scripts/talk/screen-check.mjs) reads the data-* names here: keep them.
 */
import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { bare, bubblePath, nameColour, placeBubble, readSeconds, splitPages, tightWidth, wrapLines, type BubbleSide, type HeadOnStage } from "./talkText";
import "./talkUi.css";

export interface TalkLine { id: string; who: string; name: string; text: string; you?: boolean; how?: "say" | "shout" | "quiet" | "narration" | "phone" }
export interface TalkAnswer { id: string; text: string; tone?: string; toneColor?: string; note?: string; locked?: string; silent?: boolean }
export interface TalkUIProps {
  line: TalkLine | null;
  /** Where the speaker's head is on the stage, in CSS px, asked every frame. null = off screen: use the subtitle.
   *  (`others`, optional: other faces in shot, so the bubble keeps off them too.) */
  head?: () => HeadOnStage | null;
  answers?: TalkAnswer[] | null;
  /** Seconds on the clock, or null. The last answer marked `silent` is picked when it runs out. */
  clock?: number | null;
  onAdvance: () => void;
  onAnswer: (id: string, timedOut: boolean) => void;
  /** Hidden while the scene loads or a cut scene plays. */
  hidden?: boolean;
  strip?: ReactNode;
  /** Optional: the end of the talk, in the answers' place once the last line has been read (what changed, Continue).
   *  Give it with that last line, in place of `answers`. A long one scrolls inside; mark the button that must always
   *  show with the class `tk-foot`. */
  panel?: ReactNode;
  /** Optional: told once a line when the answers (or the panel) come up. */
  onWaiting?: () => void;
}

/** The words' and answers' sizes for a stage this big (CSS px). */
export function talkSizes(w: number, h: number) {
  const upright = h > w * 1.15;
  const cl = (a: number, x: number, b: number) => Math.max(a, Math.min(b, x));
  if (upright) return { upright, line: cl(14.5, w * 0.0415, 20), answer: cl(13, w * 0.037, 17), bubble: Math.min(w * 0.72, 380), lines: 4, column: 0 };
  return { upright, line: cl(16, 8.6 + w * 0.0095, 28), answer: cl(13.5, 7 + w * 0.0068, 19), bubble: cl(330, w * 0.44, 760), lines: 2, column: cl(236, w * 0.3, 470) };
}

/** The most of the screen the answers may take. */
export const ANSWERS_SHARE = 0.3;
const FITS_UPRIGHT = [[1, 1, 1], [1, 0.94, 1], [2, 0.97, 1], [2, 0.92, 1], [2, 0.92, 0], [2, 0.86, 0], [2, 0.8, 0]] as const;
const FITS_WIDE = [[1, 1, 1], [1, 0.94, 1], [1, 0.94, 0], [1, 0.88, 0], [2, 0.86, 0]] as const;

type Stage = { w: number; h: number; font: string; top: number; bottom: number };

function useStage(ref: React.RefObject<HTMLDivElement>): Stage | null {
  const [s, set] = useState<Stage | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => {
      const cs = getComputedStyle(el), px = (n: string) => parseFloat(cs.getPropertyValue(n)) || 0;
      const n: Stage = { w: el.clientWidth, h: el.clientHeight, font: cs.fontFamily, top: px("padding-top"), bottom: px("padding-bottom") };
      set((o) => (o && o.w === n.w && o.h === n.h && o.font === n.font && o.top === n.top && o.bottom === n.bottom ? o : n));
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return s && s.w > 0 && s.h > 0 ? s : null;
}

function useStill(): boolean {
  const [r, set] = useState(false);
  useEffect(() => {
    const m = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!m) return;
    const on = () => set(m.matches);
    on();
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return r;
}

let ctx: CanvasRenderingContext2D | null = null;
/** Width of a word in this font (measured once each). */
function measurer(font: string): (s: string) => number {
  const seen = new Map<string, number>();
  return (s) => {
    let w = seen.get(s);
    if (w === undefined) {
      ctx ??= document.createElement("canvas").getContext("2d");
      if (ctx) { ctx.font = font; w = ctx.measureText(s).width; } else w = s.length * 8;
      seen.set(s, w);
    }
    return w;
  };
}

const typing = (t: EventTarget | null) => t instanceof HTMLInputElement || t instanceof HTMLSelectElement || t instanceof HTMLTextAreaElement;

export default function TalkUI({ line, head, answers, clock = null, onAdvance, onAnswer, hidden, strip, panel, onWaiting }: TalkUIProps) {
  const root = useRef<HTMLDivElement>(null);
  const stage = useStage(root);
  const still = useStill();
  const size = useMemo(() => talkSizes(stage?.w ?? 390, stage?.h ?? 844), [stage?.w, stage?.h]);
  const { upright } = size;
  const narr = line?.how === "narration";

  // ── the line, cut into pieces that can be read at a glance ──
  const weight = line?.how === "shout" ? 800 : 650;
  const words = line ? (narr ? line.text.trim() : bare(line.text)) : "";
  const fs = size.line * (line?.how === "shout" ? 1.1 : line?.how === "quiet" ? 0.94 : narr ? 0.92 : 1);
  const width = size.bubble - (upright ? 30 : 0);
  const measured = useMemo(() => {
    if (!stage) return null;
    const m = measurer(`${line?.how === "quiet" || narr ? "italic " : ""}${weight} ${fs}px ${stage.font}`);
    return { of: (s: string) => s.split(/\s+/).map(m), space: m("a b") - m("a") - m("b") };
  }, [stage, weight, fs, line?.how, narr]);
  const pages = useMemo(() => (measured ? splitPages(words, (s) => wrapLines(measured.of(s), measured.space, width - 2), size.lines) : []), [measured, words, width, size.lines]);

  const key = line?.id ?? "";
  const [at, setAt] = useState<{ key: string; page: number; read: boolean }>({ key: "", page: 0, read: false });
  const cur = at.key === key ? at : { key, page: 0, read: false };
  const page = Math.min(cur.page, Math.max(0, pages.length - 1));
  const text = pages[page] ?? "";
  const ready = !!stage && !hidden;
  const answering = ready && !!answers?.length && (cur.read || !line);
  const hasEnd = !answers?.length && !!panel;
  const ending = ready && hasEnd && (cur.read || !line);

  // ── going on ──
  const calls = useRef({ onAdvance, onAnswer, onWaiting }); calls.current = { onAdvance, onAnswer, onWaiting };
  const told = useRef("");
  const shownAt = useRef(0);
  const next = useCallback(() => {
    if (!line || !ready || cur.read) return;
    if (page < pages.length - 1) { setAt({ key, page: page + 1, read: false }); return; }
    setAt({ key, page, read: true });
  }, [line, ready, cur.read, page, pages.length, key]);
  // the line has been read and there is nothing to answer: the parent goes on (once a line)
  useEffect(() => {
    if (!line || !cur.read || hidden || answers?.length || hasEnd || told.current === key) return;
    told.current = key;
    calls.current.onAdvance();
  }, [line, cur.read, hidden, answers?.length, hasEnd, key]);
  useEffect(() => { if (answering || ending) calls.current.onWaiting?.(); }, [answering, ending, key]);
  useEffect(() => { shownAt.current = performance.now(); }, [key, page, ready]);
  // the reading time of this piece
  useEffect(() => {
    if (!line || !ready || cur.read || !pages.length) return;
    // (a test page may hold the words still: window.__talkHold)
    let id = 0;
    // (and window.__talkFast runs through them, for a test that only wants the end)
    const w = window as unknown as { __talkHold?: boolean; __talkFast?: boolean };
    const go = () => { if (w.__talkHold) id = window.setTimeout(go, 200); else next(); };
    id = window.setTimeout(go, w.__talkFast ? 40 : readSeconds(text) * 1000);
    return () => window.clearTimeout(id);
  }, [line, ready, cur.read, pages.length, text, next]);
  /** A tap or a key: not in the first moment, so the tap that chose the last answer cannot also skip this line. */
  const skip = useCallback(() => { if (performance.now() - shownAt.current > 220) next(); }, [next]);

  // ── the answers ──
  const spoken = useMemo(() => (answers ?? []).filter((a) => !a.silent), [answers]);
  const silent = useMemo(() => { const s = (answers ?? []).filter((a) => a.silent); return s[s.length - 1] ?? null; }, [answers]);
  const set = (answers ?? []).map((a) => a.id).join("|");
  const [chosen, setChosen] = useState<{ set: string; id: string } | null>(null);
  const picked = chosen && chosen.set === `${key}/${set}` ? chosen.id : null;
  const upAt = useRef(0);
  useEffect(() => { if (answering) upAt.current = performance.now(); }, [answering, set, key]);
  const pick = useCallback((id: string, timedOut: boolean) => {
    // (a tap meant to skip the line must not land on the answer that has just come up under the finger)
    if (!answering || picked || (!timedOut && performance.now() - upAt.current < 240)) return;
    setChosen({ set: `${key}/${set}`, id });
    calls.current.onAnswer(id, timedOut);
  }, [answering, picked, key, set]);

  useEffect(() => {
    if (!ready) return;
    const on = (e: KeyboardEvent) => {
      if (typing(e.target) || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      if (answering) {
        const n = Number(e.key);
        if (n >= 1 && n <= spoken.length && !spoken[n - 1].locked) { e.preventDefault(); pick(spoken[n - 1].id, false); }
        else if (e.key === "0" && silent) { e.preventDefault(); pick(silent.id, false); }
        else if (e.key === " " && !(e.target instanceof HTMLButtonElement)) e.preventDefault();
        return;
      }
      if (line && !ending && (e.key === " " || e.key === "Enter")) { e.preventDefault(); skip(); }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [ready, answering, ending, spoken, silent, pick, skip, line]);

  // the clock
  const bar = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!answering || picked || clock === null || !(clock > 0)) return;
    let raf = 0, last = performance.now(), left = clock;
    const tick = (now: number) => {
      left -= Math.min(0.1, (now - last) / 1000); last = now;
      const k = Math.max(0, left / clock), el = bar.current;
      if (el) { el.style.transform = `scaleX(${k})`; el.style.background = k > 0.4 ? "#ffffff" : k > 0.2 ? "#f5b942" : "#ff5a4d"; }
      if (left <= 0) { if (silent) pick(silent.id, true); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [answering, picked, clock, silent, pick]);

  // the answers' size: the first that keeps every one of them on the screen, in under a third of it
  const box = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const under = useRef<HTMLDivElement>(null);
  const answersText = (answers ?? []).map((a) => `${a.text}${a.note ?? ""}${a.locked ?? ""}`).join("|");
  // the panel at the end: how high it is (the words sit on top of it on an upright phone)
  const end = useRef<HTMLDivElement>(null);
  const [endH, setEndH] = useState(0);
  useLayoutEffect(() => {
    const el = end.current;
    if (!el || !stage || !ending) { setEndH(0); return; }
    const fit = () => {
      const over = top.current?.offsetHeight ?? 0, foot = upright ? 0 : (under.current?.offsetHeight ?? 0) + 10;
      el.style.bottom = upright ? "0px" : `${foot}px`;
      el.style.maxHeight = `${Math.round(upright ? stage.h * 0.44 : stage.h - over - foot - 12)}px`;
      setEndH(el.offsetHeight);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    if (under.current) ro.observe(under.current);
    return () => ro.disconnect();
  }, [ending, stage, upright]);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el || !stage || !answering) return;
    const over = top.current?.offsetHeight ?? 0, foot = upright ? 0 : (under.current?.offsetHeight ?? 0) + 10;
    const room = upright ? stage.h * ANSWERS_SHARE : stage.h - over - foot - 14;
    el.style.bottom = upright ? "0px" : `${foot}px`;
    for (const [cols, f, tag] of upright ? FITS_UPRIGHT : FITS_WIDE) {
      el.dataset.cols = String(cols); el.dataset.tags = String(tag); el.style.fontSize = `${size.answer * f}px`;
      if (el.offsetHeight <= room && (upright || (el.offsetHeight * el.offsetWidth) / (stage.w * stage.h) <= ANSWERS_SHARE)) break;
    }
  }, [answering, answersText, stage, upright, size.answer, text, clock]);

  // ── the bubble follows his head ──
  const [follow, setFollow] = useState<boolean | null>(null);
  const headRef = useRef(head); headRef.current = head;
  const bubble = useRef<HTMLDivElement>(null);
  const edge = useRef<SVGPathElement>(null), shade = useRef<SVGPathElement>(null);
  const wantsBubble = upright && !!line && !narr;
  const tight = useMemo(() => (measured && text ? tightWidth(measured.of(text), measured.space, width - 2, text.length > 22 ? 2 : 1).width + 3 : 0), [measured, text, width]);
  useEffect(() => {
    if (!wantsBubble || !stage || hidden) { setFollow(wantsBubble ? null : false); return; }
    let raf = 0, last = performance.now(), gone = 0, side: BubbleSide | null = null;
    let pos: { x: number; y: number } | null = null, tip: { x: number; y: number } | null = null, was: { x: number; y: number } | null = null;
    const place = (now: number) => {
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now;
      const h = headRef.current?.() ?? null;
      const seen = !!h && h.r > 5 && h.x > 0 && h.x < stage.w && h.y > 0 && h.y < stage.h;
      if (!seen) { gone += dt; if (gone > 0.2 || !pos) setFollow(false); return; }
      gone = 0;
      setFollow(true);
      const el = bubble.current;
      if (!el) return;
      const w = el.offsetWidth, hh = el.offsetHeight;
      if (!w || !hh) return;
      const roof = Math.max(stage.top, top.current?.offsetHeight ?? 0) + 12, floor = stage.h - Math.max(stage.h * ANSWERS_SHARE, end.current?.offsetHeight ?? 0) - 8;
      const p = placeBubble({ w, h: hh, head: h!, area: { x: 10, y: roof, w: stage.w - 20, h: Math.max(hh, floor - roof) }, prev: side });
      // a cut to another shot (his head jumps): the bubble is there at once, it does not slide across the screen
      const cut = !pos || !was || Math.hypot(h!.x - was.x, h!.y - was.y) > stage.w * 0.14 || p.side !== side;
      was = { x: h!.x, y: h!.y }; side = p.side;
      const k = cut || still ? 1 : 1 - Math.exp(-dt / 0.16), kt = cut || still ? 1 : 1 - Math.exp(-dt / 0.07);
      pos = pos && !cut ? { x: pos.x + (p.x - pos.x) * k, y: pos.y + (p.y - pos.y) * k } : { x: p.x, y: p.y };
      tip = tip && !cut ? { x: tip.x + (p.tip.x - tip.x) * kt, y: tip.y + (p.tip.y - tip.y) * kt } : { ...p.tip };
      el.style.transform = `translate3d(${pos.x.toFixed(1)}px, ${pos.y.toFixed(1)}px, 0)`;
      const d = bubblePath(w, hh, side, { x: tip.x - pos.x, y: tip.y - pos.y });
      edge.current?.setAttribute("d", d); shade.current?.setAttribute("d", d);
      el.dataset.side = side;
      el.style.opacity = "1";
    };
    const tick = (now: number) => { place(now); raf = requestAnimationFrame(tick); };
    place(performance.now());
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [wantsBubble, stage, hidden, still, follow, key]);

  // ── what is drawn ──
  const you = !!line?.you;
  const colour = line ? nameColour(line.who, you) : "#fff";
  const shown = line && ready && text ? text : "";
  const list = shown ? shown.split(/\s+/) : [];
  const step = still ? 0 : Math.min(28, 300 / Math.max(1, list.length));
  const again = (answering || ending) && pages.length > 1 ? () => setAt({ key, page: 0, read: false }) : undefined;
  const more = !answering && !ending && !!line;
  const wordsOf = (
    <p className="tk-words" key={`${key}/${page}`} aria-live="polite" style={{ "--tk-step": `${step}ms` } as CSSProperties}>
      {list.map((w, i) => <Fragment key={i}><span style={still ? undefined : ({ "--i": i } as CSSProperties)}>{w}</span>{i < list.length - 1 ? " " : ""}</Fragment>)}
    </p>
  );
  const dots = pages.length > 1 && <span className="tk-dots" aria-hidden>{pages.map((_, i) => <i key={i} className={i === page ? "on" : ""} />)}</span>;
  const inBubble = wantsBubble && follow !== false;

  return (
    <div ref={root} className="tk" data-talkui={line?.id ?? ""} data-layout={upright ? "upright" : "wide"} data-words={shown ? (inBubble ? "bubble" : narr ? "caption" : "subtitle") : "none"}
      data-phase={!ready ? "hidden" : answering ? "answers" : ending ? "end" : line ? "line" : "wait"} data-page={`${page + 1}/${Math.max(1, pages.length)}`} data-still={still ? 1 : 0} style={{ "--tk-line": `${size.line}px` } as CSSProperties}>
      {ready && line && !answering && !ending && <button type="button" className="tk-go" aria-label="Go on" tabIndex={-1} onClick={skip} data-talk-go />}
      <div ref={top} className="tk-strip" data-talk-strip>{strip}</div>

      {shown && inBubble && line && (
        <div ref={bubble} className={`tk-bubble ${you ? "you" : ""} ${line.how ?? "say"}`} data-talk-words data-talk-bubble onClick={again}
          style={{ width: tight + 30, fontSize: fs, fontWeight: weight, "--who": colour } as CSSProperties}>
          <svg aria-hidden className="tk-edge"><path ref={shade} className="s" /><path ref={edge} className="e" /></svg>
          <b className="tk-name">{line.how === "phone" && <span aria-hidden>📱 </span>}{line.name}</b>
          {wordsOf}
          {dots}{more && <i className="tk-more" aria-hidden />}
        </div>
      )}
      {!inBubble && (
        <div ref={under} className={`tk-under ${line?.how ?? "say"}`} style={{ bottom: upright && stage ? Math.max(stage.h * ANSWERS_SHARE, endH) + 6 : 0 }} data-show={shown ? 1 : 0}>
          {shown && line && (
            <div className="tk-sub" data-talk-words data-talk-subtitle onClick={again} style={{ maxWidth: upright ? undefined : size.bubble + 24, fontSize: fs, fontWeight: weight, "--who": colour } as CSSProperties}>
              {!narr && <b className="tk-name">{line.how === "phone" && <span aria-hidden>📱 </span>}{line.name}</b>}
              {wordsOf}
              {dots}
            </div>
          )}
        </div>
      )}

      {answering && (
        <div ref={box} className="tk-answers" role="group" aria-label="Your answers" data-talk-answers style={{ width: upright ? undefined : size.column }}>
          {clock !== null && clock > 0 && <div className="tk-clock" data-clock={clock} role="timer" aria-label="Time to answer"><i ref={bar} /></div>}
          {spoken.map((a, i) => (
            <button key={a.id} type="button" className="tk-answer" style={{ "--tone": a.toneColor ?? "#9fb3c8" } as CSSProperties} disabled={!!a.locked} onClick={() => pick(a.id, false)}
              data-choice={a.id} data-state={picked ? (picked === a.id ? "picked" : "other") : undefined}>
              <kbd>{i + 1}</kbd>
              <span className="w">{a.tone && <em>{a.tone}</em>}<span>{a.text}</span>{(a.note || a.locked) && <small>{a.locked ?? a.note}</small>}</span>
            </button>
          ))}
          {silent && (
            <button type="button" className="tk-answer quiet" onClick={() => pick(silent.id, false)} data-choice={silent.id} data-silent data-state={picked ? (picked === silent.id ? "picked" : "other") : undefined}>
              <kbd>0</kbd><span className="w"><span>{silent.text}</span></span>
            </button>
          )}
        </div>
      )}
      {ending && <div ref={end} className="tk-panel" data-talk-panel style={{ width: upright ? undefined : size.column }}>{panel}</div>}
    </div>
  );
}
