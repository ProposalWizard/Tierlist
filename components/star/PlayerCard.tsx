"use client";

/**
 * YOUR PLAYER CARD — FIFA style (Harry, 22 Oct 2026: "we should be building a
 * 'card' with the players stats as we go"; picked: FIFA-style card).
 *
 * Overall, position, flag and badge down the left; your own 3D footballer,
 * head to waist, in your club kit (a still shot once from the Style A model,
 * Headshot3D frame "card"; the drawn head until it lands or with no WebGL;
 * photo faces are off, FACT-UI-015); name; the six skills. Colour by tier
 * (lib/star/playerCard.ts CARD_TIERS: bronze, silver, gold, special).
 *
 * Live: it reads the career, so it changes after every match and training.
 * A stat that went UP since this device last showed the card gets one green
 * "+2" flash (once; remembered in localStorage, so the next look is quiet).
 *
 * "Save image" draws the card onto a canvas, piece by piece where each sits
 * on screen (playerCardImage.ts), and saves it as a PNG. html2canvas was
 * tried first and moved the text; see that file.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { CareerState } from "@/lib/star/types";
import { CARD_STATS, CARD_STATS_SHOWN, cardData, cardGains, type CardStatKey, type CardTier } from "@/lib/star/playerCard";
import { kitsOf } from "@/lib/star/kits";
import { skinToneHex, shortDisplayName } from "@/lib/star/playerIdentity";
import ClubBadge from "./ClubBadge";
import NationFlag from "./NationFlag";
import DrawnHeadChip from "./DrawnHeadChip";
import Headshot3D from "./Headshot3D";
import { drawPlayerCardPng, FACE_MASK_CSS } from "./playerCardImage";

/** Each tier's paint: the card's gradient, its edge, its ink. */
const LOOK: Record<CardTier, { stops: [string, string, string]; edge: string; ink: string; soft: string; line: string }> = {
  bronze: { stops: ["#e0a878", "#b5794a", "#7c4a26"], edge: "#5a3417", ink: "#2e1a0b", soft: "rgba(46,26,11,.7)", line: "rgba(46,26,11,.28)" },
  silver: { stops: ["#f4f7fa", "#c3cbd3", "#8b959f"], edge: "#5f6973", ink: "#1b232b", soft: "rgba(27,35,43,.68)", line: "rgba(27,35,43,.24)" },
  gold: { stops: ["#fff1b0", "#f2c94c", "#b7861a"], edge: "#7a5608", ink: "#2f2200", soft: "rgba(47,34,0,.7)", line: "rgba(47,34,0,.26)" },
  special: { stops: ["#3b1d8f", "#1a0f45", "#0b4e6b"], edge: "#f5c84c", ink: "#fde68a", soft: "rgba(253,230,138,.78)", line: "rgba(253,230,138,.35)" },
};

export const TIER_NAME: Record<CardTier, string> = { bronze: "Bronze", silver: "Silver", gold: "Gold", special: "Special" };

const W = 216;
const H = 306;
/** The FUT shield: notched top corners, a point at the bottom. */
const SHIELD = `M 26 4 L ${W - 26} 4 Q ${W - 20} 18 ${W - 4} 22 L ${W - 4} ${H - 58} Q ${W - 6} ${H - 40} ${W - 34} ${H - 30} L ${W / 2 + 8} ${H - 6} Q ${W / 2} ${H - 2} ${W / 2 - 8} ${H - 6} L 34 ${H - 30} Q 6 ${H - 40} 4 ${H - 58} L 4 22 Q 20 18 26 4 Z`;

const seenKey = (c: CareerState) => `star-card-seen:${c.player.firstName}|${c.player.lastName}|${c.player.startYear}`;

function readSeen(key: string): Partial<Record<CardStatKey | "overall", number>> | null {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : null;
  } catch { return null; }
}
function writeSeen(key: string, v: Record<string, number>) {
  try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* private mode: no flash memory */ }
}

export default function PlayerCard({ career, saveButton = true, aside, scale = 1 }: {
  career: CareerState; saveButton?: boolean;
  /** Draw the card smaller (the Stats page: 0.93, Mikey 23 Oct 2026). */
  scale?: number;
  /** Beside the card, filling the gap to its right (the Stats tabs, Mikey 22 Oct 2026:
   *  "the card should be shown completely … whatever gap is left should be filled in
   *  with these tabs"). Save image then sits under it instead of on the card's corner. */
  aside?: ReactNode;
}) {
  const data = useMemo(() => cardData(career), [career]);
  const look = LOOK[data.tier];
  const kit = kitsOf(career.player.club).home;
  const nation = career.player.nationality || "England";
  const name = shortDisplayName(career.player).toUpperCase();
  const cardRef = useRef<HTMLDivElement>(null);
  const [gains, setGains] = useState<Partial<Record<CardStatKey | "overall", number>>>({});
  const [flashId, setFlashId] = useState(0);
  const [saving, setSaving] = useState(false);

  // Only while the card is on screen: the Stats page is mounted beside Home
  // (a swipe page), so a flash at mount would play where nobody sees it.
  const wrapRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof IntersectionObserver === "undefined") { setVisible(true); return; }
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting && e.intersectionRatio >= 0.5), { threshold: [0, 0.5, 1] });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // The flash: compare with what this device last showed, flash the rises once.
  const sig = JSON.stringify({ ...data.stats, overall: data.overall });
  useEffect(() => {
    if (!visible) return;
    const key = seenKey(career);
    const before = readSeen(key);
    const now = { ...data.stats, overall: data.overall };
    const g: Partial<Record<CardStatKey | "overall", number>> = cardGains(before, data.stats);
    if (before && typeof before.overall === "number" && data.overall > before.overall) g.overall = data.overall - before.overall;
    writeSeen(key, now);
    if (Object.keys(g).length === 0) return;
    setGains(g);
    setFlashId((n) => n + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig, visible]);
  // Each flash clears itself once it has played (kept apart from the check
  // above, so a re-run of that check can never leave a "+2" stuck on).
  useEffect(() => {
    if (flashId === 0) return;
    const t = window.setTimeout(() => setGains({}), 2300);
    return () => window.clearTimeout(t);
  }, [flashId]);

  const save = async () => {
    const el = cardRef.current;
    if (!el || saving) return;
    setSaving(true);
    try {
      const blob = await drawPlayerCardPng(el, 3);
      if (!blob) return;
      const file = `knowitball-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${data.overall}.png`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = file;
      document.body.appendChild(a); a.click(); a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    } catch (e) { console.warn("Save image failed", e); /* the card stays as it is */ } finally {
      setSaving(false);
    }
  };

  const half = (keys: typeof CARD_STATS) => (
    <div className="flex flex-col gap-[3px]">
      {keys.map((s) => {
        const up = gains[s.key];
        return (
          <div key={s.key} data-card-stat={s.key} className="relative flex items-baseline gap-1.5" title={s.name}>
            <span
              key={up ? `u${flashId}` : "n"}
              data-pc-text data-pc-color={look.ink}
              className={`w-[26px] text-right text-[19px] leading-none tabular-nums ${up ? "pc-flash" : ""}`}
              style={{ fontFamily: "var(--sk-display)", color: look.ink }}
            >{data.stats[s.key]}</span>
            <span data-pc-text className="text-[13px] font-bold leading-none tracking-wide" style={{ color: look.soft }}>{s.label}</span>
            {up ? <span key={`p${flashId}`} data-card-gain={s.key} className="pc-plus absolute -right-1 -top-1 text-[11px] font-black leading-none">+{up}</span> : null}
          </div>
        );
      })}
    </div>
  );

  return (
    <div ref={wrapRef} className={`relative flex py-1 ${aside ? "items-stretch gap-2" : "justify-center"}`} data-player-card={data.tier}>
      <style>{`
        @keyframes pcFlash { 0% { color: #16a34a; text-shadow: 0 0 10px rgba(34,197,94,.9); } 70% { color: #16a34a; text-shadow: 0 0 6px rgba(34,197,94,.6); } 100% { text-shadow: none; } }
        @keyframes pcPlus { 0% { opacity: 0; transform: translateY(4px); } 12% { opacity: 1; transform: translateY(0); } 75% { opacity: 1; } 100% { opacity: 0; transform: translateY(-4px); } }
        .pc-flash { animation: pcFlash 2s ease-out 1 both; }
        .pc-plus { color: #fff; background: #16a34a; padding: 2px 4px; border-radius: 4px; animation: pcPlus 2.1s ease-out 1 both; }
        @media (prefers-reduced-motion: reduce) { .pc-flash { animation: none; color: #16a34a !important; } .pc-plus { animation: none; } }
      `}</style>
      <div className="relative shrink-0" style={{ width: W * scale, height: H * scale }}>
      <div ref={cardRef} className="absolute left-0 top-0" style={{ width: W, height: H, transform: scale !== 1 ? `scale(${scale})` : undefined, transformOrigin: "0 0" }} aria-label={`${TIER_NAME[data.tier]} card, overall ${data.overall}`}>
        <svg data-pc-shape width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="absolute inset-0" aria-hidden>
          <defs>
            <linearGradient id={`pc-g-${data.tier}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor={look.stops[0]} />
              <stop offset="0.5" stopColor={look.stops[1]} />
              <stop offset="1" stopColor={look.stops[2]} />
            </linearGradient>
            <linearGradient id={`pc-s-${data.tier}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fff" stopOpacity={data.tier === "special" ? 0.18 : 0.5} />
              <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={SHIELD} fill={`url(#pc-g-${data.tier})`} stroke={look.edge} strokeWidth="3" />
          <path d={SHIELD} fill={`url(#pc-s-${data.tier})`} />
          {data.tier === "special" && (
            <g opacity="0.22" stroke="#67e8f9" strokeWidth="1.2" fill="none">
              <path d={`M 10 ${H * 0.62} L ${W - 10} ${H * 0.2}`} />
              <path d={`M 10 ${H * 0.72} L ${W - 10} ${H * 0.3}`} />
              <path d={`M 30 ${H * 0.8} L ${W - 10} ${H * 0.42}`} />
            </g>
          )}
          <path d={`M 26 ${H * 0.36 + 70} L ${W - 26} ${H * 0.36 + 70}`} stroke={look.line} strokeWidth="1" />
        </svg>

        {/* Left column: overall, position, flag, badge. */}
        <div className="absolute flex flex-col items-center" style={{ left: 22, top: 30, width: 50 }}>
          <span key={gains.overall ? `o${flashId}` : "o"} data-card-overall data-pc-text data-pc-color={look.ink} className={`text-[44px] leading-[0.9] tabular-nums ${gains.overall ? "pc-flash" : ""}`} style={{ fontFamily: "var(--sk-display)", color: look.ink }}>{data.overall}</span>
          <span data-pc-text className="mt-0.5 text-[15px] leading-none" style={{ fontFamily: "var(--sk-display)", color: look.ink }}>{data.position}</span>
          <span data-pc-rect className="my-1.5 block h-px w-8" style={{ background: look.line }} />
          <span data-pc-img className="block"><NationFlag nation={nation} width={28} rounded={2} /></span>
          <span data-pc-img className="mt-1.5 block"><ClubBadge club={career.player.club} kit={kit} size={28} /></span>
        </div>

        {/* The portrait: your own 3D footballer (the Style A man the shop and
            garden show: Settings → Your look, your club's home kit), head to
            waist, shot ONCE to a still and kept on the device
            (lib/star/headshot3d, frame "card"). Until it lands, or with no
            WebGL, the drawn head the match draws on you. */}
        {/* Soft edges so the shoulders melt into the card (FACE_FADE; the
            saved PNG cuts the same edges). */}
        <div
          data-pc-face
          className="absolute overflow-hidden"
          style={{ right: 12, top: 24, width: 132, height: 128, WebkitMaskImage: FACE_MASK_CSS, maskImage: FACE_MASK_CSS, WebkitMaskComposite: "source-in", maskComposite: "intersect" }}
        >
          <Headshot3D
            id="you" you frame="card" kit={kit} size={132} height={128}
            fallback={<DrawnHeadChip id="you" shirt={kit.shirt} shorts={kit.trim} trim={kit.trim} size={128} skin={skinToneHex(career.player.skinTone)} />}
          />
        </div>

        {/* Name. */}
        <div className="absolute left-0 right-0 text-center" style={{ top: 156 }}>
          <div data-pc-text className="mx-auto truncate px-6 text-[19px] leading-none tracking-wide" style={{ fontFamily: "var(--sk-display)", color: look.ink }}>{name}</div>
        </div>

        {/* The six (five while Aerial is hidden: CARD_STATS_SHOWN). */}
        <div className="absolute flex justify-center gap-5" style={{ left: 0, right: 0, top: 190 }}>
          {half(CARD_STATS_SHOWN.slice(0, 3))}
          <span data-pc-rect className="block w-px self-stretch" style={{ background: look.line }} />
          {half(CARD_STATS_SHOWN.slice(3))}
        </div>
      </div>
      </div>

      {aside ? (
        <div className="flex min-w-0 flex-1 flex-col gap-1.5" data-card-aside>
          {aside}
          {saveButton && (
            <button
              type="button"
              onClick={save}
              disabled={saving}
              data-card-save
              className="kib-press flex h-[30px] shrink-0 items-center justify-center gap-1.5 rounded-md text-[10px] font-black uppercase leading-none text-white"
              style={{ background: "rgba(var(--sk-flat-rgb),.75)", boxShadow: "inset 0 0 0 1px var(--sk-edge)" }}
              aria-label="Save image"
            >
              <span className="text-[14px] leading-none">⤓</span>
              <span>{saving ? "Saving" : "Save image"}</span>
            </button>
          )}
        </div>
      ) : saveButton && (
        <button
          type="button"
          onClick={save}
          disabled={saving}
          data-card-save
          className="kib-press absolute bottom-2 right-0 flex flex-col items-center gap-0.5 rounded-md px-2 py-1.5 text-[10px] font-black uppercase leading-none text-white"
          style={{ background: "rgba(var(--sk-flat-rgb),.75)", boxShadow: "inset 0 0 0 1px var(--sk-edge)" }}
          aria-label="Save image"
        >
          <span className="text-[16px] leading-none">⤓</span>
          <span>{saving ? "Saving" : "Save"}</span>
          <span>image</span>
        </button>
      )}
    </div>
  );
}
