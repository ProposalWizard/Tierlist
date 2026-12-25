"use client";
/**
 * THE TALK SCREEN ON ITS OWN (components/star/talk/TalkUI.tsx), no 3D: a plain stage with a stand-in head that
 * drifts about, to judge the words at any screen size and to give the checker the worst cases in the story book.
 *
 * /star-talk3d-dev/ui?case=<name> (CASES below) · &still=1 the head stands still · &x=0.4&y=0.34&r=46 where it is
 *   · &off=1 nobody in shot. scripts/talk/screen-check.mjs reads window.__uiBench { head, log }.
 */
import { useEffect, useRef, useState } from "react";
import { pitchFont } from "@/components/star/ui/pitchFont";
import "@/components/star/ui/pitchLook.css";
import "@/components/star/ui/flat.css";
import TalkUI, { type TalkAnswer, type TalkLine } from "@/components/star/talk/TalkUI";

const C = { calm: "#35d0ba", honest: "#4aa8ff", fiery: "#ff5a4d", brave: "#3ddc84", lie: "#f5b942", kind: "#5eead4", cold: "#9fb3c8" };
const den = { who: "den", name: "Den" };
/** One of each kind of line, and lines and answers as long as the longest in the story book (measured over its 922 talk nodes). */
const CASES: Record<string, { lines: TalkLine[]; answers?: TalkAnswer[]; clock?: number }> = {
  short: { lines: [{ id: "a", ...den, text: "“You're late.”" }], answers: [
    { id: "1", text: "Traffic.", tone: "Lie", toneColor: C.lie }, { id: "2", text: "I overslept. Sorry, Den.", tone: "Honest", toneColor: C.honest }, { id: "s", text: "Say nothing", silent: true }] },
  long: { lines: [{ id: "a", ...den, text: "“Thirty-one years I've done the kit here. Thirty-one. I've had managers who couldn't name me, and owners who thought I was the bus driver. So when I tell you those boots won't last you to Saturday, I'd have a listen, son.”" }], answers: [
    { id: "1", text: "Then get me another pair, and I'll wear them until they fall apart.", tone: "Brave", toneColor: C.brave }, { id: "2", text: "Thirty-one years? You should be running the place, not washing it.", tone: "Kind", toneColor: C.kind },
    { id: "3", text: "They're my boots. I'll decide when they're finished, Den.", tone: "Fiery", toneColor: C.fiery }, { id: "s", text: "Say nothing", silent: true }] },
  answers4: { lines: [{ id: "a", ...den, text: "“The wages are late again, and the lads want one of us to say it to his face. So who's it going to be?”" }], answers: [
    { id: "1", text: "I'll go in now, on my own, and I won't come out without a date.", tone: "Brave", toneColor: C.brave }, { id: "2", text: "All of us, or none of us. He can't sack a whole dressing room.", tone: "Honest", toneColor: C.honest },
    { id: "3", text: "Give him until Friday. The man's never once let us down before.", tone: "Calm", toneColor: C.calm }, { id: "4", text: "It's not my fight. Some of us have games to win this week, lads.", tone: "Cold", toneColor: C.cold }], clock: 8 },
  answers6: { lines: [{ id: "a", ...den, text: "“Right. Where do you want it?”" }], answers: [
    { id: "1", text: "Top left. Every time.", tone: "Confident", toneColor: C.brave }, { id: "2", text: "Bottom right, along the floor.", tone: "Calm", toneColor: C.calm }, { id: "3", text: "Straight down the middle and pray.", tone: "Reckless", toneColor: "#fb923c" },
    { id: "4", text: "Wherever you're not looking.", tone: "Fiery", toneColor: C.fiery }, { id: "5", text: "Can we do this tomorrow?", tone: "Honest", toneColor: C.honest, locked: "Needs 20 energy" }, { id: "s", text: "Say nothing", silent: true }] },
  notes: { lines: [{ id: "a", ...den, text: "“Fifty quid for the raffle. It's for the little lad's operation.”" }], answers: [
    { id: "1", text: "Put me down for five hundred.", tone: "Kind", toneColor: C.kind, note: "Costs £500" }, { id: "2", text: "Here's fifty.", tone: "Calm", toneColor: C.calm, note: "Costs £50" }, { id: "3", text: "I'll put the boots in too.", tone: "Kind", toneColor: C.kind, locked: "Needs the signed boots" }, { id: "s", text: "Say nothing", silent: true }] },
  kinds: { lines: [
    { id: "n", who: "", name: "", text: "The corridor smells of liniment and wet grass. Den is folding shirts and does not look up.", how: "narration" },
    { id: "a", ...den, text: "“Shut the door.”", how: "quiet" }, { id: "b", ...den, text: "“I said SHUT THE DOOR!”", how: "shout" },
    { id: "y", who: "you", name: "You", text: "All right, all right. It's shut.", you: true }, { id: "p", who: "mum", name: "Mum", text: "Are you eating properly? You looked thin on the telly.", how: "phone" }],
    answers: [{ id: "1", text: "I'm eating fine, Mum.", tone: "Calm", toneColor: C.calm }, { id: "2", text: "The telly takes ten pounds off.", tone: "Lie", toneColor: C.lie }] },
};

export default function TalkUiBench() {
  const [q, setQ] = useState<URLSearchParams | null>(null);
  const [i, setI] = useState(0);
  const [said, setSaid] = useState("");
  const box = useRef<HTMLDivElement>(null), dot = useRef<HTMLDivElement>(null);
  const head = useRef<{ x: number; y: number; r: number } | null>(null);
  const log = useRef<string[]>([]);
  useEffect(() => setQ(new URLSearchParams(window.location.search)), []);
  const c = CASES[q?.get("case") ?? ""] ?? CASES.short;
  useEffect(() => {
    if (!q) return;
    const num = (k: string, d: number) => Number(q.get(k) ?? d) || d;
    let raf = 0;
    const t0 = performance.now();
    (window as unknown as { __uiBench?: unknown }).__uiBench = { head: () => head.current, log: log.current };
    const tick = (now: number) => {
      const el = box.current;
      if (el) {
        const W = el.clientWidth, H = el.clientHeight, wide = W > H, t = q.get("still") ? 0 : (now - t0) / 1000;
        const x = num("x", wide ? 0.42 : 0.44), y = num("y", wide ? 0.36 : 0.37), r = num("r", 0) || Math.min(W, H) * (wide ? 0.13 : 0.115);
        const h = q.get("off") ? null : { x: W * (c.lines[i]?.you ? 1 - x : x) + Math.sin(t * 0.7) * r * 0.5, y: H * y + Math.sin(t * 1.1) * r * 0.22, r };
        head.current = h;
        if (dot.current) dot.current.style.cssText = `position:absolute;border-radius:50%;background:radial-gradient(circle at 40% 38%,#e5b48f,#b97f58);${h ? `left:${h.x - h.r}px;top:${h.y - h.r}px;width:${h.r * 2}px;height:${h.r * 2}px` : "display:none"}`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [q, c, i]);
  const last = i >= c.lines.length - 1;
  return (
    <div ref={box} className={`star-root ${pitchFont.variable} star-look-pitch star-skin-glass`} style={{ position: "fixed", inset: 0, zIndex: 9999, overflow: "hidden", background: "linear-gradient(180deg, #8fb6d8 0%, #c9d8dc 34%, #6d8a5c 52%, #3f6b3a 100%)" }}>
      <div ref={dot} />
      {q && <TalkUI line={said ? null : c.lines[i] ?? null} head={() => head.current} answers={said || !last ? null : c.answers ?? null} clock={c.clock ?? null}
        onAdvance={() => { log.current.push("advance"); if (!last) setI(i + 1); }} onAnswer={(id, late) => { log.current.push(`${id}${late ? " (clock)" : ""}`); setSaid(id); }}
        strip={<div style={{ padding: "10px 12px 0", fontSize: 12, fontWeight: 700, textShadow: "0 1px 3px #000" }}>Den&apos;s hundred balls · 1 of 7</div>} />}
    </div>
  );
}
