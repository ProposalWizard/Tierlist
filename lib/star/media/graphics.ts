import type { SynthGoal } from "../goalClip/synth";
import type { CareerState } from "../types";
import { sortLeague } from "../season";
import { goldenBootRace, assistRace } from "../recognition";
import { MONTH_NAMES, faceOf, monthOfCareer, monthRace, playerOf } from "../potm";
import type {
  FootballEvent, GraphicKind, GraphicSpec, MatchRecord, StoryMemory,
} from "./types";
import { pick, surname, groupedGoalLines } from "./grammar";
import { FAKE_FACES } from "../fakeFaces";
import { divisionOf, leagueNameFor } from "../calendar";
import { labelFixesOn } from "./updateFlags";

/**
 * GRAPHIC DATA, NOT PICTURES.
 *
 * A template asks for a kind of graphic; this builds the typed payload for it
 * out of the record. Nothing here renders anything — the twelve React
 * components in components/star/media/Graphics.tsx do that, in the visual
 * language the rest of /star-dev already uses. No assets, no network, no canvas.
 *
 * Returns undefined rather than a half-filled card when the facts are not there.
 * A post with no graphic reads as a post; a graphic with blanks in it reads as a
 * bug.
 */

/**
 * WHICH GOALS A VIDEO POST PLAYS (Leo, 7 Oct 2026: actual videos in the feed,
 * showing the match's goals). Only goals that were seen have a recording
 * (GoalRecord.clipId). A post about one goal plays that goal; a post about
 * your goals plays yours; a post about the match (highlights, drama, a derby)
 * plays every goal seen, in order. A post about anything else — a manager, a
 * missed penalty, another club's match — plays nothing, and its picture has
 * no play button.
 */
export function clipsFor(e: FootballEvent, r: MatchRecord | null): string[] {
  if (!r) return [];
  const f = e.facts;
  if (typeof f.club === "string" && f.club !== r.club) return [];
  if (e.tags.includes("manager") || e.id === "cheeky-miss" || e.subject.kind === "manager") return [];
  const seen = r.goals.filter(g => g.clipId);
  if (seen.length === 0) return [];
  const ids = (gs: typeof seen) => gs.map(g => g.clipId as string);
  // A post about one goal, one man's goals or your goals plays exactly those
  // — and nothing when they were not seen. Never somebody else's goal in
  // their place.
  const minute = typeof f.minute === "number" ? f.minute : undefined;
  if (minute !== undefined) {
    const g = seen.find(x => x.minute === minute && (e.subject.kind !== "you" || x.isUser));
    return g ? ids([g]) : [];
  }
  if (typeof f.scorer === "string") return ids(seen.filter(x => x.scorer === f.scorer));
  if (e.subject.kind === "teammate") return ids(seen.filter(x => !x.isUser && x.scorer === e.subject.name));
  if (e.subject.kind === "you" && e.tags.includes("goal")) return ids(seen.filter(x => x.isUser));
  // A post about the match as a whole: every goal that was seen.
  return ids(seen);
}

/**
 * A post about ANOTHER club's match (the England tab): the goals to make a
 * video of (lib/star/goalClip/synth.ts), from the event's `goalVideos` fact
 * (detect/league.ts). Never for your own match — those are real recordings.
 */
export function synthFor(e: FootballEvent, r: MatchRecord | null): SynthGoal[] {
  const raw = e.facts.goalVideos;
  if (typeof raw !== "string") return [];
  if (r && e.facts.club === r.club) return [];
  try {
    const list = JSON.parse(raw) as SynthGoal[];
    return Array.isArray(list) ? list.filter(g => g && typeof g.seed === "string").slice(0, 4) : [];
  } catch { return []; }
}

/**
 * YOUR MATCH'S HIGHLIGHTS, EVERY GOAL (Leo, 8 Oct 2026: "after every game
 * there is ALWAYS at MINIMUM the highlights of the game (all the goals) as
 * well as some videos of your highlights and goals").
 *
 * The recorded goals play their recordings; every goal that was not seen
 * (the other side's, a team-mate's in the hidden ninety minutes) is made by
 * goalClip/synth.ts. `which` picks every goal, or yours (scored or set up).
 */
export function matchReel(r: MatchRecord, which: "all" | "yours", you?: string): { clips: string[]; synth: SynthGoal[] } {
  const home = r.home ? r.club : r.opponent;
  const away = r.home ? r.opponent : r.club;
  const last = (n: string) => n.trim().split(/\s+/).pop() || n; // only for the seed: a goal already in a save must keep its video
  const clips: string[] = [];
  const synth: SynthGoal[] = [];
  const ours = r.goals.filter(g => which === "all" || g.isUser || (!!you && g.assist === you));
  for (const g of ours) {
    if (g.clipId) { clips.push(g.clipId); continue; }
    const sa = g.scoreAfter;
    synth.push({
      home, away, scorer: g.scorer, scorerShort: surname(g.scorer), scorerHome: r.home, minute: g.minute,
      ...(sa ? { scoreAfter: (r.home ? [sa.us, sa.them] : [sa.them, sa.us]) as [number, number] } : {}),
      seed: `${r.season}.${r.week}u${g.minute}${last(g.scorer)}`,
    });
  }
  if (which === "all") {
    for (const g of r.oppGoals ?? []) {
      const name = g.scorer || r.opponent;
      synth.push({
        home, away, scorer: name, scorerShort: g.scorer ? surname(g.scorer) : r.opponent, scorerHome: !r.home,
        minute: g.minute,
        seed: `${r.season}.${r.week}t${g.minute}`,
      });
    }
  }
  return { clips, synth };
}

/**
 * FOOTBALL TWITTER: one made goal for each recorded clip in `clips`, in the
 * same order (GoalVideo plays it when this phone does not have that
 * recording, e.g. a save opened on another device). Built from the match's
 * own goals, exactly as matchReel builds the goals nobody recorded.
 */
export function standInsFor(r: MatchRecord, clips: string[]): SynthGoal[] {
  const home = r.home ? r.club : r.opponent;
  const away = r.home ? r.opponent : r.club;
  const last = (n: string) => n.trim().split(/\s+/).pop() || n; // only for the seed: a goal already in a save must keep its video
  const out: SynthGoal[] = [];
  for (const id of clips) {
    const g = r.goals.find(x => x.clipId === id);
    if (!g) return [];
    const sa = g.scoreAfter;
    out.push({
      home, away, scorer: g.scorer, scorerShort: surname(g.scorer), scorerHome: r.home, minute: g.minute,
      ...(sa ? { scoreAfter: (r.home ? [sa.us, sa.them] : [sa.them, sa.us]) as [number, number] } : {}),
      seed: `${r.season}.${r.week}u${g.minute}${last(g.scorer)}`,
    });
  }
  return out;
}

/**
 * FOOTBALL TWITTER: a TikTok / clips page's video of YOUR goals in this
 * match (recorded where seen, made where not), so its post always has a
 * goal to play. Undefined when the match had none of your goals.
 */
export function yourGoalsVideo(r: MatchRecord, youName: string, title: string): GraphicSpec | undefined {
  const scored: MatchRecord = { ...r, goals: r.goals.filter(g => g.isUser) };
  const reel = matchReel(scored, "yours", youName);
  if (!reel.clips.length && !reel.synth.length) return undefined;
  const standIn = reel.clips.length ? standInsFor(r, reel.clips) : [];
  return {
    type: "goalVideo", title, clips: reel.clips,
    ...(reel.synth.length ? { synth: reel.synth } : {}),
    ...(standIn.length ? { standIn } : {}),
  };
}

export function buildGraphic(
  kind: GraphicKind,
  e: FootballEvent,
  r: MatchRecord | null,
  career: CareerState,
  memory: StoryMemory,
  rng: () => number,
): GraphicSpec | undefined {
  const f = e.facts;
  const you = `${career.player.firstName} ${career.player.lastName}`;

  switch (kind) {
    case "scoreline": {
      if (!r) return undefined;
      const home = r.home ? r.club : r.opponent;
      const away = r.home ? r.opponent : r.club;
      // Every goal on the record is one of ours — the opponent's are simulated
      // and never named — so they all belong to whichever side we are. A
      // scorer's own name once, every minute after it — not a separate line
      // per goal (see groupedGoalLines).
      const ours = groupedGoalLines(r.goals, g => surname(g.scorer), g => g.minute)
        .map(({ scorer, minutes }) => `${scorer} ${minutes.map(m => `${m}'`).join(", ")}`);
      return {
        type: "scoreline",
        home, away,
        hs: r.home ? r.score.us : r.score.them,
        as: r.home ? r.score.them : r.score.us,
        competition: r.competition,
        homeScorers: r.home ? ours : [],
        awayScorers: r.home ? [] : ours,
      };
    }

    case "breaking":
      return {
        type: "breaking",
        strapline: pick(["BREAKING", "JUST IN", "CONFIRMED", "DEVELOPING"], rng),
        headline: String(f.headline ?? headlineFor(e, you)),
      };

    case "playerCard": {
      const rows = [
        { label: "Goals", value: String(f.goals ?? r?.you.goals ?? 0), highlight: Number(f.goals ?? 0) > 0 },
        { label: "Assists", value: String(f.assists ?? r?.you.assists ?? 0) },
        { label: "Season", value: `${r?.you.seasonGoals ?? career.seasonStats.goals} G / ${r?.you.seasonAssists ?? career.seasonStats.assists} A` },
      ];
      return {
        type: "playerCard",
        name: you,
        number: career.squadNumber ?? 0,
        position: career.player.position,
        rating: r?.you.rating ?? 7,
        rows,
        context: matchContext(r, e),
      };
    }

    case "statLine": {
      const rows = statRows(e, r, memory);
      if (!rows.length) return undefined;
      // Whose card is this? The event knows — a club unbeaten run headed with
      // the player's name reads as though he personally did not concede.
      const aboutYou = e.subject.kind === "you" || e.subject.kind === "teammate";
      return {
        type: "statLine",
        title: aboutYou ? String(f.player ?? you) : String(f.club ?? you),
        rows,
        context: matchContext(r, e),
      };
    }

    case "tableSnippet": {
      const sorted = sortLeague(career.league);
      const i = Math.max(0, sorted.findIndex(t => t.name === career.player.club));
      const from = Math.max(0, Math.min(i - 2, sorted.length - 5));
      return {
        type: "tableSnippet",
        highlight: career.player.club,
        rows: sorted.slice(from, from + 5).map((t, k) => ({
          pos: from + k + 1,
          name: t.name,
          played: t.played,
          gd: t.goalsFor - t.goalsAgainst,
          points: t.points,
        })),
      };
    }

    case "topScorers": {
      // One card, two charts. Assist King reads the same way as Golden Boot —
      // a ranked list with you picked out of it — so it is the same graphic
      // with a different race and a different number pulled off each row,
      // decided by which detector actually fired.
      // `Scorer.goals` is a generic count, not literally goals — assistRace
      // fills it with each player's assist total, the same field golden boot
      // fills with goals. One shape, whichever race actually fired.
      const isAssists = e.id === "assist-king-race";
      const race = (isAssists ? assistRace(career) : goldenBootRace(career)).slice(0, 5);
      if (!race.length) return undefined;
      return {
        type: "topScorers",
        title: isAssists ? "Assist King" : "Golden Boot",
        highlight: you,
        rows: race.map(s => ({ label: s.isYou ? you : s.name, value: String(s.goals), highlight: s.isYou })),
      };
    }

    case "potmNominees": {
      if (!r) return undefined;
      // `monthRace`, not `voteMonth`. The shortlist is published before the
      // panel sits, so it is ordered by what the month's football actually was
      // — and using the vote here would leak its result a round early.
      // Straight off the record. Recomputing it here is what broke this card:
      // `r.week` is the CAREER week, which is not the fixture's week once a cup
      // tie has been played, so the month came out wrong and the race came back
      // empty. The record already decided which month this is — see potmRace.
      const month = r.potmRace?.month;
      if (month === undefined) return undefined;
      const race = monthRace(career, month).slice(0, 8);
      // Four names is not a shortlist, it is a table with gaps in it. Early in a
      // month, or after a weekend of goalless draws, there genuinely are not
      // eight people who scored or made one, and a grid half full of blanks
      // reads as a bug.
      if (race.length < 6) return undefined;
      return {
        type: "potmNominees",
        month: MONTH_NAMES[month],
        // The division this career plays in: the card said "Premier League
        // nominees" for every division (22 Oct 2026).
        ...(labelFixesOn() ? { league: leagueNameFor(divisionOf(career)) } : {}),
        nominees: race.map(c => ({
          name: c.name, club: c.club, goals: c.goals, assists: c.assists, isYou: c.isYou,
          // A photograph for the real footballers. For you: the one you took if
          // you took one, and the back of your shirt if you did not.
          ...(c.isYou ? yourFace(career) : { face: faceOf(career, c.name, c.club) }),
          id: c.isYou ? "you" : (playerOf(career, c.name, c.club)?.id ?? `${c.club}|${c.name}`),
        })),
      };
    }

    case "potmWinner": {
      const month = String(f.month ?? "");
      const isYou = e.id === "potm-won";
      // The name a goal was filed under, which is a surname and sometimes an
      // initial and a surname.
      const filed = isYou ? career.player.lastName : String(f.winner ?? "");
      const club = isYou ? career.player.club : String(f.winnerClub ?? career.player.club);
      if (!month || !filed) return undefined;

      // …and the name his club knows him by, which is the one worth setting at
      // this size. "ERLING HAALAND", not "HAALAND", and certainly not "E."
      const known = isYou ? undefined : playerOf(career, filed, club);
      const full = isYou ? `${career.player.firstName} ${career.player.lastName}` : (known?.name ?? filed);
      const lastName = surname(full);
      // A lone initial is not a first name — it is the absence of one, and it
      // reads worse above a surname than nothing does.
      const head = full.trim().slice(0, -lastName.length).trim();
      const firstName = /^[A-Z]\.?$/.test(head) ? "" : head;

      return {
        type: "potmWinner",
        month, firstName, lastName, club,
        goals: Number(f.goals ?? 0),
        assists: Number(f.assists ?? 0),
        isYou,
        ...(isYou ? yourFace(career) : { face: known?.image }),
        id: isYou ? "you" : (known?.id ?? `${club}|${filed}`),
        ...(!isYou && f.place !== undefined ? { yourPlace: Number(f.place) } : {}),
      };
    }

    case "hatTrick": {
      const minutes = (r?.goals ?? []).filter(g => g.isUser).map(g => g.minute);
      if (minutes.length < 3) return undefined;
      return { type: "hatTrick", name: you, minutes };
    }

    case "transfer":
      if (!f.to && !f.club) return undefined;
      return {
        type: "transfer",
        player: you,
        from: String(f.from ?? career.player.club),
        to: String(f.to ?? f.club ?? career.player.club),
        fee: f.feeText ? String(f.feeText) : undefined,
      };

    case "trophy":
      return {
        type: "trophy",
        competition: String(f.competition ?? (labelFixesOn() ? r?.competition ?? leagueNameFor(divisionOf(career)) : "Premier League")),
        club: String(f.club ?? career.player.club),
        season: Number(f.season ?? career.season),
      };

    case "poll": {
      const options = pollOptions(e, career, rng);
      if (options.length < 2) return undefined;
      const votes = options.map(() => 5 + Math.floor(rng() * 60));
      return { type: "poll", question: pollQuestion(e), options, votes };
    }

    case "thumbnail": {
      const clips = clipsFor(e, r);
      const synth = clips.length ? [] : synthFor(e, r);
      const n = clips.length || synth.length;
      return {
        type: "thumbnail",
        title: headlineFor(e, you).toUpperCase(),
        // A video of more than one goal is a highlights reel, whatever the post is about.
        badge: n > 1 ? "HIGHLIGHTS" : e.tags.includes("goal") ? "GOAL" : e.tags.includes("shame") ? "REACTION" : "HIGHLIGHTS",
        ...(clips.length ? { clips } : {}),
        ...(synth.length ? { synth } : {}),
      };
    }

    case "goalVideo": {
      // The club's own goal post (TV pictures) and a fan's phone video: only
      // when the goal was recorded. No recording, no graphic: the post stays
      // the plain words it always was.
      const clips = clipsFor(e, r);
      const synth = clips.length ? [] : synthFor(e, r);
      if (!clips.length && !synth.length) return undefined;
      return { type: "goalVideo", title: headlineFor(e, you).toUpperCase(), clips, ...(synth.length ? { synth } : {}) };
    }

    case "teamOfTheWeek": {
      const squad = career.squad ?? [];
      if (squad.length < 6) return undefined;
      const picks = squad.slice(0, 5).map(p => ({
        name: p.name, position: p.position, note: `${p.seasonGoals}G ${p.seasonAssists}A`, isYou: false,
      }));
      return {
        type: "teamOfTheWeek",
        formation: "4-3-3",
        players: [
          { name: you, position: career.player.position, note: `${r?.you.goals ?? 0}G ${r?.you.assists ?? 0}A`, isYou: true },
          ...picks,
        ],
      };
    }
  }
  return undefined;
}

/**
 * What these numbers are FROM. "v Crystal Palace (H)", or "Last 3 matches".
 *
 * ── It has to answer the question the card actually raises ──
 *
 * The first version of this labelled EVERY card with the match, because the bug
 * it was fixing was a card of today's numbers sitting under a sentence about a
 * run. That fix was right for the cards it was looking at and a lie for the
 * others: a card reading "Goals 7 / Over 3 matches" is a RUN, and stamping
 * "v Liverpool (A)" on it says those seven went in at Anfield on Saturday.
 * Reported as exactly that.
 *
 * So it reads the same fact the rows are built from. `matches` present means the
 * numbers span a run and the label says so; absent means they are this
 * afternoon's and the label names the match.
 */
/**
 * What goes in your tile.
 *
 * One place, because the shortlist and the winner card both ask and answering it
 * twice is how the two of them end up disagreeing about whether you have a
 * photograph. `own` is what tells the renderer this is a picture with a room
 * behind it rather than a cut-out on transparent.
 */
export function yourFace(career: CareerState): { face: string; own: true } | { face: string } | { number: number } {
  const portrait = career.player.portrait;
  if (!portrait) return { number: career.squadNumber ?? 0 };
  // A fake face is composed the exact same stylised, game-render way every
  // OTHER player's cut-out already is — `own` exists specifically to flag a
  // REAL uploaded photo (different lighting, a real background) as the one
  // that needs correcting to fit in; a fake face doesn't need it any more
  // than anyone else's does.
  return FAKE_FACES.includes(portrait) ? { face: portrait } : { face: portrait, own: true };
}

function matchContext(r: MatchRecord | null, e?: FootballEvent): string | undefined {
  const over = e?.facts.matches;
  if (over !== undefined) {
    const n = Number(over);
    return Number.isFinite(n) && n > 1 ? `Last ${n} matches` : undefined;
  }
  if (!r) return undefined;
  return `v ${r.opponent} (${r.home ? "H" : "A"})`;
}

function statRows(e: FootballEvent, r: MatchRecord | null, _memory: StoryMemory) {
  const f = e.facts;
  const rows: { label: string; value: string; highlight?: boolean }[] = [];
  if (f.goals !== undefined) rows.push({ label: "Goals", value: String(f.goals), highlight: true });
  if (f.assists !== undefined) rows.push({ label: "Assists", value: String(f.assists) });
  if (f.matches !== undefined) rows.push({ label: "Over", value: `${f.matches} match${Number(f.matches) === 1 ? "" : "es"}` });
  if (f.milestone !== undefined) rows.push({ label: "Milestone", value: String(f.milestone), highlight: true });
  if (f.average !== undefined) rows.push({ label: "Avg rating", value: String(f.average) });
  if (rows.length === 1 && rows[0].label === "Over") {
    // "Over: 5 matches" on its own is a caption, not a card — and pairing it
    // with "Unbeaten: 5" is the same number twice. It becomes the one row it
    // was always trying to be.
    // A drought belongs to a player and a winless run to a club, and calling
    // either of them "Unbeaten" — which is what everything fell through to —
    // says the opposite of what happened.
    const label = e.id.includes("clean-sheet") ? "Clean sheets"
      : e.id.includes("drought") ? "Without a goal"
      : e.id.includes("losing") ? "Without a win"
      : e.id.includes("winning") ? "Wins in a row"
        : "Unbeaten";
    rows[0] = { label, value: String(f.matches), highlight: true };
  }
  if (rows.length === 0 && r) {
    rows.push({ label: "Rating", value: r.you.rating.toFixed(1), highlight: r.you.rating >= 8 });
    rows.push({ label: "Season", value: `${r.you.seasonGoals} G / ${r.you.seasonAssists} A` });
  }
  return rows.slice(0, 4);
}

/** A fact is there to print: not missing, not blank, not NaN. */
function present(v: unknown): boolean {
  return v !== undefined && v !== null && v !== "" && !(typeof v === "number" && !Number.isFinite(v));
}

/**
 * The headline, never with a hole in it. Every case below names facts; an
 * event without one of them (another club's account reacting to an event
 * with no scoreline, seen 11 Oct 2026: "Brighton & Hove Albion
 * undefined-undefined undefined") falls back to a plain line built only
 * from what it does have.
 */
function headlineFor(e: FootballEvent, you: string): string {
  const line = headlineFrom(e, you);
  if (!/undefined|NaN|null/.test(line)) return line;
  const f = e.facts;
  const short = String(f.short ?? surname(you));
  if (present(f.headline)) return String(f.headline);
  if (e.tags.includes("goal")) return `${present(f.scorer) ? surname(String(f.scorer)) : short} scores`;
  if (e.tags.includes("transfer")) return "Transfer news";
  if (e.tags.includes("manager")) return "Manager news";
  return present(f.club) ? String(f.club) : short;
}

function headlineFrom(e: FootballEvent, you: string): string {
  const f = e.facts;
  const short = String(f.short ?? surname(you));
  switch (e.id) {
    case "hat-trick": return `${short} hat-trick`;
    case "four-goals": return `${short} scores four`;
    case "five-goals": return `${short} scores five`;
    case "late-winner": return `${short} wins it at ${f.minute}`;
    case "screamer": return `${f.distance}-yard strike`;
    case "trophy": case "champions": return `${f.club} are champions`;
    case "relegated": return `${f.club} relegated`;
    case "transfer-done": return `${short} joins ${f.to}`;
    case "manager-sacked": return `${f.manager} sacked`;
    case "derby-win": return `Derby won`;
    case "comeback": return `${f.deficit} down and won`;
    // Career-level news, not match news — `f.us`/`f.them`/`f.opponent` are
    // scoreline facts a career moment never carries, so the default below
    // rendered "Club undefined-undefined undefined" for every award.
    case "award-won": return String(f.award ?? `${short} wins an award`);
    case "ballon-dor": return `${short} wins the Golden Ball`;
    default: return `${f.club} ${f.us}-${f.them} ${f.opponent}`;
  }
}

function pollQuestion(e: FootballEvent): string {
  if (e.tags.includes("shame")) return "Who's to blame?";
  if (e.tags.includes("manager")) return "Right call?";
  if (e.tags.includes("goal")) return "Goal of the season so far?";
  return "Your verdict?";
}

function pollOptions(e: FootballEvent, career: CareerState, rng: () => number): string[] {
  const you = career.player.lastName;
  if (e.tags.includes("shame")) return ["The manager", "The players", "The board", "All of it"];
  if (e.tags.includes("manager")) return ["Long overdue", "Harsh", "Too late"];
  if (e.tags.includes("goal")) return [you, "Someone else", "Not even close"];
  return ["Deserved it", "Got away with it", "Nothing in it"];
}
