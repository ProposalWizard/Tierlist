"use client";

/**
 * THE STORY PLAYER — every story, playable start to finish (job Q, Harry 28 Nov 2026: "Is the stories
 * test page working well in a way where I can actually click on a story and play through every element?"
 * … "Make it SUPER EASY. We need to be able to play through every story and see every option").
 *
 * This page is only the grid: it reads a small list of the stories (public/star/stories/index.json, made by
 * scripts/life/story-index.mjs) and never imports the book. Tapping a story loads the player (Player.tsx:
 * the story engine, the book, the 3D) with next/dynamic, client only (Harry, 28 Nov 2026: the Vercel build
 * ran out of memory with the book in this page's bundle).
 *
 * Test hook for the headless run (scripts/life/story-play-all.mjs): window.__spOpen(id) opens a story;
 * the player then sets window.__sp.
 */
import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import PageGuide from "@/components/admin/PageGuide";
import { BroadcastPage } from "@/components/admin/broadcast/BroadcastPage";

const Player = dynamic(() => import("./Player"), {
  ssr: false,
  loading: () => <div style={{ position: "fixed", inset: 0, zIndex: 70, background: "#05070d", color: "rgba(255,255,255,.6)", display: "grid", placeItems: "center", fontWeight: 800 }}>Loading the story…</div>,
});

// the "on the map" preview: the drive's own map, loaded only when asked for
const MapPreview = dynamic(() => import("./MapPreview"), { ssr: false });

type Tier = "common" | "uncommon" | "rare" | "very-rare" | "legendary";
interface MapSpot { p: string | { id: string; name: string; icon: string; site: string }; n: string; k: "t" | "p"; l?: string }
interface Row { map?: MapSpot[]; id: string; title: string; line: string; tier: Tier; stage: string; club: string; shape: string; game: boolean; cut: boolean; phone: boolean; talk3d: boolean; ends: number; waiting: string | null; isNew: boolean }

const TIER_COLOUR: Record<Tier, string> = { common: "#94a3b8", uncommon: "#22c55e", rare: "#3b82f6", "very-rare": "#a855f7", legendary: "#f5c542" };
const TIER_WORD: Record<Tier, string> = { common: "Common", uncommon: "Uncommon", rare: "Rare", "very-rare": "Very rare", legendary: "Legendary" };
const STAGE_WORD: Record<string, string> = { "first-seasons": "First seasons", "breaking-through": "Breaking through", established: "Established", peak: "Peak", veteran: "Veteran", "last-seasons": "Last seasons", any: "Any time" };
const SEEN_KEY = "kib-stories-seen-v1";
const BROKEN_KEY = "kib-stories-broken-v1";
type Seen = Record<string, { e: string[] }>;
type Broken = Record<string, { where: string; why: string; red: boolean }>;
function readJson<T>(k: string, d: T): T { try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as T) : d; } catch { return d; } }

export default function StoriesPage() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState<string | null>(null);
  const [onMap, setOnMap] = useState<{ title: string; spot: MapSpot } | null>(null);
  const [q, setQ] = useState("");
  const [tier, setTier] = useState("");
  const [stage, setStage] = useState("");
  const [club, setClub] = useState("");
  const [shape, setShape] = useState("");
  const [flags, setFlags] = useState<Record<string, boolean>>({});
  const [seen, setSeen] = useState<Seen>({});
  const [broken, setBroken] = useState<Broken>({});
  useEffect(() => {
    fetch("/star/stories/index.json").then((r) => r.json()).then((d: { stories: Row[] }) => setRows(d.stories)).catch(() => setFailed(true));
  }, []);
  // what this phone has seen and what broke: read again each time a story closes
  useEffect(() => { if (!playing) { setSeen(readJson(SEEN_KEY, {})); setBroken(readJson(BROKEN_KEY, {})); } }, [playing]);
  useEffect(() => { (window as unknown as { __spOpen?: (id: string) => void }).__spOpen = (id: string) => setPlaying(id); }, []);

  const list = rows ?? [];
  const clubs = useMemo(() => Array.from(new Set(list.map((i) => i.club))).sort((a, b) => (a === "Any club" ? -1 : b === "Any club" ? 1 : a.localeCompare(b))), [list]);
  const shapes = useMemo(() => Array.from(new Set(list.map((i) => i.shape).filter(Boolean))).sort(), [list]);
  const newCount = list.filter((i) => i.isNew).length;
  const text = (i: Row) => `${i.title} ${i.line} ${i.id} ${i.club}`.toLowerCase();
  const shown = list.filter((i) => (!q || text(i).includes(q.toLowerCase())) && (!tier || i.tier === tier) && (!stage || i.stage === stage) && (!club || i.club === club)
    && (!shape || i.shape === shape) && (!flags.new || i.isNew) && (!flags.game || i.game) && (!flags.cut || i.cut) && (!flags.map || !!i.map?.length) && (!flags.broken || !!broken[i.id]) && (!flags.unseen || !(seen[i.id]?.e.length)));
  const endsSeen = list.reduce((a, i) => a + Math.min(i.ends, seen[i.id]?.e.length ?? 0), 0);
  const endsAll = list.reduce((a, i) => a + i.ends, 0);

  return (
    <>
      <BroadcastPage title="Stories" sub={rows ? `Tap a story to play it start to finish. ${list.length} stories · ${endsSeen} of ${endsAll} endings seen on this phone.` : failed ? "The story list did not load (public/star/stories/index.json)." : "Loading the stories…"} width={1240}>
        <style dangerouslySetInnerHTML={{ __html: GRID_CSS }} />
        <div className="sg-bar">
          <input className="sg-q" placeholder="Search stories" value={q} onChange={(e) => setQ(e.target.value)} data-search />
          <div className="sg-chips">
            <select value={tier} onChange={(e) => setTier(e.target.value)} data-filter="tier"><option value="">Every tier</option>{(Object.keys(TIER_WORD) as Tier[]).map((t) => <option key={t} value={t}>{TIER_WORD[t]}</option>)}</select>
            <select value={stage} onChange={(e) => setStage(e.target.value)} data-filter="stage"><option value="">Every stage</option>{Object.entries(STAGE_WORD).map(([k, w]) => <option key={k} value={k}>{w}</option>)}</select>
            <select value={club} onChange={(e) => setClub(e.target.value)} data-filter="club"><option value="">Every club</option>{clubs.map((c) => <option key={c} value={c}>{c}</option>)}</select>
            <select value={shape} onChange={(e) => setShape(e.target.value)} data-filter="shape"><option value="">{shapes.length ? "Every shape" : "Shapes: none yet"}</option>{shapes.map((s) => <option key={s} value={s}>{s}</option>)}</select>
            {([["new", `New tonight (${newCount})`], ["game", "Has a game"], ["cut", "Has a cut scene"], ["map", "On the map"], ["unseen", "No ending seen"], ["broken", "Broke"]] as [string, string][]).map(([k, w]) => (
              <button key={k} type="button" className="sg-pill" data-on={flags[k] ? 1 : 0} onClick={() => setFlags({ ...flags, [k]: !flags[k] })}>{w}</button>
            ))}
          </div>
          <div className="sg-count">{shown.length} shown</div>
        </div>
        <div className="sg-grid" data-story-grid>
          {shown.map((i) => {
            const got = Math.min(i.ends, seen[i.id]?.e.length ?? 0);
            const br = broken[i.id];
            return (
              <button key={i.id} type="button" className="sg-card" style={{ "--tier": TIER_COLOUR[i.tier] } as React.CSSProperties} onClick={() => setPlaying(i.id)} data-story={i.id}>
                <span className="t">{TIER_WORD[i.tier]}{i.isNew ? " · New" : ""}{i.waiting ? " · game not built" : ""}</span>
                <b>{i.title}</b>
                <span className="m">{i.club} · {STAGE_WORD[i.stage] ?? i.stage}</span>
                <span className="s">{i.line}</span>
                <span className="f">
                  <span className="ic">{i.game ? "⚽" : ""}{i.cut ? "🎬" : ""}{i.phone ? "📱" : ""}{i.talk3d ? "🧍" : ""}</span>
                  <span className={`e ${got === i.ends ? "all" : ""}`}>🏁 {got}/{i.ends}</span>
                </span>
                {i.map?.map((m, k) => (
                  <span key={k} role="button" tabIndex={0} className="mp" data-story-map={i.id} onClick={(e) => { e.stopPropagation(); setOnMap({ title: i.title, spot: m }); }}>
                    🗺 On the map{m.n ? `: ${m.n}` : ""} · {m.k === "t" ? "for a while" : "for good"}
                  </span>
                ))}
                {br && <span className={`dot ${br.red ? "red" : "amber"}`} title={`${br.where}: ${br.why}`} />}
              </button>
            );
          })}
        </div>
      </BroadcastPage>
      {playing && <Player startId={playing} onClose={() => setPlaying(null)} />}
      {onMap && !playing && <MapPreview title={onMap.title} spot={onMap.spot} onClose={() => setOnMap(null)} />}
      <PageGuide page="/star-stories-dev" corner={playing ? "top-right" : "bottom-right"} />
    </>
  );
}

const GRID_CSS = `
.sg-bar { display: flex; flex-direction: column; gap: 8px; margin-bottom: 12px; }
.sg-q { width: 100%; height: 42px; border-radius: 12px; padding: 0 14px; font-size: 15px; background: rgba(15,23,42,.9); color: #fff; border: 1px solid rgba(148,163,184,.3); }
.sg-chips { display: flex; gap: 6px; overflow-x: auto; padding-bottom: 2px; scrollbar-width: none; }
.sg-chips select, .sg-pill { flex: none; height: 32px; border-radius: 999px; padding: 0 12px; font-size: 12px; font-weight: 800; background: rgba(15,23,42,.9); color: #e2e8f0; border: 1px solid rgba(148,163,184,.3); }
.sg-pill[data-on="1"] { background: #f5c542; color: #111; border-color: #f5c542; }
.sg-count { font-size: 11px; color: rgba(226,232,240,.6); font-weight: 700; }
.sg-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 172px), 1fr)); gap: 10px; }
@media (max-width: 420px) { .sg-grid { grid-template-columns: 1fr 1fr; gap: 8px; } }
.sg-card { position: relative; text-align: left; display: flex; flex-direction: column; gap: 4px; padding: 10px 11px 9px 13px; border-radius: 14px; min-height: 150px;
  background: linear-gradient(180deg, rgba(23,32,52,.96), rgba(10,16,28,.96)); border: 1px solid rgba(148,163,184,.22); color: #e2e8f0; overflow: hidden; }
.sg-card::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 4px; background: var(--tier); }
.sg-card .t { font-size: 9px; font-weight: 900; letter-spacing: .12em; text-transform: uppercase; color: var(--tier); }
.sg-card b { font-size: 14.5px; line-height: 1.2; font-weight: 900; color: #fff; }
.sg-card .m { font-size: 10.5px; font-weight: 700; color: rgba(226,232,240,.65); }
.sg-card .s { font-size: 11.5px; line-height: 1.3; color: rgba(226,232,240,.82); display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.sg-card .f { margin-top: auto; display: flex; justify-content: space-between; align-items: center; font-size: 11px; }
.sg-card .e { font-weight: 900; color: rgba(226,232,240,.7); }
.sg-card .e.all { color: #4ade80; }
.sg-card .mp { margin-top: 6px; align-self: flex-start; font-size: 11px; font-weight: 800; color: #fde68a; background: rgba(250,204,21,.12); border: 1px solid rgba(250,204,21,.4); border-radius: 999px; padding: 4px 9px; text-align: left; }
.sg-card .dot { position: absolute; right: 8px; top: 8px; width: 10px; height: 10px; border-radius: 99px; }
.sg-card .dot.red { background: #ef4444; box-shadow: 0 0 8px #ef4444; }
.sg-card .dot.amber { background: #f59e0b; }
.sg-card:active { transform: scale(.98); }
`;
