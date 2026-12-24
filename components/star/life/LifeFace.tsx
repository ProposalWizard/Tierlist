"use client";
/**
 * A face for anyone in the living world: a team-mate's and the manager's
 * drawn head (FacePic.tsx), and a drawn role tile for
 * family, staff, the agent and the press (they have no photos yet).
 */
import type { CareerState } from "@/lib/star/types";
import { personInfo, roleOf, type LifeRole } from "@/lib/star/life/people";
import FacePic, { SUIT } from "../FacePic";

const ROLE_ICON: Partial<Record<LifeRole, string>> = {
  agent: "💼", dad: "👨", mum: "👩", brother: "🧑", physio: "🩺", kitman: "👕", tabloid: "📰", broadsheet: "🗞️",
  groundsman: "🌱", canteen: "🍵", chairman: "🎩", coach: "📋", partner: "💛", sister: "👧", pal: "🧢", fan: "🧣", kidfan: "🪧",
  reporter: "✏️", neighbour: "🏡", rival: "⚔️", legend: "🏆", sponsor: "👟", referee: "🟨",
};
const ROLE_TONE: Partial<Record<LifeRole, string>> = {
  agent: "#0ea5e9", dad: "#f59e0b", mum: "#ec4899", brother: "#a855f7", physio: "#14b8a6", kitman: "#64748b", tabloid: "#ef4444", broadsheet: "#6366f1",
  groundsman: "#16a34a", canteen: "#d97706", chairman: "#334155", coach: "#0891b2", partner: "#e11d48", sister: "#c026d3", pal: "#7c3aed",
  fan: "#b91c1c", kidfan: "#f97316", reporter: "#4f46e5", neighbour: "#65a30d", rival: "#991b1b", legend: "#ca8a04", sponsor: "#0f766e", referee: "#facc15",
};

export default function LifeFace({ career, id, size = 40 }: { career: CareerState; id: string; size?: number }) {
  const role = roleOf(id);
  const style = { width: size, height: size };
  if (id.startsWith("oneoff:")) return <div className="lw-face" style={{ ...style, fontSize: size * 0.45, background: "#1f2937" }}>❔</div>;
  if (role === "teammate" || role === "manager") {
    const info = personInfo(career, id);
    return (
      <div className="lw-face" style={style}>
        {role === "teammate"
          ? <FacePic id={info?.player?.id ?? id} src={info?.player?.imageUrl} club={career.player.club} className="h-full w-full" />
          : <FacePic id={`manager:${info?.name ?? "gaffer"}`} kit={SUIT} className="h-full w-full" />}
      </div>
    );
  }
  const tone = ROLE_TONE[role] ?? "#475569";
  return (
    <div className="lw-face" style={{ ...style, fontSize: size * 0.48, background: `radial-gradient(circle at 35% 30%, ${tone}, ${tone}88)` }} aria-hidden>
      {ROLE_ICON[role] ?? "🙂"}
    </div>
  );
}
