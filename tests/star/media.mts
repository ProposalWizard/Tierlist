import { makeInitialCareer, creditMatchResult } from "../../lib/star/careerFlow";
import { generateForMatch, generateForCareer, generateForBoardroomSale, feedFor, mediaOf, hasFreshMedia } from "../../lib/star/media/feed";
import { templateCount } from "../../lib/star/media/templates";
import { MATCH_DETECTORS, CAREER_DETECTORS, detectMatch, detectCareer } from "../../lib/star/media/detect";
import { buildMatchRecord } from "../../lib/star/media/record";
import { emptyMemory, absorbMatch } from "../../lib/star/media/memory";
import { chooseTemplate } from "../../lib/star/media/templates";
import { buildTrends } from "../../lib/star/media/trending";
import { mulberry32 } from "../../lib/star/season";
import type { CareerState, GoalEvent, MatchStats, StarPlayer } from "../../lib/star/types";
import type { Archetype, CareerRecord, FootballEvent, StoredPost } from "../../lib/star/media/types";

/**
 * THE FOOTBALL MEDIA ENGINE
 *
 * Statistical rather than golden-file, because the output is generative: there
 * is no "correct" post to compare against, only distributions that either look
 * like a football media world or do not.
 *
 * Four things these measurements caught while the engine was being written, all
 * of them invisible in a handful of hand-read samples:
 *
 *  · The form thread reached "67 goals in 25 matches". It summed goals across
 *    every event that touched it, and a hat-trick fires four detectors.
 *  · Two stat accounts posted the identical line a minute apart, and so did
 *    both broadsheets, and so did two supporters. Nothing stopped a template
 *    being used twice in one cycle.
 *  · `position` meant your position on the pitch AND the club's position in the
 *    table. Whichever wrote last won: "Arsenal — NaNth, 43 points".
 *  · The tabloid typed in lower case, because "raw register" was doing double
 *    duty as "types like a fan".
 */

const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };

const CLUBS = [
  "Arsenal", "Aston Villa", "Bournemouth", "Brentford", "Brighton", "Chelsea",
  "Crystal Palace", "Everton", "Fulham", "Ipswich", "Leicester", "Liverpool",
  "Man City", "Man United", "Newcastle", "Nottingham Forest", "Southampton",
  "Tottenham", "West Ham", "Wolves",
];
const HOWS = ["one_on_one", "tight_angle", "long_range", "volley", "header",
  "penalty", "free_kick", "cutback", "through_ball", "rebound"];

function newCareer(seed = 1): CareerState {
  const player: StarPlayer = {
    firstName: "Michael", lastName: "Sancho", age: 18, skinTone: "light",
    club: CLUBS[seed % CLUBS.length], clubBadge: null, position: "ST",
    nationality: "England", startYear: 2026,
  };
  return makeInitialCareer(player, CLUBS);
}

/** Play one fixture with a scripted or rolled result, and generate the cycle. */
function playOne(career: CareerState, seed: number, force: Partial<MatchStats> = {}): CareerState {
  const fixture = career.fixtures.find(f => !f.played && f.week === career.week)
    ?? career.fixtures.find(f => !f.played);
  if (!fixture) return career;
  const rng = mulberry32(seed);
  const goals = force.goals ?? (rng() < 0.4 ? Math.floor(rng() * 3) + 1 : 0);
  const us = force.homeScore ?? Math.max(goals, Math.floor(rng() * 4));
  const them = force.awayScore ?? Math.floor(rng() * 3);
  const events: GoalEvent[] = [];
  for (let i = 0; i < goals; i++) {
    events.push({
      minute: 3 + Math.floor(rng() * 88), scorer: "Michael Sancho", isUserGoal: true,
      how: HOWS[Math.floor(rng() * HOWS.length)], distance: 4 + Math.round(rng() * 28),
    });
  }
  for (let i = goals; i < us; i++) {
    events.push({
      minute: 3 + Math.floor(rng() * 88), scorer: "Danny Reeves",
      assist: "Michael Sancho", isUserGoal: false, how: "cutback", distance: 8,
    });
  }
  const stats: MatchStats = {
    chances: 3 + Math.floor(rng() * 4), goals,
    assists: force.assists ?? (rng() < 0.25 ? 1 : 0),
    passes: 20 + Math.floor(rng() * 20),
    rating: force.rating ?? Math.round((5.2 + rng() * 3.8) * 10) / 10,
    starMan: goals >= 2, bossChange: 1, teamChange: 1, fansChange: 2,
    wage: 1, goalBonus: goals, sponsorPay: 0, totalCash: 3,
    homeScore: us, awayScore: them, goalEvents: events, minutes: 90, ...force,
  };
  const { career: after } = creditMatchResult(career, fixture, stats);
  after.media = generateForMatch(career, after, fixture, stats);
  return after;
}

function season(seed: number, weeks = 20): CareerState {
  let c = newCareer(seed);
  for (let w = 1; w <= weeks; w++) c = playOne(c, seed * 1000 + w);
  return c;
}

// ── It runs, and it always says something ───────────────────────────────────
{
  let matches = 0, silent = 0, crashed = 0;
  let c = newCareer(3);
  for (let w = 1; w <= 36; w++) {
    if (!c.fixtures.some(f => !f.played)) break;
    try { c = playOne(c, 7000 + w); } catch { crashed++; continue; }
    matches++;
    // Counting the ARRAY is wrong once the 150-post cap bites: it stops growing
    // and every later match reads as silent. What matters is whether this
    // cycle put anything in it.
    const state = mediaOf(c);
    if (!state.posts.some(p => p.id.startsWith(state.lastCycleId))) silent++;
  }
  check(crashed === 0, `no match takes the feed down (${crashed} threw)`);
  check(matches > 30, `matches were actually played (${matches})`);
  // A feed that is empty after a football match is the feature reading as
  // broken, which is why select.ts carries an explicit fallback pairing.
  check(silent === 0, `every match produces at least one post (${silent} silent)`);
}

// ── Determinism ─────────────────────────────────────────────────────────────
{
  // Same career, same match, twice — character for character. The career has
  // already shipped three bugs from state that should have been derived and was
  // lost on reload; this one is derived, so it must survive the reload.
  const a = season(11, 12);
  const b = season(11, 12);
  const pa = mediaOf(a).posts, pb = mediaOf(b).posts;
  check(pa.length === pb.length, `the same career generates the same number of posts (${pa.length} vs ${pb.length})`);
  const same = pa.every((p, i) => p.text === pb[i]?.text && p.author.handle === pb[i]?.author.handle);
  check(same, "…and the identical text from the identical accounts");

  // A replayed match must not post twice.
  const c = season(12, 6);
  const fixture = c.fixtures.find(f => f.played)!;
  const before = mediaOf(c).posts.length;
  const again = generateForMatch(c, c, fixture, {
    chances: 1, goals: 0, assists: 0, passes: 1, rating: 6, starMan: false,
    bossChange: 0, teamChange: 0, fansChange: 0, wage: 0, goalBonus: 0,
    sponsorPay: 0, totalCash: 0, homeScore: 1, awayScore: 0,
  });
  check(again.posts.length >= before, "a replayed cycle never loses posts");
}

// ── Nothing is said twice in the same breath ────────────────────────────────
{
  const c = season(21, 30);
  const posts = mediaOf(c).posts;
  let dupWindow = 0;
  for (let i = 0; i < posts.length; i++) {
    for (let j = i + 1; j < Math.min(posts.length, i + 12); j++) {
      if (posts[i].text === posts[j].text) dupWindow++;
    }
  }
  check(dupWindow === 0, `no post repeats within a twelve-post window (${dupWindow})`);

  // …and no post is a broken sentence. An unresolved slot means a template
  // asked for a fact its event does not carry, which render() drops — this is
  // the belt to that braces.
  const broken = posts.filter(p => /\{|\}/.test(p.text) || /\s{2,}/.test(p.text) || p.text.trim() === "");
  check(broken.length === 0, `no post has a hole in it (${broken.length}: ${broken[0]?.text ?? ""})`);
}

// ── The voices are measurably different ─────────────────────────────────────
{
  // "They feel different" is not a thing you can assert. "The tabloid is 40%
  // shorter and shouts eight times as often" is.
  let c = newCareer(31);
  for (let w = 1; w <= 34; w++) c = playOne(c, 31_000 + w);
  const posts = mediaOf(c).posts;

  const by = (a: Archetype) => posts.filter(p => p.author.archetype === a);
  const meanLen = (ps: StoredPost[]) => ps.length ? ps.reduce((s, p) => s + p.text.length, 0) / ps.length : 0;
  const capsRate = (ps: StoredPost[]) => ps.length
    ? ps.filter(p => /[A-Z]{4,}/.test(p.text)).length / ps.length : 0;
  const lowerRate = (ps: StoredPost[]) => ps.length
    ? ps.filter(p => p.text === p.text.toLowerCase()).length / ps.length : 0;

  const bs = by("broadsheet"), tab = by("tabloid"), fan = by("fan"), st = by("stats");
  check(bs.length >= 5 && tab.length >= 5 && fan.length >= 5 && st.length >= 5,
    `every voice gets a hearing (bs ${bs.length}, tab ${tab.length}, fan ${fan.length}, stats ${st.length})`);
  check(meanLen(bs) > meanLen(tab) * 1.4,
    `the broadsheet writes longer than the tabloid (${meanLen(bs).toFixed(0)} vs ${meanLen(tab).toFixed(0)})`);
  check(capsRate(tab) > capsRate(bs) + 0.3,
    `and the tabloid shouts and the broadsheet does not (${capsRate(tab).toFixed(2)} vs ${capsRate(bs).toFixed(2)})`);
  check(lowerRate(fan) > 0.3, `supporters type in lower case (${lowerRate(fan).toFixed(2)})`);
  check(lowerRate(tab) < 0.15, `and back pages do not (${lowerRate(tab).toFixed(2)})`);
  check(capsRate(st) < 0.35, `the stat page states rather than shouts (${capsRate(st).toFixed(2)})`);
}

// ── Rivals want what you don't ──────────────────────────────────────────────
{
  let c = newCareer(41);
  for (let w = 1; w <= 30; w++) {
    // Alternate a good afternoon and a humiliation, so both are available.
    c = w % 2 === 0
      ? playOne(c, 41_000 + w, { goals: 2, homeScore: 3, awayScore: 0, rating: 8.5 })
      : playOne(c, 41_000 + w, { goals: 0, homeScore: 0, awayScore: 4, rating: 4.8 });
  }
  const rival = mediaOf(c).posts.filter(p => p.author.archetype === "rivalFan");
  check(rival.length >= 5, `the rival shows up (${rival.length})`);
  const gloating = rival.filter(p => p.tags.includes("shame") || p.tags.includes("drama")).length;
  check(gloating / Math.max(1, rival.length) > 0.5,
    `and shows up mostly for the bad ones (${gloating}/${rival.length})`);
}

// ── The thread arithmetic ───────────────────────────────────────────────────
{
  // Three matches: 3 goals, then 2, then 1. The engine must be able to say
  // "six in three" and must never say "six in six" or, as it once did,
  // "sixty-seven in twenty-five".
  let c = newCareer(51);
  c = playOne(c, 1, { goals: 3, homeScore: 4, awayScore: 0, rating: 9.1 });
  c = playOne(c, 2, { goals: 2, homeScore: 2, awayScore: 1, rating: 8.4 });
  c = playOne(c, 3, { goals: 1, homeScore: 1, awayScore: 0, rating: 8.0 });

  const thread = mediaOf(c).memory.threads.find(t => t.key === "form-hot");
  check(!!thread, "a hot-form thread opened");
  if (thread) {
    const g = Number(thread.facts.goals ?? 0), m = Number(thread.facts.matches ?? 0);
    check(g === 6 && m === 3, `and it knows six in three, not ${g} in ${m}`);
  }
  check(mediaOf(c).memory.streaks.scoring === 3, "and the scoring streak is three");

  // Twenty more matches must not let the numbers run away.
  let d = c;
  for (let w = 4; w <= 24; w++) d = playOne(d, 51_000 + w, { goals: 1, homeScore: 1, awayScore: 0, rating: 7.5 });
  const later = mediaOf(d).memory.threads.find(t => t.key === "form-hot");
  if (later) {
    const g = Number(later.facts.goals ?? 0), m = Number(later.facts.matches ?? 1);
    // The rate is what has to stay sane. The WINDOW is allowed to be long —
    // scoring in twenty-four straight is a real thing that happens and is worth
    // a headline; sixty-seven goals in twenty-five matches is not.
    check(g / m <= 3, `a season on, the run is a rate a footballer could have (${g} in ${m})`);
  }
}

// ── Rarity: the fifth is not the first ──────────────────────────────────────
{
  let c = newCareer(61);
  const importances: number[] = [];
  for (let i = 0; i < 8; i++) {
    const before = c;
    c = playOne(c, 61_000 + i, { goals: 3, homeScore: 3, awayScore: 0, rating: 9.0 });
    const fixture = before.fixtures.find(f => !f.played)!;
    const rec = buildMatchRecord(before, c, fixture, {
      chances: 5, goals: 3, assists: 0, passes: 20, rating: 9, starMan: true,
      bossChange: 1, teamChange: 1, fansChange: 3, wage: 1, goalBonus: 3,
      sponsorPay: 0, totalCash: 4, homeScore: 3, awayScore: 0, goalEvents: [],
    });
    const events = detectMatch(rec, absorbMatch(mediaOf(before).memory, rec));
    const ht = events.find(e => e.id === "hat-trick");
    if (ht) importances.push(ht.baseImportance);
  }
  check(importances.length >= 5, `hat-tricks were detected (${importances.length})`);
  // Base importance is constant; the scaling lives in importance.ts, so what
  // this proves is that the SEEN counter is rising and available to it.
  const seen = mediaOf(c).memory.seen["hat-trick"] ?? 0;
  check(seen >= 5, `and the engine remembers how many there have been (${seen})`);
}

// ── Career moments go through the same pipeline ─────────────────────────────
{
  let c = season(71, 8);
  const before = mediaOf(c).posts.length;
  c = { ...c, media: generateForCareer(c, { kind: "transfer", from: c.player.club, to: "Real Madrid", fee: 65 }, "t1") };
  const afterTransfer = mediaOf(c).posts.length;
  check(afterTransfer > before, `a transfer produces a cycle (+${afterTransfer - before})`);
  const insider = mediaOf(c).posts.slice(before).some(p => p.author.archetype === "insider");
  check(insider, "…and the transfer insider is in it");

  c = { ...c, media: generateForCareer(c, { kind: "ballon-dor", won: true, total: 1 }, "b1") };
  check(mediaOf(c).posts.length > afterTransfer, "a Ballon d'Or produces one too");

  c = { ...c, media: generateForCareer(c, { kind: "manager-out", name: "Bob Sharp", incoming: "Rui Faria", reason: "Five without a win." }, "m1") };
  const sacked = mediaOf(c).posts.some(p => /sack|leaves|axed/i.test(p.text));
  check(sacked, "and a sacking is reported as one");
}

// ── A boardroom sale is real transfer news too ──────────────────────────────
//
// Requested directly, 14 Sep 2026: "these are transfers just like any
// other... there should be news for them" — a player sold out of a club
// you OWN (not one you play for) used to generate nothing at all.
{
  let c = season(83, 8);
  const before = mediaOf(c).posts.length;
  c = { ...c, media: generateForBoardroomSale(c, "Chelsea", "Sevilla FC", "Some Reserve", 3341, "board-sale-1") };
  const after = mediaOf(c).posts.length;
  check(after > before, `a boardroom sale produces a real cycle (+${after - before})`);
  const posts = mediaOf(c).posts.slice(before);
  check(posts.some(p => /Some Reserve/.test(p.text)), "…and the actual sold player is named in it");
  check(posts.some(p => /Sevilla/.test(p.text)), "…the real buying club is named too, not a generic 'a club'");
  // Same cycle-id replay guard every other career moment gets.
  const replay = generateForBoardroomSale(c, "Chelsea", "Sevilla FC", "Some Reserve", 3341, "board-sale-1");
  check(mediaOf({ ...c, media: replay }).posts.length === after, "the exact same sale never posts twice");
}

// ── The news cycle has a shape ──────────────────────────────────────────────
{
  const c = season(81, 10);
  const instant = feedFor(c, "moment").posts.length;
  const settled = feedFor(c, "settled").posts.length;
  check(settled > instant, `walking out of the ground shows less than the week does (${instant} vs ${settled})`);
  check(instant >= 1, "…but it shows something");
}

// ── Walking out of the ground shows THIS match ──────────────────────────────
//
// The post-match screen was bounded above and not below, so its early `now`
// correctly hid the waves that had not landed yet and hid nothing at all of
// every match before it — all of which are timestamped earlier and therefore
// passed the filter. Four games in, the reaction to the game you had just
// played sat at the bottom of a month of history. Reported as exactly that.
{
  const sizes: number[] = [];
  for (const weeks of [1, 2, 4, 10, 20, 30]) {
    const c = season(64, weeks);
    const state = mediaOf(c);
    const { posts } = feedFor(c, "moment");
    const stale = posts.filter(p => p.at < state.lastCycleClock);
    check(stale.length === 0,
      `after ${weeks} match(es), the reaction is only this match's (${stale.length} stale posts)`);
    check(posts.length <= 20, `after ${weeks} match(es), it is still a screenful (${posts.length})`);
    sizes.push(posts.length);
  }
  // The shape of the bug was growth: match four showed four matches. What the
  // reaction costs must not depend on how long the season has been going.
  const early = (sizes[0] + sizes[1]) / 2, late = (sizes[4] + sizes[5]) / 2;
  check(late <= early + 4, `the reaction does not grow with the season (${early} early vs ${late} late)`);

  // The screen is only ever opened when there is something on it.
  let opened = 0, empty = 0, quiet = 0;
  let c = newCareer(65);
  for (let w = 1; w <= 30; w++) {
    if (!c.fixtures.some(f => !f.played)) break;
    if (!hasFreshMedia(c = playOne(c, 65_000 + w))) { quiet++; continue; }
    opened++;
    if (feedFor(c, "moment").posts.length === 0) empty++;
  }
  check(opened > 15, `the reaction screen opens most weeks (${opened}, quiet ${quiet})`);
  check(empty === 0, `and never opens on an empty page (${empty} times)`);
}

// ── The Feed keeps about a month, and no more ───────────────────────────────
{
  const c = season(66, 20);
  const { posts, now } = feedFor(c, "settled");
  const week = (at: number) => Math.floor((at % 1_000_000) / 10_000);
  const oldest = Math.min(...posts.map(p => p.at));
  check(posts.length > 0, "the Feed has something in it");
  check(week(now) - week(oldest) <= 4,
    `the Feed reaches back about a month, not a season (${week(now) - week(oldest)} weeks)`);
  check(mediaOf(c).posts.length > posts.length,
    "…while the history behind it is still kept, for the record");
}

// ── It fits in a save ───────────────────────────────────────────────────────
{
  let c = newCareer(91);
  for (let w = 1; w <= 120; w++) c = playOne(c, 91_000 + w);
  const bytes = JSON.stringify(c.media).length;
  check(mediaOf(c).posts.length <= 150, `the feed is capped (${mediaOf(c).posts.length})`);
  // 95 KB, was 90 (22 Oct 2026): Goal of the Month polls carry five goals each
  // (~1 KB a poll post); the old feed alone measured ~88.4 KB here.
  check(bytes < 95_000, `and stays small enough for localStorage (${(bytes / 1024).toFixed(1)} KB after 120 matches)`);
  check(mediaOf(c).memory.recent.length <= 12, "memory stays bounded too");
}

// ── Coverage ────────────────────────────────────────────────────────────────
{
  check(MATCH_DETECTORS.length >= 40, `enough detectors to notice things (${MATCH_DETECTORS.length})`);
  check(CAREER_DETECTORS.length >= 8, `…including away from a Saturday (${CAREER_DETECTORS.length})`);
  check(templateCount() >= 100, `enough authored lines (${templateCount()})`);

  // Every detector must fire SOMETIMES and none must fire ALWAYS. One that
  // never fires is dead content; one that always fires is not an event.
  let c = newCareer(101);
  const fired = new Map<string, number>();
  let matches = 0;
  for (let w = 1; w <= 90; w++) {
    const before = c;
    const forced = w % 9 === 0 ? { goals: 3, homeScore: 4, awayScore: 1, rating: 9.0 }
      : w % 7 === 0 ? { goals: 0, homeScore: 0, awayScore: 4, rating: 4.6 }
      : w % 5 === 0 ? { goals: 1, homeScore: 1, awayScore: 0, rating: 7.8 } : {};
    c = playOne(c, 101_000 + w, forced);
    const fixture = before.fixtures.find(f => !f.played);
    if (!fixture) break;
    matches++;
    for (const [id, n] of Object.entries(mediaOf(c).memory.seen)) fired.set(id, n);
  }
  const always = [...fired.entries()].filter(([id, n]) => n >= matches && id !== "win" && id !== "draw" && id !== "loss");
  check(always.length === 0, `no detector fires on every single match (${always.map(a => a[0]).join(", ")})`);
  check(fired.size >= 20, `a wide spread of events actually occurs (${fired.size} distinct)`);
}

// ── A scorer stands under his own team ──────────────────────────────────────
//
// "Forest 0-1 Liverpool" with "Isak 59'" printed under Forest reads as Forest
// having scored in a game they lost. The goals belong to a side, so they are
// listed on that side.
{
  let seen = 0, wrongSide = 0;
  let c = newCareer(73);
  for (let w = 1; w <= 34; w++) {
    if (!c.fixtures.some(f => !f.played)) break;
    const fixture = c.fixtures.find(f => !f.played)!;
    const wasHome = fixture.home;
    c = playOne(c, 73_000 + w);
    // Only this week's — the feed keeps the previous matches too, and they were
    // played at the other end of the country.
    const cycle = mediaOf(c).lastCycleId;
    for (const p of mediaOf(c).posts.filter(x => x.id.startsWith(cycle))) {
      const g = p.graphic;
      if (!g || g.type !== "scoreline") continue;
      const ours = wasHome ? g.homeScorers ?? [] : g.awayScorers ?? [];
      const theirs = wasHome ? g.awayScorers ?? [] : g.homeScorers ?? [];
      if (ours.length + theirs.length === 0) continue;
      seen += 1;
      // Only our goals are ever named, so the other side must always be empty.
      if (theirs.length > 0) wrongSide += 1;
    }
  }
  check(seen >= 3, `scorelines with goals on them were produced (${seen})`);
  check(wrongSide === 0, `every scorer is listed under his own team (${wrongSide} were not)`);
}

/**
 * Does this card's numbers span a run?
 *
 * Either it carries an explicit "Over: N matches" row, or `statRows` collapsed a
 * lone run into its own label — "Unbeaten", "Without a goal" and the rest are
 * all counts of matches, not of this afternoon.
 */
const RUN_LABELS = ["Over", "Unbeaten", "Clean sheets", "Without a win", "Without a goal", "Wins in a row"];
const RUN_ROW = (rows: { label: string; value: string }[]) =>
  rows.some(r => RUN_LABELS.includes(r.label) || /matches$/.test(r.value));

// ── A stat card says which match it is from ─────────────────────────────────
//
// Every card in the feed is TODAY's number and the post above it is usually
// about a run, so "Mikey Vass has 4 assists in his last 4" sat over a card
// reading "Assists 3" and read as the graphic contradicting the sentence.
{
  let matchCards = 0, runCards = 0, lying = 0, unlabelled = 0;
  let c = newCareer(88);
  for (let w = 1; w <= 24; w++) {
    const fixture = c.fixtures.find(f => !f.played);
    if (!fixture) break;
    const wasHome = fixture.home, opp = fixture.opponent;
    c = playOne(c, 88_000 + w);
    const cyc = mediaOf(c).lastCycleId;
    for (const p of mediaOf(c).posts.filter(x => x.id.startsWith(cyc))) {
      const g = p.graphic;
      if (!g || (g.type !== "statLine" && g.type !== "playerCard")) continue;
      // A card with an "Over: N matches" row spans a run; anything else is this
      // afternoon. The label has to agree with the rows, which is the whole
      // point of it — "Goals 7 / Over 3 matches" under "v Liverpool (A)" says
      // those seven went in at Anfield on Saturday.
      const isRun = RUN_ROW(g.rows);
      if (!g.context) { unlabelled += 1; continue; }
      if (isRun) {
        runCards += 1;
        if (!/^Last \d+ matches$/.test(g.context)) lying += 1;
      } else {
        matchCards += 1;
        if (g.context !== `v ${opp} (${wasHome ? "H" : "A"})`) lying += 1;
      }
    }
  }
  check(matchCards + runCards > 5, `stat cards were produced (${matchCards} match, ${runCards} run)`);
  check(unlabelled === 0, `every stat card says what its numbers are from (${unlabelled} did not)`);
  check(lying === 0, `…and none of them says the wrong thing (${lying} did)`);
}

// ── A line about one match never sits over a card about a fortnight ─────────
{
  let mismatched = 0, checked = 0;
  let c = newCareer(64);
  for (let w = 1; w <= 30; w++) {
    if (!c.fixtures.some(f => !f.played)) break;
    c = playOne(c, 64_500 + w);
    const cyc = mediaOf(c).lastCycleId;
    for (const p of mediaOf(c).posts.filter(x => x.id.startsWith(cyc))) {
      const g = p.graphic;
      if (!g || g.type !== "statLine") continue;
      const isRun = RUN_ROW(g.rows);
      if (!isRun) continue;
      checked += 1;
      // The text above a run card must not be the one that reads the scoreline
      // and this match's rating.
      if (/^\S.*\d+-\d+.*: \d/.test(p.text)) mismatched += 1;
    }
  }
  check(checked > 3, `run cards were produced (${checked})`);
  check(mismatched === 0, `none of them sits under a scoreline-and-rating line (${mismatched})`);
}

// ── A shortlisted-but-not-won award never becomes an "award-won" event ─────
//
// Reported directly, more than once: your own club's account posting
// "BREAKING — Player of the Month, one of our own" the same month the stats
// account correctly showed someone else lifting it. Player of the Month
// always produced an `award` career moment, win or merely shortlisted, and
// the club-congratulation template (lib/star/media/templates/club.ts's
// "club-award") fires off nothing but that moment existing — see the AWARD
// detector in lib/star/media/detect/career.ts. Tested at the detector level,
// not the full probabilistic feed, because which account actually gets
// picked to post about a given event is randomised and not what is being
// fixed here — what has to hold is that the event itself never exists for a
// month you did not win.
{
  const c = newCareer(72);
  const baseRecord: Omit<CareerRecord, "moment"> = {
    id: "potm-test", season: c.season, week: c.week, club: c.player.club,
    you: {
      name: `${c.player.firstName} ${c.player.lastName}`, shortName: c.player.lastName,
      position: c.player.position, squadNumber: c.squadNumber ?? 0,
    },
    context: { fame: c.fame, starRating: c.starRating, fansStanding: c.relationships.fans },
  };

  const lost = detectCareer({
    ...baseRecord,
    moment: { kind: "award", won: false, award: "August Player of the Month", detail: "You were 3rd." },
  }, emptyMemory());
  check(!lost.some(e => e.id === "award-won"), `finishing 3rd does not raise an award-won event (${lost.map(e => e.id).join(", ")})`);

  const won = detectCareer({
    ...baseRecord,
    moment: { kind: "award", won: true, award: "August Player of the Month", detail: "3 goals, 1 assist." },
  }, emptyMemory());
  check(won.some(e => e.id === "award-won"), "actually winning it still raises award-won");
}

// ── Real chants only ever fire for the exact club or player they belong to ──
//
// lib/star/media/chants.ts gives a handful of clubs and real players an
// actual terrace chant instead of generated text. These have to stay exact:
// Chelsea never sings Arsenal's, and a scorer nobody wrote a chant for never
// borrows someone else's.
{
  const winEvent = (clubName: string, score: string): FootballEvent => ({
    id: "win", subject: { kind: "club", name: clubName }, tags: ["table"], baseImportance: 34,
    window: "instant", facts: { club: clubName, score },
  });
  const resultEvent = (id: "win" | "draw", clubName: string): FootballEvent => ({
    id, subject: { kind: "club", name: clubName }, tags: ["table"],
    baseImportance: id === "win" ? 34 : 22, window: "instant",
    facts: { club: clubName, score: id === "win" ? "2-0" : "1-1" },
  });
  const goalEvent = (scorer: string): FootballEvent => ({
    id: "teammate-goal", subject: { kind: "teammate", name: scorer }, tags: ["goal"], baseImportance: 26,
    window: "instant", facts: { scorer, club: "Real Madrid" },
  });
  const rng = mulberry32(901);
  const CHANT_TEXT = /North London|Mauled by the Tigers|Chelsea! Chelsea|Allez, Allez|Glory Glory|Spurs|Bubbles|Whites|Walk Alone/;
  const sample = (event: FootballEvent, archetype: Archetype, n = 40) => {
    const seen = new Set<string>();
    for (let i = 0; i < n; i++) {
      const t = chooseTemplate(event, archetype, "report", emptyMemory(), rng, false);
      if (t) seen.add(t.body);
    }
    return seen;
  };

  const arsenalPlain = sample(winEvent("Arsenal", "2-1"), "fan");
  check(arsenalPlain.size > 0 && [...arsenalPlain].every(b => b === "North London Forever"),
    `Arsenal's 2-1 win only ever picks Arsenal's own chant (${[...arsenalPlain].join(" | ")})`);

  const arsenalOneNil = sample(winEvent("Arsenal", "1-0"), "fan");
  check(arsenalOneNil.has("One-Nil to the Arsenal"), "a 1-0 Arsenal win can produce \"One-Nil to the Arsenal\"");

  const everton = sample(winEvent("Everton", "2-1"), "fan");
  check(![...everton].some(b => CHANT_TEXT.test(b)), `a club with no chant of its own never borrows one (${[...everton].join(" | ")})`);

  const liverpoolDraw = sample(resultEvent("draw", "Liverpool"), "fan");
  check(liverpoolDraw.has("You'll Never Walk Alone"), "a Liverpool draw can produce \"You'll Never Walk Alone\"");
  check(![...liverpoolDraw].includes("Allez, Allez, Allez"), "…but never the win-only chant");

  const liverpoolWin = sample(resultEvent("win", "Liverpool"), "fan");
  check(liverpoolWin.has("Allez, Allez, Allez"), "a Liverpool win can produce \"Allez, Allez, Allez\"");
  check(![...liverpoolWin].includes("You'll Never Walk Alone"), "…but never the draw/loss-only chant");

  const bellingham = sample(goalEvent("Jude Bellingham"), "fan");
  check(bellingham.has("Hey Jude!"), "Bellingham scoring can produce \"Hey Jude!\"");

  const unnamedScorer = sample(goalEvent("Some Random Player"), "fan");
  check(![...unnamedScorer].some(b => /Hey Jude|Mo Salah|Cold Palmer|Starboy|BOOM BOOM|Siuuu|Sporting|60 MILLION/.test(b)),
    `an unnamed scorer never gets a real player's chant (${[...unnamedScorer].join(" | ")})`);
}

// ── Your own account never celebrates a result you did not get ─────────────
//
// Reported directly, with a real example: your own account ("teammate"
// archetype — it is the only account left using it, see accounts.ts) posted
// "big three points" about your own goal the same afternoon the team
// actually lost. A personal goal now reads differently depending on the
// real result, and none of the win-flavoured lines are reachable outside a
// real win.
{
  const personalGoal = (result: "win" | "draw" | "loss"): FootballEvent => ({
    id: "scored", subject: { kind: "you", name: "Test Player" }, tags: ["goal"], baseImportance: 34,
    window: "instant", facts: { result },
  });
  const rng = mulberry32(904);
  const sample = (event: FootballEvent, n = 60) => {
    const seen = new Set<string>();
    for (let i = 0; i < n; i++) {
      const t = chooseTemplate(event, "teammate", "celebrate", emptyMemory(), rng, false);
      if (t) seen.add(t.body);
    }
    return seen;
  };

  const win = sample(personalGoal("win"));
  check(win.has("buzzing to score and get the three points 🔥"), "a personal goal in a win can produce the win-flavoured line");

  const loss = sample(personalGoal("loss"));
  check(!loss.has("buzzing to score and get the three points 🔥"),
    `a personal goal in a loss never claims the three points (${[...loss].join(" | ")})`);
  check(loss.has("gutted we didn't get the result today, but happy to chip in with a goal. we go again."),
    "…and can produce the loss-appropriate line instead");

  const draw = sample(personalGoal("draw"));
  check(!draw.has("buzzing to score and get the three points 🔥"),
    `…nor does a draw (${[...draw].join(" | ")})`);

  // Never your own name, in any of the three.
  const NAME = /Test Player|Player\b/;
  check([...win, ...loss, ...draw].every(b => !NAME.test(b)), "none of these ever say your own name");
}

// ── Regression: a team-mate's goal is never personally addressed to you ────
//
// Reported directly, with a real example: subbed on for the final 15-20
// minutes, 0 goals, 0 assists, a 5.4 rating — and the post-match reactions
// still read "{short} you absolute beauty" / "im actually shaking. what a
// player", because TEAMMATE_GOAL/TEAMMATE_HAUL (detect/creation.ts) tag a
// team-mate's goal `["goal"]` and spread `...base(r)` — which always sets
// `player`/`short`/`number`/`rating` to YOUR OWN identity, never the
// scorer's — so several templates that matched on that bare tag, with no
// check for WHOSE goal it was, addressed the team-mate's goal as if it were
// yours. Fixed with `Template.subject` (templates/index.ts): a template can
// now require `event.subject.kind === "you"`, which a team-mate-subject
// event can never satisfy. This reproduces the exact fact shapes
// TEAMMATE_GOAL and TEAMMATE_HAUL actually emit and asserts none of the
// vulnerable templates can be chosen for them, across every archetype that
// had one.
{
  // Mirrors TEAMMATE_GOAL's real facts: `...base(r)` (your own identity) plus
  // `scorer` — no `minute`, no `goals`.
  const teammateGoal: FootballEvent = {
    id: "teammate-goal", subject: { kind: "teammate", name: "Danny Reeves" },
    tags: ["goal"], baseImportance: 26, window: "instant",
    facts: {
      player: "Michael Sancho", short: "Sancho", club: "Arsenal", opponent: "Everton",
      scorer: "Danny Reeves", us: 1, them: 0, score: "1-0", result: "win",
      rating: "5.4", number: 9, seasonTotal: 4,
    },
  };
  // Mirrors TEAMMATE_HAUL's real facts: the same, plus `goals` (his own
  // count for the match) — still no `matches`, which is what let it slip
  // past templates gated on "goals present, matches absent".
  const teammateHaul: FootballEvent = {
    ...teammateGoal, id: "teammate-haul", baseImportance: 38,
    facts: { ...teammateGoal.facts, goals: 2 },
  };

  const rng = mulberry32(9021);
  const sample = (event: FootballEvent, archetype: Archetype, n = 300) => {
    const seen = new Set<string>();
    for (let i = 0; i < n; i++) {
      const t = chooseTemplate(event, archetype, i % 2 === 0 ? "celebrate" : "hype", emptyMemory(), rng, false);
      if (t) seen.add(t.id);
    }
    return seen;
  };

  const fanIds = sample(teammateGoal, "fan");
  check(!fanIds.has("fan-goal") && !fanIds.has("fan-goal-2"),
    `a team-mate's goal never matches a "you"-scoped fan template (${[...fanIds].join(", ")})`);

  const selfIds = sample(teammateGoal, "teammate");
  check(!selfIds.has("self-goal") && !selfIds.has("self-goal-win"),
    `your own account never claims a team-mate's goal as its own (${[...selfIds].join(", ")})`);

  const tabIds = sample(teammateGoal, "tabloid");
  check(!tabIds.has("tb-goal"), `the tabloid never shouts YOUR name for a team-mate's goal (${[...tabIds].join(", ")})`);

  const agIds = sample(teammateGoal, "aggregator");
  check(!agIds.has("ag-goal"), `the aggregator never captions a team-mate's goal with YOUR name (${[...agIds].join(", ")})`);

  const bsIds = sample(teammateHaul, "broadsheet");
  check(!bsIds.has("bs-goal"), `the broadsheet never credits YOU for a team-mate's brace (${[...bsIds].join(", ")})`);

  const stIds = sample(teammateHaul, "stats");
  check(!stIds.has("st-goals"), `the stat page never credits YOU for a team-mate's brace (${[...stIds].join(", ")})`);

  const clubIds = sample(teammateHaul, "club");
  check(!clubIds.has("club-goal-plain"),
    `the club account never takes a bow on YOUR behalf for a team-mate's brace (${[...clubIds].join(", ")})`);
}

// ── The new mocking detector: real hate comments for a real bad game ───────
//
// Requested directly, verbatim: "how is that relevant to the game unless
// they were making fun of me — that's actually pretty interesting, I like
// the fact that you could have hate comments... zero goals, zero assists,
// 5.4 rating — because that is, in effect, more making fun of the
// situation." New `poor-showing` detector (detect/personal.ts's
// POOR_SHOWING) + the `fan-mock-flop*` templates (templates/social.ts).
{
  let c = newCareer(71);
  const fixture = c.fixtures.find(f => !f.played && f.week === c.week) ?? c.fixtures.find(f => !f.played)!;

  const badStats: MatchStats = {
    chances: 4, goals: 0, assists: 0, passes: 10, rating: 5.4, starMan: false,
    bossChange: 0, teamChange: 0, fansChange: -1, wage: 1, goalBonus: 0,
    sponsorPay: 0, totalCash: 1, homeScore: 1, awayScore: 0,
    goalEvents: [{ minute: 60, scorer: "Danny Reeves", isUserGoal: false, how: "cutback", distance: 8 }],
    minutes: 18,
  };
  const { career: badAfter } = creditMatchResult(c, fixture, badStats);
  const badRecord = buildMatchRecord(c, badAfter, fixture, badStats);
  const badEvents = detectMatch(badRecord, emptyMemory());
  const poor = badEvents.find(e => e.id === "poor-showing");
  check(!!poor, `a genuine 0-goal/0-assist/5.4-rated cameo raises poor-showing (${badEvents.map(e => e.id).join(", ")})`);
  if (poor) {
    check(poor.subject.kind === "you", "…about you specifically, not the match in general");
    check(Number(poor.facts.goalsN) === 0 && Number(poor.facts.assists) === 0,
      `…carrying the real 0/0 numbers (${poor.facts.goalsN}/${poor.facts.assists})`);
    check(poor.facts.rating === "5.4", `…and the real rating (${poor.facts.rating})`);
  }

  const goodStats: MatchStats = {
    chances: 4, goals: 1, assists: 1, passes: 20, rating: 7.8, starMan: true,
    bossChange: 0, teamChange: 0, fansChange: 1, wage: 1, goalBonus: 1,
    sponsorPay: 0, totalCash: 2, homeScore: 2, awayScore: 0, goalEvents: [], minutes: 90,
  };
  const { career: goodAfter } = creditMatchResult(c, fixture, goodStats);
  const goodRecord = buildMatchRecord(c, goodAfter, fixture, goodStats);
  check(!detectMatch(goodRecord, emptyMemory()).some(e => e.id === "poor-showing"),
    "a good personal game never raises poor-showing");

  const dnpStats: MatchStats = {
    chances: 0, goals: 0, assists: 0, passes: 0, rating: 0, starMan: false,
    bossChange: 0, teamChange: 0, fansChange: 0, wage: 0, goalBonus: 0,
    sponsorPay: 0, totalCash: 0, homeScore: 1, awayScore: 1, goalEvents: [], minutes: 0,
  };
  const { career: dnpAfter } = creditMatchResult(c, fixture, dnpStats);
  const dnpRecord = buildMatchRecord(c, dnpAfter, fixture, dnpStats);
  check(!detectMatch(dnpRecord, emptyMemory()).some(e => e.id === "poor-showing"),
    "a match you did not actually appear in (0 minutes) never raises poor-showing");

  // End to end, through the real pipeline: does an actual rendered post ever
  // carry the real numbers into the mocking sentence? Statistical, like the
  // rest of this file — the mocking template competes for a limited budget
  // against every other account's take on the same bad afternoon, so it is
  // not guaranteed on any one match.
  let found: string | null = null;
  for (let seed = 1; seed <= 60 && !found; seed++) {
    let career = newCareer(200 + seed);
    career = playOne(career, 9100 + seed, {
      goals: 0, assists: 0, rating: 5.2 + (seed % 5) * 0.1, minutes: 15 + (seed % 10),
      homeScore: 1, awayScore: 1, chances: 3,
    });
    const hit = mediaOf(career).posts.find(p => /\d goals, \d assists, [\d.]+ rating/.test(p.text));
    if (hit) found = hit.text;
  }
  check(!!found, `the real pipeline eventually renders the mocking template with real numbers (none of 60 seeds hit)`);
}

// ── Trending always shows a real platform's worth of tags, not just what ───
// ── the cycle happened to produce — reported directly: a quiet cycle only
// ever real-trended two labels, and a real feed never looks that empty.
{
  // A completely quiet cycle: nothing happened worth talking about at all.
  const quiet = buildTrends([], [], "cycle-quiet", 50);
  check(quiet.length >= 10, `even a dead-quiet cycle still shows at least ten trends (${quiet.length})`);
  check(quiet.every(t => t.volume > 0 && t.label.length > 0), "every padded-in trend still has a real label and a positive volume");
  check(quiet.every(t => !t.hot), "padding is never marked hot — nothing actually happened to earn that");
  check(new Set(quiet.map(t => t.label)).size === quiet.length, "no duplicate labels between the real trends and the padding");

  // A cycle with one real, important event — the real trend should still be
  // in the mix once padded up to ten, not pushed out by the filler.
  const busyEvents: FootballEvent[] = [{
    // A one-word name so surname() (grammar.ts) leaves it untouched — the
    // point here is checking the real trend survives padding, not the
    // separate name-shortening behaviour.
    id: "e1", subject: { kind: "you", name: "Strikerson" }, tags: ["derby"],
    baseImportance: 80, window: "instant", facts: {},
  }];
  const busy = buildTrends(busyEvents, [], "cycle-busy", 50);
  check(busy.length >= 10, `a cycle with one real event still pads up to ten (${busy.length})`);
  check(busy.some(t => t.label === "Strikerson" || t.label === "Derby Day"),
    `the real event's own trend survives the padding (${busy.map(t => t.label).join(", ")})`);

  // Deterministic: the same cycle id produces the same padded list, so the
  // ticker doesn't reshuffle itself on every re-render.
  const again = buildTrends([], [], "cycle-quiet", 50);
  check(JSON.stringify(quiet) === JSON.stringify(again), "the same cycle id always pads out to the same trends");
}

// ── One of each kind of post per match (Mikey, 26 Oct 2026) ──
// "Who is to blame?" came twice, each with a poll. Per match: one poll at
// most, and one post per kind of graphic per event; text may repeat a kind
// but never the same words.
{
  let multiPoll = 0, dupGraphic = 0, dupText = 0, cycles = 0;
  for (const seed of [11, 23, 37]) {
    const c = season(seed, 20);
    const byCycle = new Map<string, typeof c.media.posts>();
    for (const p of c.media?.posts ?? []) {
      const cyc = p.id.split(":")[0];
      (byCycle.get(cyc) ?? byCycle.set(cyc, []).get(cyc)!).push(p);
    }
    byCycle.forEach((ps) => {
      cycles++;
      const g = ps.map((p) => (p.graphic as { type?: string } | undefined)?.type).filter(Boolean) as string[];
      if (g.filter((t) => t === "poll" || t === "gotmPoll").length > 1) multiPoll++;
      const keys = ps.filter((p) => p.graphic && (p.graphic as { type: string }).type !== "goalVideo").map((p) => `${(p.graphic as { type: string }).type}|${p.eventId}`);
      if (new Set(keys).size !== keys.length) dupGraphic++;
      const texts = ps.map((p) => p.text);
      if (new Set(texts).size !== texts.length) dupText++;
    });
  }
  check(multiPoll === 0, `at most one poll a match (${multiPoll} of ${cycles} matches had more)`);
  check(dupGraphic === 0, `one post per kind of graphic per event (${dupGraphic} matches repeated one)`);
  check(dupText === 0, `no two posts with the same words in a match (${dupText})`);
}

// ── Praise needs something to praise (29 Dec 2026) ──
// An assist off the bench is tagged "goal" with goals: 0, and the club posted
// "Sam Carter. 0 goals. Take a bow, number 9."
{
  const cameo = (goals: number, assists: number) => ({
    id: "impact-sub", tags: ["goal", "assist", "positive"], subject: { kind: "you" },
    facts: { player: "Sam Carter", short: "Carter", number: 9, club: "Arsenal", goals, assists, minutes: 20, seasonTotal: 0 },
  }) as unknown as FootballEvent;
  const lines = (goals: number, assists: number) => {
    const ids = new Set<string>();
    for (const a of ["club", "stats", "broadsheet", "tabloid", "fan"] as Archetype[]) for (let i = 0; i < 200; i++) {
      const t = chooseTemplate(cameo(goals, assists), a, undefined as never, emptyMemory(), mulberry32(i + 1), false, new Set());
      if (t) ids.add(t.id);
    }
    return ids;
  };
  const praise = ["club-goal-plain", "st-goals", "bs-goal"], none = lines(0, 1), one = lines(1, 0);
  check(!praise.some(p => none.has(p)), `no goals, but praised for them: ${praise.filter(p => none.has(p)).join(", ")}`);
  check(praise.every(p => one.has(p)), `a goal is still praised (missing ${praise.filter(p => !one.has(p)).join(", ")})`);
  check(none.has("club-goal-assist") && !one.has("club-goal-assist"), "the assist line is for an assist");
}

if (problems.length) {
  console.log("FAIL");
  for (const p of problems) console.log("  ✗ " + p);
  process.exit(1);
}
console.log("PASS — the world reacts, in thirteen different voices, and remembers");
