"use client";

/** SETTINGS → OPENING (card B2): what plays when the game opens, and how to unlock the rest (lib/star/loading/openings.ts). */
import { OPENINGS, openingToPlay, openingUnlocked, pickOpening, useOpenings } from "@/lib/star/loading/openings";
import { sfx } from "@/lib/star/sfx";

export default function OpeningPicker() {
  const s = useOpenings();
  const playing = openingToPlay(s);
  return (
    <div className="space-y-2.5 py-2.5" role="radiogroup" aria-label="Opening" data-opening-picker>
      {OPENINGS.map((o) => {
        const open = openingUnlocked(s, o.id), on = playing === o.id;
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={on}
            disabled={!open}
            onClick={() => { if (!on) { pickOpening(o.id); sfx("ui-confirm"); } }}
            className="kib-press flex w-full items-center gap-3.5 rounded-2xl bg-white/[0.05] p-2.5 text-left disabled:cursor-default"
            style={{ boxShadow: on ? "inset 0 0 0 2px #34d399" : "inset 0 0 0 1px rgba(255,255,255,.16)" }}
            data-opening-card={o.id}
          >
            <span className="relative block h-[132px] w-[78px] shrink-0 overflow-hidden rounded-xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={o.still} alt="" loading="lazy" draggable={false} className="h-full w-full object-cover" style={open ? undefined : { filter: "grayscale(.7) brightness(.45)" }} />
              {!open && <LockMark />}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[18px] font-black leading-tight text-white">{o.name}</span>
              <span className="mt-1 block text-[13px] font-semibold leading-snug text-white">{open && o.won ? o.won : o.how}</span>
              <span
                className="mt-2.5 inline-block rounded-lg px-2.5 py-1.5 text-[12px] font-black"
                style={on ? { background: "#22c55e", color: "#052e16" } : open ? { background: "rgba(255,255,255,.18)", color: "#fff" } : { background: "rgba(0,0,0,.4)", color: "#fff" }}
              >
                {on ? "Playing now" : open ? "Use this one" : "Locked"}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

function LockMark() {
  return (
    <span className="absolute inset-0 grid place-items-center" aria-hidden>
      <svg width="34" height="34" viewBox="0 0 24 24" fill="none">
        <path d="M7.5 10.5V7.8a4.5 4.5 0 0 1 9 0v2.7" stroke="#fde68a" strokeWidth="2.2" strokeLinecap="round" />
        <rect x="4.6" y="10.2" width="14.8" height="10.6" rx="2.6" fill="#fbbf24" />
        <circle cx="12" cy="14.8" r="1.5" fill="#5b3a00" /><path d="M12 15.4v2.4" stroke="#5b3a00" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
    </span>
  );
}
