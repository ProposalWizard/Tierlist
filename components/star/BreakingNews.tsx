"use client";

/**
 * BREAKING NEWS: its own full-screen page.
 *
 * Harry, 1 Oct 2026: "the breaking news should be its own page with the top
 * and bottom breaking news animated". 24 Dec 2026: "this page needs a complete
 * revamp" (it showed another man's face in a glowing ring on an empty page).
 *
 * Now it is a sports front cover: a floodlit ground, one huge word on
 * the stand, and YOU standing in front of it, the same player as on Home.
 * Under him the TV caption: crest, headline, one line. The strip along the
 * bottom is this week's real results. No glows, no scan-lines, no round
 * portrait. Taps count after 0.6 s so a stray one can't skip it.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Anton } from "next/font/google";
import ClubBadge from "./ClubBadge";
import PlayerAvatar from "./PlayerAvatar";
import OurTrophy from "./menu/OurTrophy";
import { homePlayerStill } from "./ToonHomePlayer";
import { kitsOf } from "@/lib/star/kits";
import { luminance } from "@/lib/star/heroFigure";
import { newsTicker, NEWS_WORD, type BreakingNews as News } from "@/lib/star/breakingNews";
import type { CareerState } from "@/lib/star/types";
import { sfx } from "@/lib/star/sfx";

const anton = Anton({ subsets: ["latin"], weight: "400", display: "swap" });

const CSS = `
@keyframes bn-wipe { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0 0 0 0); } }
@keyframes bn-up { from { transform: translateY(100%); } to { transform: translateY(0); } }
@keyframes bn-in { from { transform: translateX(28px); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
@keyframes bn-push { from { transform: scale(1.09); } to { transform: scale(1); } }
@keyframes bn-run { from { transform: translateX(0); } to { transform: translateX(-50%); } }
@media (prefers-reduced-motion: reduce) { .bn * { animation-duration: .01s !important; animation-delay: 0s !important; animation-iteration-count: 1 !important; } }
`;

/** Your player, the one on Home. He is already built there; until he is ready
 *  the space stays empty for a moment, and only a phone without 3D gets the
 *  game's drawn figure instead. */
function You({ career, height }: { career: CareerState; height: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<"wait" | "still" | "drawn">("wait");
  useEffect(() => {
    let tries = 0;
    const tick = () => {
      const out = ref.current;
      if (out && homePlayerStill(Math.round(height * Math.min(2, window.devicePixelRatio || 1)), (from, w, h) => { out.width = w; out.height = h; out.getContext("2d")?.drawImage(from, 0, 0); })) { setState("still"); return true; }
      if (++tries > 25) { setState("drawn"); return true; }
      return false;
    };
    if (tick()) return;
    const id = window.setInterval(() => { if (tick()) window.clearInterval(id); }, 200);
    return () => window.clearInterval(id);
  }, [height]);
  return (
    <div className="relative" data-news-you={state} style={{ height, animation: state === "wait" ? undefined : "bn-in .45s cubic-bezier(.2,.9,.25,1) both" }}>
      <canvas ref={ref} style={{ height, width: "auto", display: state === "drawn" ? "none" : "block", filter: "drop-shadow(0 10px 14px rgba(0,0,0,.45))" }} />
      {state === "drawn" && <PlayerAvatar career={career} width={height * 0.62} height={height} ball={false} />}
    </div>
  );
}

export default function BreakingNews({ news, career, onClose }: { news: News; career: CareerState; onClose: () => void }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => { const t = setTimeout(() => setArmed(true), 600); return () => clearTimeout(t); }, []);
  useEffect(() => { sfx("breaking-news"); }, []);
  const results = useMemo(() => newsTicker(career), [career]);
  // the picture's height: whatever is left above the caption
  const [room, setRoom] = useState(470);
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => { if (stage.current) setRoom(stage.current.clientHeight); }, []);
  if (typeof document === "undefined") return null;

  const club = news.club ?? career.player.club;
  const kit = kitsOf(club, career.clubKits?.[club]).home;
  const down = news.kind === "relegated" || news.kind === "caught"; // a bad day: the colour goes out of it
  // your club's colour, kept readable: a near-black or near-white shirt uses the trim
  const l = luminance(kit.shirt);
  const main = l < 0.09 || l > 0.9 ? kit.trim : kit.shirt;
  const slab = luminance(main) < 0.06 ? "#1b2230" : main;
  const ink = luminance(slab) > 0.45 ? "#0a0d12" : "#ffffff";
  const word = NEWS_WORD[news.kind].split(" ");
  const longest = Math.max(...word.map(w => w.length));

  return createPortal(
    <div
      className={`bn ${anton.className} fixed inset-0 z-[92] flex cursor-pointer select-none flex-col overflow-hidden bg-[#070b12] text-white`}
      onClick={() => armed && onClose()}
      role="button"
      aria-label="Continue"
      data-breaking-news={news.kind}
    >
      <style>{CSS}</style>

      {/* ── THE PICTURE ── */}
      <div ref={stage} className="relative min-h-0 flex-1 overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/star/stadium-domestic.webp" alt="" className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: "50% 100%", animation: "bn-push 6s ease-out both", filter: down ? "grayscale(1) brightness(.7)" : "brightness(1.15)" }} />
        {/* the big word, behind him, straight on the stand */}
        <div aria-hidden className="absolute inset-x-0 text-center uppercase" style={{ top: "calc(max(14px, env(safe-area-inset-top)) + 58px)", color: down ? "#9aa3af" : "#f4f6f8", fontSize: `min(${Math.min(34, 188 / longest).toFixed(1)}vw, ${Math.min(150, 820 / longest).toFixed(0)}px)`, lineHeight: 0.98, animation: "bn-wipe .5s .1s cubic-bezier(.7,0,.2,1) both" }}>
          {word.map((w) => <div key={w}>{w}</div>)}
        </div>
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-center" style={{ transform: `translateX(${news.trophy ? -6 : 44}px)` }}>
          <You career={career} height={Math.round(room * 0.8)} />
          {news.trophy && (
            <div className="-ml-[72px] mb-3" style={{ animation: "bn-in .45s .3s cubic-bezier(.2,.9,.25,1) both", filter: "drop-shadow(0 8px 10px rgba(0,0,0,.5))" }}>
              <OurTrophy name={news.trophy} height={Math.round(room * 0.26)} />
            </div>
          )}
        </div>
        {/* the channel's tag */}
        <div className="absolute left-0 flex text-[22px] uppercase leading-none" style={{ top: "max(14px, env(safe-area-inset-top))", animation: "bn-wipe .35s both" }}>
          <span className="bg-[#d3121f] py-2 pl-4 pr-3">Breaking</span>
          <span className="bg-white px-3 py-2 text-[#0a0d12]">News</span>
        </div>
      </div>

      {/* ── THE CAPTION ── */}
      <div className="relative z-10 flex shrink-0" style={{ background: "#0a0d12", animation: "bn-wipe .45s .3s cubic-bezier(.7,0,.2,1) both" }}>
        <div className="grid w-[86px] shrink-0 place-items-center" style={{ background: down ? "#4b5563" : slab }}>
          <ClubBadge club={club} kit={kit} size={56} />
        </div>
        <div className="min-w-0 flex-1 px-4 py-4">
          <div className="text-[30px] uppercase leading-[1.06]" style={{ textWrap: "balance" }}>{news.headline}</div>
          <p className="mt-2 font-sans text-[15px] font-semibold leading-snug text-white/90">{news.line}</p>
        </div>
      </div>

      {/* ── THE RESULTS STRIP ── */}
      <div className="relative z-10 shrink-0 overflow-hidden pb-[max(0px,env(safe-area-inset-bottom))]" style={{ background: down ? "#4b5563" : slab, color: down ? "#fff" : ink, animation: "bn-up .35s .5s both" }}>
        {results.length > 1 ? (
          <div className="flex w-max whitespace-nowrap py-2.5 font-sans text-[15px] font-bold tabular-nums" style={{ animation: `bn-run ${Math.max(16, results.length * 4)}s linear infinite` }}>
            {[0, 1].map(k => <span key={k} aria-hidden={k === 1}>{results.map((r, i) => <span key={i} className="px-4">{r}</span>)}</span>)}
          </div>
        ) : <div className="py-2.5 text-center font-sans text-[15px] font-bold">Tap to continue</div>}
      </div>
      {results.length > 1 && (
        <div className="relative z-10 shrink-0 bg-[#0a0d12] py-2 text-center font-sans text-[13px] font-semibold text-white/75">Tap to continue</div>
      )}
    </div>,
    document.body,
  );
}
