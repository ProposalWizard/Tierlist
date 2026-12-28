"use client";
/**
 * SETTINGS → YOUR LOOK (Harry, 9 Oct 2026: "I like all 3 but is there no
 * customization?"). Your 3D player in Style A: a head (face and haircut), a
 * build, your skin tone and your hair colour. Saved on the career
 * (player.head3d, body3d, skinTone, hairColour); every 3D scene reads it
 * (lib/star/style3d/toon).
 *
 * Each head is one generated piece (face and haircut modelled together). A
 * different cut is the barber's job (lib/star/barber.ts), so card F7 put "You
 * today" at the top (your real 3D headshot, barber's cut and all) with the way
 * to the barber; after a cut the heads below change only your face.
 */
import type { CareerState } from "@/lib/star/types";
import { SKIN_TONES, HAIR_COLOURS, resolveSkinTone, type SkinTone, type HairColour } from "@/lib/star/playerIdentity";
import {
  TOON_BODIES, TOON_BODY_LABEL, yourToonBody, yourToonHead,
  type ToonBody, type ToonHead,
} from "@/lib/star/style3d/toon/bodies";
import { kitsOf } from "@/lib/star/kits";
import { hairNow } from "@/lib/star/barber";
import { yourLookLine } from "@/lib/star/yourLookLine";
import Headshot3D from "./Headshot3D";
import HeadPicker from "./HeadPicker";

export interface YourLook { body3d?: ToonBody; head3d?: ToonHead; skinTone?: SkinTone; hairColour?: HairColour }

/** A simple outline of each build (no picture needed: it's a scale). */
const BUILD_W: Record<ToonBody, number> = { c1: 14, c2: 20, c3: 16 };
const BUILD_H: Record<ToonBody, number> = { c1: 40, c2: 40, c3: 46 };

export default function YourLookPanel({ career, onChange, onBarber }: {
  career: CareerState;
  onChange: (look: YourLook) => void;
  /** Straight to the barber's chair, Back returns here. Absent: the barber is not open to you yet. */
  onBarber?: () => void;
}) {
  const player = career.player;
  const body = yourToonBody(player);
  const head = yourToonHead(player);
  const skin = resolveSkinTone(player.skinTone);
  const hair = player.hairColour ?? "brown";
  const kit = kitsOf(player.club ?? "", career.clubKits?.[player.club ?? ""]).home;
  const barbered = hairNow(career, head).cut !== "own";
  return (
    <div className="mt-2 space-y-3" data-your-look>
      <div className="flex items-center gap-3 rounded-xl bg-black/25 p-2.5" data-you-today>
        <Headshot3D id="you" you kit={kit} size={104} className="rounded-xl" style={{ backgroundColor: kit.shirt }} />
        <div className="min-w-0 flex-1">
          <div className="text-[15px] font-black leading-tight text-white">You today</div>
          <div className="mt-0.5 text-[12.5px] font-bold leading-snug text-white" data-you-line>{yourLookLine(career)}</div>
          {onBarber ? (
            <button type="button" data-open-barber onClick={onBarber} className="kib-press mt-2 min-h-[44px] w-full rounded-xl bg-emerald-500 px-3 text-[14px] font-black text-gray-950">
              New cut: the barber
            </button>
          ) : (
            <div className="mt-1.5 text-[12px] font-bold leading-snug text-white/85">Want a different cut? The barber opens after your first season.</div>
          )}
        </div>
      </div>
      <div>
        <div className="mb-1 text-[11px] font-black uppercase tracking-wider text-white/80">{barbered ? "Face (your cut stays)" : "Face and hair"}</div>
        <HeadPicker value={head} onPick={(h) => onChange({ head3d: h })} tone="settings" />
      </div>
      <div>
        <div className="mb-1 text-[11px] font-black uppercase tracking-wider text-white/80">Build</div>
        <div className="grid grid-cols-3 gap-2">
          {TOON_BODIES.map((b) => (
            <button
              key={b}
              type="button"
              data-body={b}
              onClick={() => onChange({ body3d: b })}
              className={`flex flex-col items-center rounded-xl border-2 p-2 ${b === body ? "border-white bg-white/15" : "border-white/15 bg-black/20"}`}
            >
              <svg width="40" height="50" viewBox="0 0 40 50" aria-hidden>
                <circle cx="20" cy={50 - BUILD_H[b] + 4} r="4" fill="white" />
                <rect x={20 - BUILD_W[b] / 2} y={50 - BUILD_H[b] + 10} width={BUILD_W[b]} height={BUILD_H[b] - 10} rx="4" fill="white" opacity="0.85" />
              </svg>
              <span className="mt-1 text-[11px] font-black text-white">{TOON_BODY_LABEL[b]}</span>
            </button>
          ))}
        </div>
      </div>
      <div>
        <div className="mb-1 text-[11px] font-black uppercase tracking-wider text-white/80">Skin</div>
        <div className="grid grid-cols-8 gap-1">
          {SKIN_TONES.map((t) => (
            <button key={t.id} type="button" aria-label={t.label} data-skin={t.id} onClick={() => onChange({ skinTone: t.id })}
              className="grid h-11 place-items-center">
              <span className={`h-9 w-9 max-w-full rounded-full border-2 ${t.id === skin ? "border-white" : "border-white/20"}`} style={{ background: t.hex }} />
            </button>
          ))}
        </div>
      </div>
      <div>
        <div className="mb-1 text-[11px] font-black uppercase tracking-wider text-white/80">Hair colour</div>
        <div className="grid grid-cols-4 gap-1.5">
          {HAIR_COLOURS.map((h) => (
            <button key={h.id} type="button" data-hair={h.id} onClick={() => onChange({ hairColour: h.id })}
              className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border-2 px-1 py-1 text-[12px] font-bold text-white ${h.id === hair ? "border-white bg-white/15" : "border-white/20"}`}>
              <span className="inline-block h-4 w-4 rounded-full" style={{ background: h.hex }} />{h.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
