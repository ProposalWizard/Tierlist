"use client";

/**
 * THE LEADERBOARD SCREEN: the best retired careers of everyone who joined it
 * (lib/star/legendBoard.ts). Opened from the Hall of Fame. Tap a career to
 * see it beside one of yours. `LegendBoardList` has no network, so a test
 * page can show it.
 */
import { useEffect, useState } from "react";
import { fetchBoard, leaveBoard, type BoardAnswer, type BoardRow } from "@/lib/star/legendBoard";
import type { HallEntry } from "@/lib/star/hallOfFame";
import { CLUB_SHORT_NAMES } from "@/lib/star/clubs";
import { kitsOf } from "@/lib/star/kits";
import { askConfirm } from "@/lib/star/askConfirm";
import ClubBadge from "./ClubBadge";
import { CompareFlow } from "./LegendShare";
import { ScreenShell, BottomBar, BarButton } from "./ui";

const GOLD = "#fbbf24";
const short = (club: string) => CLUB_SHORT_NAMES[club] ?? club.replace(/\s+(FC|AFC)$/i, "");

export default function LegendBoard({ mine, onBack }: { mine: HallEntry[]; onBack: () => void }) {
  const [got, setGot] = useState<BoardAnswer | null>(null);
  const [against, setAgainst] = useState<BoardRow | null>(null);
  const load = () => { void fetchBoard().then(setGot); };
  useEffect(load, []);
  if (against) {
    return <CompareFlow mine={mine} initialCode={against.code} theirTag={`No. ${against.rank}`} onClose={() => { setAgainst(null); window.scrollTo({ top: 0 }); }} />;
  }
  return (
    <LegendBoardList
      got={got}
      onBack={onBack}
      onOpen={(r) => { setAgainst(r); window.scrollTo({ top: 0 }); }}
      onLeave={() => { void askConfirm("Take your career off the leaderboard?", "Take it off").then(async (ok) => { if (ok && await leaveBoard()) load(); }); }}
    />
  );
}

export function LegendBoardList({ got, onBack, onOpen, onLeave }: {
  got: BoardAnswer | null; onBack: () => void; onOpen: (r: BoardRow) => void; onLeave?: () => void;
}) {
  const rows = got?.ok ? got.rows : [];
  const mine = got?.ok ? got.mine : null;
  const say = got === null ? "Fetching the leaderboard…"
    : !got.ok ? (got.why === "not-set-up" ? "The leaderboard isn't switched on yet." : "Couldn't reach the leaderboard. Try again later.")
    : rows.length === 0 ? "Nobody is on it yet. Retire a career, open it in the Hall of Fame, tap Share link, then Join the leaderboard."
    : null;
  return (
    <ScreenShell glow={GOLD} title="" bare tone="calm" bottomBar={(
      <BottomBar>
        <BarButton icon="‹" label="Hall of Fame" onClick={onBack} />
        {mine && onLeave && <BarButton icon="✕" label="Leave" onClick={onLeave} />}
      </BottomBar>
    )}>
      <div data-legend-board>
        <h1 className="mt-4 text-[38px] uppercase leading-none text-white">Leaderboard</h1>
        <div className="mt-1 text-[12.5px] font-bold text-white/75">The best retired careers. Tap one to put yours beside it.</div>
        {say && <div className="mt-4 px-4 py-6 text-center text-[13px] font-bold leading-snug text-white/80" style={{ background: "rgba(0,0,0,.5)" }} data-board-say>{say}</div>}
        {rows.length > 0 && (
          <div className="mt-3" style={{ background: "rgba(6,10,18,.72)", borderTop: `3px solid ${GOLD}` }}>
            {rows.map((r) => <Line key={r.code} r={r} onOpen={() => onOpen(r)} />)}
          </div>
        )}
        {mine && !rows.some((r) => r.mine) && (
          <div className="mt-2" style={{ background: "rgba(6,10,18,.72)" }}><Line r={mine} onOpen={() => onOpen(mine)} /></div>
        )}
        <div className="h-4" />
      </div>
    </ScreenShell>
  );
}

function Line({ r, onOpen }: { r: BoardRow; onOpen: () => void }) {
  const top = r.rank <= 3;
  return (
    <button onClick={onOpen} data-board-row={r.rank} className="kib-press flex w-full items-center gap-2.5 px-2.5 text-left"
      style={{ minHeight: top ? 64 : 52, borderBottom: "1px solid rgba(255,255,255,.09)", background: r.mine ? "rgba(34,197,94,.24)" : undefined, boxShadow: r.mine ? "inset 3px 0 0 #22c55e" : undefined }}>
      <span className={`sk-num shrink-0 text-center tabular-nums ${top ? "text-[26px]" : "text-[17px]"}`} style={{ width: 34, color: top ? GOLD : "rgba(255,255,255,.75)" }}>{r.rank}</span>
      <ClubBadge club={r.club} kit={kitsOf(r.club).home} size={top ? 38 : 30} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-bold leading-tight text-white">{r.name}{r.mine ? " (you)" : ""}</span>
        <span className="block truncate text-[11.5px] font-bold text-white/70">
          {short(r.club)} · {r.goals} goals{r.goldenBalls > 0 ? ` · ${r.goldenBalls} Golden Ball${r.goldenBalls > 1 ? "s" : ""}` : r.trophies > 0 ? ` · ${r.trophies} ${r.trophies === 1 ? "trophy" : "trophies"}` : ""}
        </span>
      </span>
      <span className="sk-num shrink-0 text-[22px] tabular-nums text-white">{r.score}</span>
    </button>
  );
}
