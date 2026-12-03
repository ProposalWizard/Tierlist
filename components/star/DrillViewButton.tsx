"use client";

/**
 * THE DRILLS' CAMERA BUTTON (Harry, 3 Dec 2026: "having some drills be fully first person, over the
 * shoulder, wider"). One small round button, top right under the top bar (where the walk-around places
 * keep their eye button, ViewToggle3D): a tap goes to the drill's next allowed view and says its name
 * for a moment. The views, their order and the remembered choice are lib/star/three3d/drillView.ts.
 *
 * `useDrillView(drillId, views)` gives a screen the view to open in and the setter that remembers it.
 * A drill with one allowed view shows no button.
 */
import type React from "react";
import { useEffect, useRef, useState } from "react";
import { DRILL_VIEW_LABEL, loadDrillView, nextDrillView, saveDrillView, validDrillView, type DrillView, type DrillViews } from "@/lib/star/three3d/drillView";

/** The view this drill opens in on this phone, and the change that remembers it. `?view=first|shoulder|wide` on a test page wins. */
export function useDrillView(drillId: string, views: DrillViews): [DrillView, (v: DrillView) => void] {
  const [view, setView] = useState<DrillView>(() => {
    if (typeof window === "undefined") return views.default;
    const q = new URLSearchParams(window.location.search).get("view");
    return q ? validDrillView(q, views) : loadDrillView(drillId, views);
  });
  const set = (v: DrillView) => { saveDrillView(drillId, v); setView(v); };
  return [view, set];
}

export default function DrillViewButton({ view, views, onChange, style }: { view: DrillView; views: DrillViews; onChange: (v: DrillView) => void; style?: React.CSSProperties }) {
  const [said, setSaid] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  if (views.allowed.length < 2) return null;
  const next = nextDrillView(view, views);
  const label = `Camera: ${DRILL_VIEW_LABEL[view]} (tap for ${DRILL_VIEW_LABEL[next].toLowerCase()})`;
  return (
    <div style={{ position: "absolute", top: "calc(max(12px, env(safe-area-inset-top)) + 46px)", right: 12, zIndex: 62, display: "flex", alignItems: "center", gap: 8, pointerEvents: "none", ...style }}>
      {said && (
        <div data-drill-view-name style={{ padding: "5px 10px", borderRadius: 999, background: "rgba(18,13,10,0.78)", color: "#f7f1e8", fontSize: 12, fontWeight: 800, whiteSpace: "nowrap" }}>{DRILL_VIEW_LABEL[view]}</div>
      )}
      <button
        type="button"
        onClick={() => { onChange(next); setSaid(true); window.clearTimeout(timer.current); timer.current = window.setTimeout(() => setSaid(false), 1400); }}
        onPointerDown={(e) => e.stopPropagation()}
        aria-label={label}
        title={label}
        data-drill-view={view}
        style={{
          width: 40, height: 40, borderRadius: 999, display: "grid", placeItems: "center", cursor: "pointer", padding: 0, pointerEvents: "auto",
          background: "rgba(18,13,10,0.62)", border: "1px solid rgba(255,230,200,0.14)", color: "#f7f1e8", backdropFilter: "blur(6px)", WebkitTapHighlightColor: "transparent",
        }}
      >
        {/* a camera; the dot inside says which view: low = your eyes, middle = shoulder, wide = a wider lens */}
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M3 8.5a2 2 0 0 1 2-2h2.2l1.4-2h6.8l1.4 2H19a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
          <circle cx="12" cy="12.6" r={view === "wide" ? 4.2 : view === "first" ? 1.6 : 3} fill={view === "first" ? "currentColor" : "none"} />
        </svg>
      </button>
    </div>
  );
}
