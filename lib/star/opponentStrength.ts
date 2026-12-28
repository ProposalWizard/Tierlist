/**
 * ONE CLUB, ONE STRENGTH (28 Dec 2026: Man City were 72 in the Community Shield
 * and 85 in the league).
 *
 * A cup or European game keeps its opponent's strength on the fixture. In season 1
 * that fixture is made the moment the career starts, before the real squads have
 * arrived, so it kept the placeholder the league table starts with; the table was
 * put right when the squads came, the fixture never was.
 *
 * `clubStrengthNow` is the one answer: the league table's number for a club in your
 * league, else the same rating the cups and Europe read. `withLiveOpponents` puts it
 * on every game still to play (and on the European campaign's clubs), and gives the
 * SAME career back when nothing changed, so it can run after any change. Played games
 * keep the number they were played with. Internationals and one-off games (a farewell)
 * have their own strengths and are left alone. Pure. Test: tests/star/opponentStrength.mts.
 */
import type { CareerState } from "./types";
import { anyClubRating } from "./world";

export function clubStrengthNow(career: CareerState, club: string): number {
  const row = career.league.find((t) => t.name === club);
  return row ? row.strength : Math.round(anyClubRating(career, club));
}

export function withLiveOpponents(career: CareerState): CareerState {
  const euro = career.euroState;
  const inEurope = new Set((euro?.clubs ?? []).map((c) => c.name));
  const known = new Map<string, number>();
  const now = (club: string) => {
    let s = known.get(club);
    if (s === undefined) known.set(club, (s = clubStrengthNow(career, club)));
    return s;
  };
  let changed = false;
  const fixtures = career.fixtures.map((f) => {
    if (f.played || f.opponentStrength === undefined) return f;
    const ours = f.kind === "cup" || (f.kind === "europe" && (inEurope.has(f.opponent) || f.competition === "Super Cup"));
    if (!ours || now(f.opponent) === f.opponentStrength) return f;
    changed = true;
    return { ...f, opponentStrength: now(f.opponent) };
  });
  let euroState = euro;
  if (euro) {
    const clubs = euro.clubs.map((c) => (now(c.name) === c.strength ? c : { ...c, strength: now(c.name) }));
    const ties = euro.ties.map((t) => (t.result !== undefined || now(t.opponent) === t.opponentStrength ? t : { ...t, opponentStrength: now(t.opponent) }));
    if (clubs.some((c, i) => c !== euro.clubs[i]) || ties.some((t, i) => t !== euro.ties[i])) {
      changed = true;
      euroState = { ...euro, clubs, ties };
    }
  }
  return changed ? { ...career, fixtures, ...(euroState ? { euroState } : {}) } : career;
}
