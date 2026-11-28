"use client";
/**
 * KEY ITEMS: your pocket (job S, 28 Nov 2026). Every key item a story has given you (lib/star/life/keyItems.ts),
 * kept for good: its 3D look (lib/star/world3d/keyItems3d.ts), its name, one line on what it might be for (never
 * the answer), and where it stands: waiting, ready, or what it opened. A ready key that you use from the pocket
 * (the stopped watch) has a button; one that fits a place says where to take it; one a story uses just waits for
 * the story to find you. Opened from the People page and the life test page.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import type { CareerState } from "@/lib/star/types";
import { pocketOf, type PocketItem } from "@/lib/star/life/keyItems";
import { lifeWeek } from "@/lib/star/life/people";
import { clubSlug } from "@/lib/star/life/unlocks";
import "./life.css";

const STATE_WORD: Record<PocketItem["state"], string> = { waiting: "In your pocket", ready: "It fits something now", used: "Used" };
const STATE_COL: Record<PocketItem["state"], string> = { waiting: "rgba(255,255,255,.55)", ready: "#f5b942", used: "#86efac" };

function Item3D({ look, still }: { look: PocketItem["key"]["look"]; still?: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    let off: (() => void) | null = null, dead = false;
    const el = host.current;
    if (!el) return;
    import("@/lib/star/world3d/keyItems3d").then(({ startKeyItem3D }) => startKeyItem3D(el, look, { still })).then((d) => { if (dead) d(); else off = d; }).catch((e) => { console.warn("key item 3D:", e); if (!dead) setErr(true); });
    return () => { dead = true; off?.(); };
  }, [look, still]);
  return (
    <div ref={host} data-key-3d={look} style={{ position: "relative", width: "100%", height: 260, borderRadius: 16, overflow: "hidden", background: "#0c0e12" }}>
      {err && <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", color: "rgba(255,255,255,.6)", fontSize: 13 }}>No 3D on this phone</div>}
    </div>
  );
}

export default function KeyItemsPocket({ career, onUse, onGo, onClose, open: open0, still }: {
  career: CareerState;
  /** A ready key you use from the pocket (by: "pocket"): the page plays its moment and opens the place. */
  onUse?: (it: PocketItem) => void;
  /** A ready key that fits a place (by: "place"): take it there. */
  onGo?: (it: PocketItem) => void;
  onClose: () => void;
  /** Open on this key at once (stills). */
  open?: string;
  /** Stills: hold the 3D still. */
  still?: boolean;
}) {
  const items = useMemo(() => pocketOf(career.life, lifeWeek(career), clubSlug(career.player.club)), [career]);
  const [open, setOpen] = useState<string | null>(open0 ?? null);
  const it = items.find((x) => x.key.id === open) ?? items[0] ?? null;
  return (
    <div className="lw" data-key-pocket style={{ position: "absolute", inset: 0, zIndex: 70, background: "#05070d", color: "#fff", overflowY: "auto" }}>
      <div style={{ padding: "14px 14px 24px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "auto 1fr auto", alignItems: "center", gap: 8 }}>
          <button type="button" data-pocket-back onClick={onClose} className="lw-kicker" style={{ height: 36, padding: "0 12px", borderRadius: 999, background: "rgba(255,255,255,.08)", color: "#fff" }}>‹ Back</button>
          <div className="lw-title" style={{ textAlign: "center" }}>Key items</div>
          <span style={{ width: 60 }} />
        </div>
        {!it && <div className="lw-card" style={{ marginTop: 14, padding: 16, fontSize: 14, color: "rgba(255,255,255,.7)" }}>Nothing yet. Some of the people you meet will trust you with something, and it will open something one day.</div>}
        {it && (
          <div data-key-detail={it.key.id} style={{ marginTop: 10 }}>
            <Item3D look={it.key.look} still={still} />
            <div style={{ marginTop: 12, fontSize: 10, fontWeight: 900, letterSpacing: ".14em", textTransform: "uppercase", color: STATE_COL[it.state] }}>{STATE_WORD[it.state]}</div>
            <div style={{ marginTop: 4, fontSize: 24, fontWeight: 900, lineHeight: 1.1 }}>{it.unlock.name}</div>
            <div style={{ marginTop: 8, fontSize: 15, fontWeight: 600, lineHeight: 1.4, color: "rgba(255,255,255,.88)" }}>{it.key.hint}</div>
            <div style={{ marginTop: 8, fontSize: 14, lineHeight: 1.4, color: "rgba(255,255,255,.62)", fontStyle: "italic" }}>{it.line}</div>
            {it.state === "ready" && it.key.by.kind === "pocket" && (
              <button type="button" data-key-use className="dd-main" style={{ marginTop: 14, width: "100%", height: 50, borderRadius: 14, fontWeight: 900, fontSize: 16 }} onClick={() => onUse?.(it)}>Wear it to the match</button>
            )}
            {it.state === "ready" && it.key.by.kind === "place" && (
              <button type="button" data-key-go className="dd-main" style={{ marginTop: 14, width: "100%", height: 50, borderRadius: 14, fontWeight: 900, fontSize: 16 }} onClick={() => onGo?.(it)}>Take it out to the garden</button>
            )}
          </div>
        )}
        {items.length > 0 && (
          <>
            <div className="lw-group" style={{ marginTop: 16 }}><span>In your pocket</span><span>{items.length}</span></div>
            <div className="lw-card overflow-hidden">
              {items.map((x) => (
                <button key={x.key.id} type="button" data-key-item={x.key.id} onClick={() => setOpen(x.key.id)} className="lw-row"
                  style={{ width: "100%", textAlign: "left", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, background: x.key.id === it?.key.id ? "rgba(255,255,255,.06)" : undefined }}>
                  <span style={{ fontSize: 15, fontWeight: 800 }}>{x.unlock.name}</span>
                  <span style={{ fontSize: 10, fontWeight: 900, letterSpacing: ".1em", textTransform: "uppercase", color: STATE_COL[x.state], whiteSpace: "nowrap" }}>{STATE_WORD[x.state]}</span>
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
