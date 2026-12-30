/** The picture for a shared career's link, 1200 x 630 (X30). Drawn on the server by next/og: flex boxes and plain
 *  styles only. `null` facts = the game's own picture, for a code that is gone. No crests: they belong to the clubs. */
import type { LegendFacts } from "./legendFacts";

export const LEGEND_PICTURE = { width: 1200, height: 630 };
const GOLD = "#fbbf24";

export function legendPicture(f: LegendFacts | null, kit: { shirt: string; trim: string }, bg: string | null) {
  const nameSize = !f ? 92 : f.name.length > 24 ? 62 : f.name.length > 16 ? 80 : 100;
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "46px 60px 44px 86px", color: "#fff", fontFamily: "Inter", backgroundColor: "#0a1730", position: "relative" }}>
      {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
      {bg ? <img src={bg} width={1200} height={630} style={{ position: "absolute", left: 0, top: 0 }} /> : <div style={{ display: "flex" }} />}
      <div style={{ position: "absolute", left: 0, top: 0, width: 26, height: 630, display: "flex", backgroundColor: kit.shirt }} />
      <div style={{ position: "absolute", left: 26, top: 0, width: 8, height: 630, display: "flex", backgroundColor: kit.trim }} />
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 27, letterSpacing: 2 }}>
        <div style={{ display: "flex", color: GOLD }}>ROAD TO THE GOLDEN BALL</div>
        <div style={{ display: "flex", color: "rgba(255,255,255,.85)", letterSpacing: 0 }}>knowitball.co.uk</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        {f?.title ? <div style={{ display: "flex", fontSize: 32, color: "#fde68a", marginBottom: 8 }}>{f.title}</div> : <div style={{ display: "flex" }} />}
        <div style={{ display: "flex", fontSize: nameSize, lineHeight: 1.05, letterSpacing: -2 }}>{f ? f.name : "One career. Start to finish."}</div>
        <div style={{ display: "flex", fontSize: 32, color: "rgba(255,255,255,.88)", marginTop: 14 }}>{f ? f.line : "Play yours free in your browser."}</div>
      </div>
      <div style={{ display: "flex" }}>
        {(f?.numbers ?? []).map((n, i) => (
          <div key={n.label} style={{ display: "flex", flex: 1, flexDirection: "column", alignItems: "center", padding: "16px 0 18px", marginLeft: i ? 14 : 0, borderRadius: 20, backgroundColor: "rgba(12,28,52,.86)", border: "2px solid rgba(255,255,255,.22)" }}>
            <div style={{ display: "flex", fontSize: 66, lineHeight: 1.1, color: /Troph|Golden/.test(n.label) ? GOLD : "#fff" }}>{n.value}</div>
            <div style={{ display: "flex", fontSize: 25, color: "rgba(255,255,255,.85)" }}>{n.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
