"use client";
/**
 * Marketing → YouTube (Harry, 25 Dec 2026: "how do I LINK you to my youtube studio for you to look at analytics?"): the
 * connected channel, its latest 25 videos with three numbers each, and for an opened video the moment people stop watching.
 * "Copy for Claude" copies the same numbers as plain text, to paste into a chat. Everything comes from
 * /api/admin/publish/analytics, read when the page opens, a video is opened or Check now is pressed (no timer).
 * What each number means, and every message: lib/publish/analytics.ts.
 */
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Panel } from "@/components/admin/broadcast/BroadcastPage";
import { CLICK_RATE, OUR_CHANNEL, caution, clock, dayName, dropWords, full, isOlder, openingWords, percent, plus, short, sinceNumbers, type ChannelReport, type Problem, type Stats, type VideoReport, type VideoRow } from "@/lib/publish/analytics";
import { SPACES, SPACE_NAMES, isSpace, type Space } from "@/lib/publish/types";
import "./marketing.css";
import "./suite.css";

async function read<T>(space: Space, video?: string): Promise<T> {
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 45_000);
  try {
    const r = await fetch(`/api/admin/publish/analytics?space=${space}${video ? `&video=${video}` : ""}`, { cache: "no-store", signal: ctl.signal });
    const j = await r.json().catch(() => ({}));
    if (r.status === 403) throw new Error(space === "kib" ? "You are signed out. Sign in again with your admin account, then press Check now." : `These accounts are locked to their owner. For ${OUR_CHANNEL.kib!.name} press ${SPACE_NAMES.kib}.`);
    if (!r.ok) throw new Error(j.error || `Failed (${r.status}).`);
    return j as T;
  } catch (e) { throw new Error((e as Error).name === "AbortError" ? "That took too long to answer. Press Check now." : (e as Error).message); }
  finally { clearTimeout(timer); }
}

export default function YouTubePanel() {
  const [space, setSpaceRaw] = useState<Space>("kib");
  // The address (?space=…) is read once the page is on screen, so the server's page and the browser's first draw match.
  const [urlRead, setUrlRead] = useState(false);
  useEffect(() => { const sp = new URLSearchParams(window.location.search).get("space"); if (isSpace(sp)) setSpaceRaw(sp); setUrlRead(true); }, []);
  const [report, setReport] = useState<ChannelReport | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(true);
  const [open, setOpen] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  /** Videos already opened, so opening one again is instant. Emptied by Check now and by another set. */
  const seen = useRef(new Map<string, VideoReport>());
  const again = () => { seen.current.clear(); setRound((n) => n + 1); };
  const setSpace = (s: Space) => { seen.current.clear(); setSpaceRaw(s); setReport(null); setOpen(null); try { const u = new URL(window.location.href); u.searchParams.set("space", s); window.history.replaceState(null, "", u.toString()); } catch { /* ignore */ } };

  useEffect(() => {
    if (!urlRead) return; let here = true; setBusy(true); setErr(null);
    read<ChannelReport>(space).then((r) => { if (here) setReport(r); }, (e: Error) => { if (here) setErr(e.message); }).finally(() => { if (here) setBusy(false); });
    return () => { here = false; };
  }, [space, urlRead, round]);

  const c = report?.channel, month = report?.last28, videos = report?.videos ?? [];
  return (
    <div className="mk-up yt">
      <div className="mk-chips" role="tablist" aria-label="Which accounts">
        {SPACES.map((s) => <button key={s} className="bc-pill" role="tab" aria-pressed={space === s} onClick={() => setSpace(s)}>{SPACE_NAMES[s]}</button>)}
      </div>
      {err && <div className="mk-problems" role="alert"><p>{err}</p></div>}
      {report && <Problems list={report.problems} space={space} />}

      <Panel title={c?.name || "Channel"} note={c?.subscribers != null ? `${full(c.subscribers)} subscribers` : undefined}>
        {!report && !err && <p className="yt-say">Reading YouTube…</p>}
        {month && report?.dataTo && (
          <>
            <div className="yt-tiles">
              <div><b>{short(month.views)}</b><small>views</small></div>
              <div><b>{percent(month.avgPercent, true)}</b><small>watched</small></div>
              <div><b>{plus(month.subs, short)}</b><small>subscribers</small></div>
              <div><b>{short(month.minutes)}</b><small>minutes</small></div>
            </div>
            <p className="yt-say">28 days, counted up to {dayName(report.dataTo)}: {full(month.likes)} likes, {full(month.comments)} comments, {full(month.shares)} shares.</p>
          </>
        )}
        <div className="mk-chips">
          {report && <Copy text={report.text} label="Copy for Claude" main={!report.problems.some((p) => p.fix)} />}
          <button className="bc-btn" disabled={busy} onClick={again}>{busy ? "Checking…" : "↻ Check now"}</button>
        </div>
        <details className="mk-log"><summary>Thumbnail click rate is not here. Where to see it</summary>
          <p className="yt-say">{CLICK_RATE} <a href="https://studio.youtube.com" target="_blank" rel="noreferrer">Open YouTube Studio</a></p>
        </details>
      </Panel>

      {videos.length > 0 && (
        <Panel title={`Latest ${videos.length} videos`} note="each since it was posted">
          <div className="yt-list">
            {videos.map((v) => {
              const now = sinceNumbers(v), isOpen = open === v.id;
              return (
                <div key={v.id} className="yt-video">
                  <button className="yt-row" aria-expanded={isOpen} aria-controls={`yt-${v.id}`} onClick={() => setOpen(isOpen ? null : v.id)}>
                    <span className="yt-title"><b>{v.title}</b><small>{dayName(v.posted, true)}, {clock(v.seconds)} long</small></span>
                    <span><b>{short(now.views)}</b><small>views</small></span>
                    <span><b>{percent(now.avgPercent, true)}</b><small>watched</small></span>
                    <span><b>{plus(now.subs, short)}</b><small>subscribers</small></span>
                  </button>
                  <div id={`yt-${v.id}`} hidden={!isOpen}>{isOpen && <OneVideo key={`${space}-${round}`} space={space} v={v} seen={seen.current} />}</div>
                </div>
              );
            })}
          </div>
        </Panel>
      )}
    </div>
  );
}

/** What is wrong, in plain words, with the button that puts it right. */
function Problems({ list, space }: { list: Problem[]; space: Space }) {
  return (
    <>
      {list.map((p) => (
        <div key={p.code} className="mk-problems yt-problem" role="alert">
          <b>{p.title}</b><p>{p.text}</p>
          {p.fix && <a className="bc-btn" data-main="true" href={`/api/admin/publish/connect/youtube?space=${space}`}>{p.fix === "connect" ? "Connect YouTube" : "Reconnect YouTube"}</a>}
        </div>
      ))}
    </>
  );
}

/** Copies at once (the words came with the numbers). A browser that will not copy gets them in a box to copy by hand. */
function Copy({ text, label, main }: { text: string; label: string; main?: boolean }) {
  const [state, setState] = useState<"" | "copied" | "by hand">("");
  const copy = async () => { try { await navigator.clipboard.writeText(text); setState("copied"); setTimeout(() => setState(""), 2500); } catch { setState("by hand"); } };
  return (
    <>
      <button className="bc-btn" data-main={main ? "true" : undefined} onClick={copy}>{state === "copied" ? "Copied" : label}</button>
      {state === "by hand" && <label className="mk-field yt-byhand"><span>Your browser would not copy. Select this and copy it by hand.</span><textarea readOnly rows={8} value={text} onFocus={(e) => e.currentTarget.select()} /></label>}
    </>
  );
}

const ROWS: [string, (s: Stats) => string][] = [
  ["Views", (s) => full(s.views)], ["Watched on average", (s) => `${percent(s.avgPercent, true)}${s.avgSeconds != null ? ` (${clock(s.avgSeconds)})` : ""}`], ["Minutes watched", (s) => full(s.minutes)],
  ["Subscribers", (s) => plus(s.subs)], ["Likes", (s) => full(s.likes)], ["Comments", (s) => full(s.comments)], ["Shares", (s) => full(s.shares)],
];

/** One opened video: where people stop watching, all its numbers, and where its viewers came from. */
function OneVideo({ space, v, seen }: { space: Space; v: VideoRow; seen: Map<string, VideoReport> }) {
  const [r, setR] = useState<VideoReport | null>(seen.get(v.id) ?? null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    if (seen.has(v.id)) return; let here = true;
    read<VideoReport>(space, v.id).then((x) => { if (here) { seen.set(v.id, x); setR(x); } }, (e: Error) => { if (here) setErr(e.message); });
    return () => { here = false; };
  }, [space, v.id, seen]);
  if (err) return <p className="mk-empty yt-one">{err}</p>;
  if (!r) return <p className="mk-empty yt-one">Reading this video…</p>;
  const row = r.video ?? v, cols: [string, Stats][] = [["Since posted", sinceNumbers(row)], ...(isOlder(row, r.from28) && row.last28 ? [["28 days", row.last28] as [string, Stats]] : [])];
  return (
    <div className="yt-one">
      <Problems list={r.problems.filter((p) => p.code !== "wrong-channel")} space={space} />
      {r.points.length > 0 ? <Retention r={r} length={row.seconds} /> : !r.problems.length && <p className="mk-empty">No retention line yet. YouTube draws it 1 to 3 days after posting, once enough people have watched.</p>}
      <div className="yt-tables">
        <table>
          <thead><tr><td />{cols.map(([name]) => <th key={name} scope="col">{name}</th>)}</tr></thead>
          <tbody>{ROWS.map(([name, show]) => <tr key={name}><th scope="row">{name}</th>{cols.map(([col, s]) => <td key={col}>{show(s)}</td>)}</tr>)}</tbody>
        </table>
        {r.sources.length > 0 && (
          <table>
            <thead><tr><th scope="col">Where viewers came from</th><th scope="col">Share</th></tr></thead>
            <tbody>{r.sources.slice(0, 7).map((s) => <tr key={s.name}><th scope="row">{s.name}</th><td>{percent(s.share)}</td></tr>)}</tbody>
          </table>
        )}
      </div>
      <div className="mk-chips">
        <Copy text={r.text} label="Copy this video for Claude" />
        <a className="bc-btn" href={`https://youtu.be/${v.id}`} target="_blank" rel="noreferrer">Watch on YouTube</a>
      </div>
    </div>
  );
}

const STEPS = [5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600];

/** The retention line: who is still watching at each moment, the biggest drop marked. Slide along it to read any moment. */
function Retention({ r, length }: { r: VideoReport; length: number }) {
  const { points, drop, opening } = r, last = points.length - 1;
  const [at, setAt] = useState<number | null>(null);
  const top = Math.max(1, ...points.map((p) => p.watch));
  const x = (s: number) => (s / length) * 100, y = (w: number) => (1 - w / top) * 100;
  const mark = drop ? Math.max(0, points.findIndex((q) => q.seconds >= drop.from - 1e-6)) : 0, high = y(points[mark].watch);
  const path = (from: number, to: number) => points.filter((p) => p.seconds >= from - 1e-6 && p.seconds <= to + 1e-6).map((p, i) => `${i ? "L" : "M"}${x(p.seconds).toFixed(2)} ${y(p.watch).toFixed(2)}`).join("");
  // The marks: every half (every whole one when people loop it), and at most six round times.
  const every = (step: number, end: number) => Array.from({ length: Math.floor(end / step + 1e-6) + 1 }, (_, i) => i * step);
  const shares = every(top > 2 ? 1 : 0.5, top), times = every(STEPS.find((s) => length / s <= 5) ?? 7200, length);
  const line = path(0, length), p = at == null ? null : points[at];
  const point = (e: PointerEvent<HTMLDivElement>) => { const box = e.currentTarget.getBoundingClientRect(); setAt(Math.min(last, Math.max(0, Math.round(((e.clientX - box.left) / box.width) * points.length)))); };
  const key = (e: KeyboardEvent) => {
    const by = ({ ArrowLeft: -1, ArrowRight: 1, PageDown: -10, PageUp: 10 } as Record<string, number>)[e.key]; if (!by) return;
    e.preventDefault(); setAt((i) => Math.min(last, Math.max(0, (i ?? mark) + by)));
  };
  const tag = (s: number) => ({ left: `clamp(60px, ${x(s)}%, calc(100% - 60px))` });
  const words = p ? `${percent(p.watch)} watching at ${clock(p.seconds)}` : "";
  return (
    <div>
      <h3 className="yt-drop">{drop ? `Biggest drop at ${clock(drop.from)}: ${dropWords(drop)}` : "No single big drop after the start"}</h3>
      <div className="yt-plot" tabIndex={0} role="slider" aria-label="How many people are still watching at each moment" aria-valuemin={0} aria-valuemax={Math.round(length)} aria-valuenow={Math.round(p?.seconds ?? drop?.from ?? 0)}
        aria-valuetext={words || (drop ? `Biggest drop at ${clock(drop.from)}` : "No big drop")} onPointerMove={point} onPointerDown={point} onPointerLeave={(e) => { if (e.pointerType === "mouse") setAt(null); }} onKeyDown={key} onBlur={() => setAt(null)}>
        {shares.map((w) => <span key={w} className="yt-y" style={{ top: `${y(w)}%` }}>{percent(w)}</span>)}
        {times.map((s) => <span key={s} className="yt-x" style={{ left: `${x(s)}%` }}>{clock(s)}</span>)}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          {shares.map((w) => <path key={w} className="yt-grid" d={`M0 ${y(w)}H100`} />)}
          <path className="yt-under" d={`${line}L${x(points[last].seconds).toFixed(2)} 100L0 100Z`} />
          <path className="yt-line" d={line} />
          {drop && <path className="yt-line" data-drop d={path(drop.from, drop.to)} />}
        </svg>
        {drop && <><i className="yt-up" style={{ left: `${x(drop.from)}%`, height: `${high}%` }} /><i className="yt-dot" data-drop style={{ left: `${x(drop.from)}%`, top: `${high}%` }} /></>}
        {drop && !p && <span className="yt-tag" style={tag(drop.from)}><b>{clock(drop.from)}</b></span>}
        {p && <><i className="yt-up" style={{ left: `${x(p.seconds)}%`, height: "100%" }} /><i className="yt-dot" style={{ left: `${x(p.seconds)}%`, top: `${y(p.watch)}%` }} /><span className="yt-tag" style={tag(p.seconds)}><b>{percent(p.watch)}</b> at {clock(p.seconds)}</span></>}
      </div>
      <p className="yt-say">
        {[opening && openingWords(opening), r.versus != null && `It holds viewers better than ${Math.round(r.versus * 100)} in 100 YouTube videos of the same length.`, r.video && caution(r.video)].filter(Boolean).join(" ")}
      </p>
      <details className="mk-log"><summary>The line as numbers</summary>
        <div className="yt-tables yt-long"><table><thead><tr><th scope="col">Time</th><th scope="col">Still watching</th></tr></thead><tbody>{points.map((q) => <tr key={q.seconds}><th scope="row">{clock(q.seconds)}</th><td>{percent(q.watch)}</td></tr>)}</tbody></table></div>
      </details>
    </div>
  );
}
