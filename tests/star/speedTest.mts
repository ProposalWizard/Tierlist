/**
 * THE SPEED TEST (Harry, 28 Nov 2026: "just play the game for say 10 mins and u save all findings
 * needed - maybe have a guided/non guided test"). The pure half, lib/star/speedTest.ts, and the terminal
 * read-back (scripts/perf-report.mts --session):
 *   1. frames per screen: the 1 ms histogram's fps, 1-in-20 and worst;
 *   2. hitches grouped into moments, slowest first, with what was tapped;
 *   3. the grade: each part's letter, the average, never more than one above the worst;
 *   4. the guided checklist ticks in any order, once;
 *   5. the event cap drops memory readings first, then the smallest hitches;
 *   6. a 10-minute session's summary, its words, and rows small enough for the table's checks;
 *   7. read back: events once each, the newest (final) summary wins, lists rebuilt from every event;
 *   8. the terminal report for a full test, an events-only test and a samples-only test;
 *   9. error messages kept safe (no emails, tokens, long numbers);
 *  10. the migration: idempotent, the new columns granted, the checks the rows must pass;
 *  11. cost: one frame's bookkeeping, measured.
 */
import { readFileSync } from "node:fs";
import {
  addEvent, addGap, eventChunks, goalsReached, grade, histPercentile, mergeSummary, moments, newScreen, newSession, newSpeedId,
  readSessionRows, rowSummary, safeMessage, screenAcc, screenLine, summarise, summaryText, momentWords,
  SPEED_TOUR, tourOver, tourPage, EVENTS_PER_ROW, HIST_LEN, MAX_EVENTS, SPEED_GOALS, type SpeedEvent, type SpeedSession,
} from "../../lib/star/speedTest";
import { sessionReport, latestIn, type Row } from "../../scripts/perf-report.mts";

const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };

// ── 1. frames per screen ──
{
  const a = newScreen("garden", "garden");
  for (let i = 0; i < 950; i++) addGap(a, 16.7);
  for (let i = 0; i < 40; i++) addGap(a, 33.4);
  for (let i = 0; i < 10; i++) addGap(a, 60);
  addGap(a, 240);
  addGap(a, -3); addGap(a, NaN);
  check(a.frames === 1001, `bad gaps ignored (${a.frames})`);
  check(a.hist.length === HIST_LEN && a.hist[HIST_LEN - 1] === 1, "a 240 ms gap lands in the last bucket");
  const l = screenLine(a);
  check(l.fps !== null && Math.abs(l.fps - 1001 / (a.ms / 1000)) < 0.11, `fps = frames / time (${l.fps})`);
  check(l.p95 === 34, `1 frame in 20 slower than 34 ms (${l.p95})`);
  check(l.worst === 240 && l.hitches === 1, "worst 240, one hitch");
  check(histPercentile([0, 0, 5], 50) === 3 && histPercentile([], 50) === 0, "percentile of a histogram");
}

// ── 2. moments ──
{
  const ev: SpeedEvent[] = [
    { k: "hitch", t: 10, ms: 120, screen: "garden", place: "garden", act: 'tapping "Garden"' },
    { k: "hitch", t: 10.8, ms: 410, screen: "garden", place: "garden" },
    { k: "hitch", t: 11.9, ms: 150, screen: "garden", place: "garden" },
    { k: "hitch", t: 14, ms: 900, screen: "shop-3d", place: "shop", loading: "shop" },
    { k: "hitch", t: 30, ms: 130, screen: "garden", place: "garden" },
  ];
  const m = moments(ev);
  check(m.length === 3, `three moments (${m.length})`);
  check(m[0].worstMs === 900 && m[0].loading === "shop", "slowest first, its loading screen kept");
  check(m[1].n === 3 && m[1].worstMs === 410 && m[1].totalMs === 680 && m[1].act === 'tapping "Garden"', "hitches 1.5 s apart on one screen are one moment, the tap kept");
  check(/0\.4 s freeze in the garden, after tapping "Garden" \(3 hitches/.test(momentWords(m[1])), `moment words: ${momentWords(m[1])}`);
}

// ── 3. the grade ──
{
  const a = grade({ fps: 59, momentsPerMin: 0.2, slowestLoadMs: 900 });
  check(a.letter === "A" && a.parts.every((p) => p.letter === "A"), "all A = A");
  const capped = grade({ fps: 60, momentsPerMin: 12, slowestLoadMs: 800 }); // A, E, A → avg B, capped at D
  check(capped.letter === "D", `one very bad part pulls it to one above it (${capped.letter})`);
  const mid = grade({ fps: 40, momentsPerMin: 3, slowestLoadMs: 4000 }); // C C C
  check(mid.letter === "C" && mid.word === "OK, some lag", `all C = C (${mid.letter})`);
  const noLoad = grade({ fps: 50, momentsPerMin: 1, slowestLoadMs: null });
  check(noLoad.parts.length === 2 && noLoad.letter === "B", `no loads: two parts (${noLoad.letter})`);
}

// ── 4a. the tour walks itself: every stop has a page, every quick goal a stop, about three minutes in all ──
{
  check(SPEED_TOUR.every((_x, i) => !!tourPage(i)) && tourPage(SPEED_TOUR.length) === null, "every stop has its page, and it ends");
  check(SPEED_GOALS.filter((g) => !g.more).every((g) => SPEED_TOUR.some((t) => t.ids.includes(g.id))), "every quick goal is on the tour");
  const all = SPEED_TOUR.reduce((n, x) => n + x.stay, 0);
  check(all >= 120 && all <= 170, `about three minutes with its loading (${all} s of play)`);
  check(!tourOver(1, 5, 9) && tourOver(1, SPEED_TOUR[1].stay, 30) && tourOver(1, 0, 40), "moves on when seen long enough, or when a page never comes");
}

// ── 4. the checklist ──
{
  const done: Record<string, "done" | "skipped"> = {};
  const w = (o: Partial<{ phase: string | null; nav: string | null; place: string | null }>) => ({ phase: null, nav: null, place: null, screen: "x", ...o });
  check(goalsReached(done, w({ place: "shop", phase: "shop-3d" }), { shots: 0, matchMs: 0 }).join() === "shop3d", "the 3D shop first, out of order");
  done.shop3d = "done";
  check(goalsReached(done, w({ place: "shop", phase: "shop-3d" }), { shots: 0, matchMs: 0 }).length === 0, "ticked once only");
  check(goalsReached(done, w({ phase: "match" }), { shots: 1, matchMs: 3000 }).join() === "chance", "a shot = a match chance");
  check(goalsReached(done, w({ phase: "shop-kib" }), { shots: 0, matchMs: 0 }).join() === "shop", "the flat shop");
  done.phone = "skipped";
  check(goalsReached(done, w({ phase: "media" }), { shots: 0, matchMs: 0 }).length === 0, "a skipped goal stays skipped");
  check(new Set(SPEED_GOALS.map((g) => g.id)).size === SPEED_GOALS.length && SPEED_GOALS.length <= 12, "12 goals at most, unique");
  check(SPEED_GOALS.filter((g) => !g.more).length === 7 && SPEED_GOALS.every((g, i) => g.more || (!!g.go && i < 7)), "seven for three minutes, first, each with its own Go button");
  const e0 = { shots: 0, matchMs: 0 };
  check(goalsReached(done, w({ place: "story" }), { ...e0, storyMs: 20_000 }).join() === "story", "20 s of story mode");
  check(goalsReached(done, w({ place: "match3d" }), { ...e0, matchMs: 8000, storyMatchMs: 8000 }).join() === "storymatch", "the story's own match is not the career's chance");
  check(goalsReached(done, w({ place: "talk" }), { ...e0, talkMs: 10_000 }).join() === "talk", "a talk, close up");
}

// ── 5. the cap ──
{
  const s = newSession("st-cap", "free", 0);
  addEvent(s, { k: "mem", t: 0, heapMB: 50, screen: "x" });
  for (let i = 0; i < MAX_EVENTS; i++) addEvent(s, { k: "hitch", t: i, ms: 101 + (i % 50), screen: "x", place: null });
  check(s.events.length === MAX_EVENTS && !s.events.some((e) => e.k === "mem") && s.droppedEvents === 1, "memory reading dropped first");
  const small = () => s.events.filter((e) => e.k === "hitch" && e.ms === 101).length;
  const before = small();
  addEvent(s, { k: "load", t: 1, section: "garden", ms: 2000, shown: true, screen: "x" });
  check(s.events.length === MAX_EVENTS && s.events.some((e) => e.k === "load") && small() === before - 1, "then the smallest hitch");
  for (let i = 0; i < 80; i++) screenAcc(s, `screen${i}`, null);
  check(Object.keys(s.screens).length <= 61 && !!s.screens["other|"], "at most 60 screens, then 'other'");
}

// ── 6. a 10-minute session ──
function tenMinutes(mode: "free" | "guided" = "free"): SpeedSession {
  const t0 = Date.UTC(2026, 10, 28, 14, 0);
  const s = newSession(newSpeedId(t0, 0.5), mode, t0);
  s.device = { device: "SM-G981B", os: "Android 13", browser: "Chrome 131", gpu: "Mali-G77", gpuClass: "mid", screen: "360x800", dpr: 3, memGB: 8, cores: 8, quality: "auto", build: "abc1234" };
  const places: [string, string | null, number, number][] = [["dashboard:home", null, 16.7, 120], ["garden", "garden", 22, 180], ["match", "match", 17, 200], ["shop-3d", "shop", 30, 100]];
  for (const [screen, place, gap, secs] of places) { const a = screenAcc(s, screen, place); for (let i = 0; i < (secs * 1000) / gap; i++) addGap(a, gap); }
  for (let i = 0; i < 25; i++) addEvent(s, { k: "hitch", t: 60 + i * 20, ms: 110 + i * 13, screen: i % 2 ? "garden" : "shop-3d", place: i % 2 ? "garden" : "shop", act: i % 3 ? 'tapping "Walk the 3D shop"' : undefined });
  addEvent(s, { k: "load", t: 125, section: "garden", ms: 3100, shown: true, screen: "dashboard" });
  addEvent(s, { k: "load", t: 420, section: "shop", ms: 1800, shown: true, screen: "shop-kib" });
  addEvent(s, { k: "jump", t: 125, from: "dashboard:home", to: "garden", ms: 3500, via: "Garden", settled: true });
  addEvent(s, { k: "rung", t: 200, from: 1, to: 2, tier: "medium", screen: "garden" });
  addEvent(s, { k: "err", t: 300, what: "console", msg: "Warning: x", screen: "match" });
  addEvent(s, { k: "err", t: 310, what: "console", msg: "Warning: x", screen: "match" });
  for (let i = 0; i < 20; i++) addEvent(s, { k: "mem", t: i * 30, heapMB: 80 + i, screen: "x" });
  if (mode === "guided") { s.goals.garden = "done"; s.goals.phone = "skipped"; }
  s.overheadMs = 1200;
  s.endedAt = t0 + 10 * 60_000; s.ended = "stop";
  return s;
}
const S = tenMinutes("guided");
const X = summarise(S, S.endedAt!);
{
  check(X.minutes === 10 && X.final && X.mode === "guided", "10 minutes, final, guided");
  check(X.screens[0].screen === "shop-3d" && X.screens[0].fps === 33.3, `slowest screen first (${X.screens[0].screen} ${X.screens[0].fps})`);
  check(X.counts.hitches === 25 && X.moments.length === 10 && X.moments[0].worstMs === 110 + 24 * 13, "every hitch counted, top 10 moments, slowest first");
  check(X.loads[0].section === "garden" && X.jumps[0].ms === 3500, "slowest load and jump first");
  check(X.errors.length === 1 && X.errors[0].n === 2, "the same error counted, not listed twice");
  check(!!X.heap && X.heap.start === 80 && X.heap.peak === 99, "memory start → peak");
  check(X.overhead.msPerMin === 120 && X.overhead.pct === 0.2, `the test's own cost (${X.overhead.msPerMin} ms/min, ${X.overhead.pct}%)`);
  check(!!X.goals && X.goals.find((g) => g.id === "garden")?.state === "done" && X.goals.find((g) => g.id === "phone")?.state === "skipped" && X.goals.find((g) => g.id === "shop")?.state === "open", "the checklist states");
  // 25 moments in 10 minutes = 2.5 a minute → C; fps ~44 → C; load 3.1 s → C
  check(X.grade.letter === "C", `grade (${X.grade.letter}: ${X.grade.parts.map((p) => p.letter).join("")})`);
  const txt = summaryText(X);
  for (const want of ["SPEED TEST st-", "GRADE C", "FIX FIRST (ranked):", "SLOWEST MOMENTS", "LOADING SCREENS", "JUMPS BETWEEN SCREENS", "SCREENS, slowest first", "QUALITY RUNG CHANGES (1)", "ERRORS (2)", "MEMORY", "CHECKLIST: ", "✓ Walk round the garden", "SM-G981B"]) {
    check(txt.includes(want), `the text has "${want}"`);
  }
  check(/1\. 0\.4 s freeze in the 3D shop|1\. 0\.4 s freeze in the garden/.test(txt) && txt.includes("3.1 s loading garden"), "FIX FIRST names the worst moment and the slow load");
  // rows small enough for the migration's checks
  const big = tenMinutes();
  for (let i = 0; i < MAX_EVENTS; i++) addEvent(big, { k: "hitch", t: i, ms: 150, screen: "a-long-screen-name-shop-lifestyle", place: "other3d", act: 'tapping "Walk the 3D shop now please"', loading: "garden" });
  for (let i = 0; i < 60; i++) screenAcc(big, `screen-${i}-with-a-long-name`, "garden");
  const chunks = eventChunks(big.events);
  check(chunks.every((c) => c.length <= EVENTS_PER_ROW) && chunks.reduce((n, c) => n + c.length, 0) === big.events.length, "events split 40 to a row, none lost");
  const worstChunk = Math.max(...chunks.map((c) => JSON.stringify(c).length));
  check(worstChunk < 12_000, `an events row under 12 KB (${worstChunk} bytes)`);
  const rs = JSON.stringify(rowSummary(summarise(big, big.endedAt!))).length;
  check(rs < 12_500, `a summary row under 12.5 KB (${rs} bytes)`);
}

// ── 7 + 8. read back, and the terminal ──
{
  const id = S.id;
  const base = { session_id: id, reason: "team", page: "/road-to-the-golden-ball", nav: null, place: null, loading: null, actions: [], source: "page", fps: null, worst_ms: null, draws: null, tris: null, pixel_ratio: null, px_cap: null, res_scale: null, quality_rung: null, quality_tier: null, gpu: null, gpu_class: null, device: "SM-G981B", browser: null, os: null, dpr: 3, app_version: "abc" };
  const at = (min: number) => new Date(S.startedAt + min * 60_000).toISOString();
  const early = summarise({ ...S, endedAt: null, ended: null }, S.startedAt + 2 * 60_000);
  const chunks = eventChunks(S.events);
  const rows: Row[] = [
    ...Array.from({ length: 12 }, (_, i) => ({ ...base, sampled_at: at(i * 0.5), screen: i < 6 ? "dashboard" : "garden", fps: i < 6 ? 59 : 41, worst_ms: 40 + i, kind: "sample" } as Row)),
    ...chunks.map((c, i) => ({ ...base, sampled_at: at(1 + i), screen: "garden", kind: "events", test_mode: "guided", events: c } as Row)),
    { ...base, sampled_at: at(1), screen: "garden", kind: "events", test_mode: "guided", events: chunks[0] } as Row, // the same row twice (a retry)
    { ...base, sampled_at: at(2), screen: "garden", kind: "summary", test_mode: "guided", summary: rowSummary(early) } as Row,
    { ...base, sampled_at: at(10), screen: "garden", kind: "summary", test_mode: "guided", summary: rowSummary(X) } as Row,
    { ...base, session_id: "other-tab", sampled_at: at(3), screen: "x", fps: 10 } as Row,
  ];
  const twin = readSessionRows([{ kind: "events", sampled_at: at(1), events: [{ k: "err", t: 5, what: "console", msg: "x", screen: "a" }, { k: "err", t: 5, what: "console", msg: "x", screen: "a" }] }]);
  check(twin.events.length === 2, "two errors alike in one batch both count");
  const hit = { k: "hitch", t: 3, ms: 900, screen: "story", place: "story" } as const;
  const again = readSessionRows([{ kind: "events", sampled_at: at(1), events: [hit] }, { kind: "events", sampled_at: at(2), events: [hit, { ...hit, t: 9 }] }]);
  if (again.events.length !== 2) throw new Error(`a batch sent again by the next page counts twice (${again.events.length} events, not 2)`);
  const back = readSessionRows(rows.filter((r) => r.session_id === id));
  check(back.events.length === S.events.length, `every event once, a resent batch not doubled (${back.events.length} vs ${S.events.length})`);
  check(!!back.summary && back.summary.final && back.summary.minutes === 10, "the final summary wins");
  const merged = mergeSummary(back.summary!, back.events);
  check(merged.counts.hitches === 25 && merged.moments.length === 10 && merged.grade.letter === X.grade.letter, "lists rebuilt from every event, same grade");
  check(latestIn(rows) === id, "--latest finds the newest st- session");
  const full = sessionReport(id, rows);
  check(full.startsWith(`SPEED TEST ${id}`) && full.includes("THE 5-SECOND SAMPLES OF THIS TEST") && full.includes("GRADE C"), "the full report: findings then samples");
  check(!full.includes("other-tab"), "only this test's rows");
  const eventsOnly = sessionReport(id, rows.filter((r) => r.kind !== "summary"));
  check(eventsOnly.includes("NOT FINISHED") && eventsOnly.includes("SLOWEST MOMENTS (") && eventsOnly.includes("No summary row"), "no summary row: findings from the events");
  const samplesOnly = sessionReport(id, rows.filter((r) => !r.kind || r.kind === "sample"));
  check(samplesOnly.includes("star_perf_sessions.sql") && samplesOnly.includes("garden"), "samples only: says which migration, still the samples");
  check(sessionReport("st-nothing", rows).startsWith("No rows for st-nothing"), "an unknown id");
}

// ── 9. safe messages ──
{
  const m = safeMessage("Failed for harry@example.com at https://x.supabase.co/rest/v1/t?apikey=eyJabc.def.ghi id 123456789012 eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.abcDEF");
  check(!m.includes("@example") && !m.includes("apikey") && !m.includes("123456789012") && !/eyJhbGci/.test(m), `nothing private kept: ${m}`);
  check(m.length <= 100 && safeMessage(new Error("boom")) === "Error: boom" && safeMessage({ a: 1 }) === '{"a":1}', "errors and objects, at most 100 characters");
}

// ── 10. the migration ──
{
  const sql = readFileSync(new URL("../../supabase/migrations/star_perf_sessions.sql", import.meta.url), "utf8");
  for (const c of ["kind", "test_mode", "events", "summary"]) check(new RegExp(`ADD COLUMN IF NOT EXISTS ${c}\\b`).test(sql), `column ${c}, idempotent`);
  check(/GRANT INSERT \(kind, test_mode, events, summary\) ON public\.star_perf_samples TO anon, authenticated/.test(sql), "the browser may write the four columns");
  check((sql.match(/IF NOT EXISTS \(SELECT 1 FROM pg_constraint/g) ?? []).length === 4, "four checks, each added once");
  check(/jsonb_array_length\(events\) <= 60/.test(sql) && EVENTS_PER_ROW <= 60, "a row's events fit the check");
  check(/kind IN \('sample', 'events', 'summary'\)/.test(sql) && /DEFAULT 'sample'/.test(sql), "old rows are samples");
  check(!/DROP |DELETE |TRUNCATE /i.test(sql.replace(/--.*$/gm, "")), "nothing dropped or deleted");
}

// ── 11. cost per frame (measured on this machine) ──
{
  const a = newScreen("x", null);
  const n = 2_000_000;
  const t0 = performance.now();
  for (let i = 0; i < n; i++) addGap(a, 16 + (i % 7));
  const us = ((performance.now() - t0) * 1000) / n;
  console.log(`speedTest: one frame's bookkeeping ${us.toFixed(3)} µs (60 fps = ${(us * 60 / 1000).toFixed(4)} ms a second)`);
  check(us < 2, `a frame's bookkeeping under 2 µs (${us.toFixed(3)})`);
}

if (problems.length) {
  console.log(`speedTest: ${problems.length} problem(s)`);
  for (const p of problems) console.log("  ✗ " + p);
  process.exit(1);
}
console.log("speedTest: all checks pass");
