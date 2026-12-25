// The 20 Premier League 2026/27 clubs (lib/star/clubs.ts PREMIER_LEAGUE_CLUBS: Hull, Ipswich, Coventry up;
// Burnley, West Ham, Wolves down). Each club fields TWO sides: "<short> Present" (FC 27 squad) and "<short> Past"
// (its best players FIFA 07 - FC 26, plus estimated pre-2006 legends from data/legends.mjs).
// espn = badge id (a.espncdn.com teamlogos/soccer/500/<id>.png, kept in .recordings only).
// Present managers: Man United from ucl-imperialism/data/managers.json (Pochettino, appointed mid-Nov 2026);
// the rest from lib/star/data/clubProfileData.ts RESEARCHED_VALUES_2026_10. Past managers: the club's iconic manager.
// 25 Dec 2026: Palace = Thomas Frank (since 16 Nov); Ipswich sacked Gary O'Neil on 20 Dec and had nobody by 25 Dec (the hard space keeps
// "NO MANAGER" whole on the card). CHECK BOTH AGAIN before the final render.
// standing 1-5 (engine: -1.5 .. +1.5 rating). Formations for the past are the manager's best-known shape.
export const CLUBS = [
  { key: "Arsenal", short: "Arsenal", sofifa: ["Arsenal"], lat: 51.555, lon: -0.108, c1: "#ef0107", c2: "#ffffff", espn: 359, ucl: "Arsenal",
    now: { coach: "Mikel Arteta", formation: "4-2-3-1", standing: 4 }, past: { coach: "Arsène Wenger", formation: "4-4-2", standing: 5 } },
  { key: "AFC Bournemouth", short: "Bournemouth", sofifa: ["AFC Bournemouth"], lat: 50.735, lon: -1.838, c1: "#da291c", c2: "#111111", espn: 349,
    now: { coach: "Marco Rose", formation: "4-2-3-1", standing: 3 }, past: { coach: "Eddie Howe", formation: "4-4-2", standing: 4 } },
  { key: "Liverpool", short: "Liverpool", sofifa: ["Liverpool"], lat: 53.431, lon: -2.961, c1: "#c8102e", c2: "#00b2a9", espn: 364, ucl: "Liverpool",
    now: { coach: "Andoni Iraola", formation: "4-2-3-1", standing: 3 }, past: { coach: "Jürgen Klopp", formation: "4-3-3", standing: 5 } },
  { key: "Leeds United", short: "Leeds", sofifa: ["Leeds United"], lat: 53.778, lon: -1.572, c1: "#f4f1e8", c2: "#1d428a", espn: 357,
    now: { coach: "Daniel Farke", formation: "4-2-3-1", standing: 3 }, past: { coach: "David O'Leary", formation: "4-4-2", standing: 4 } },
  { key: "Crystal Palace", short: "Palace", sofifa: ["Crystal Palace"], lat: 51.398, lon: -0.086, c1: "#1b458f", c2: "#c4122e", espn: 384,
    now: { coach: "Thomas Frank", formation: "3-4-2-1", standing: 3 }, past: { coach: "Steve Coppell", formation: "4-4-2", standing: 3 } },
  { key: "Brentford", short: "Brentford", sofifa: ["Brentford"], lat: 51.491, lon: -0.289, c1: "#e30613", c2: "#ffffff", espn: 337,
    now: { coach: "Keith Andrews", formation: "4-2-3-1", standing: 3 }, past: { coach: "Thomas Frank", formation: "4-3-3", standing: 4 } },
  { key: "Hull City", short: "Hull", sofifa: ["Hull City"], lat: 53.746, lon: -0.368, c1: "#f5a12d", c2: "#111111", espn: 306,
    now: { coach: "Sergej Jakirović", formation: "4-2-3-1", standing: 2 }, past: { coach: "Steve Bruce", formation: "3-5-2", standing: 3 } },
  { key: "Brighton & Hove Albion", short: "Brighton", sofifa: ["Brighton & Hove Albion"], lat: 50.862, lon: -0.083, c1: "#0057b8", c2: "#ffffff", espn: 331,
    now: { coach: "Fabian Hürzeler", formation: "4-2-3-1", standing: 4 }, past: { coach: "Graham Potter", formation: "3-4-2-1", standing: 3 } },
  { key: "Everton", short: "Everton", sofifa: ["Everton"], lat: 53.425, lon: -3.004, c1: "#003399", c2: "#ffffff", espn: 368,
    now: { coach: "David Moyes", formation: "4-2-3-1", standing: 3 }, past: { coach: "David Moyes", formation: "4-4-1-1", standing: 3 } },
  { key: "Newcastle United", short: "Newcastle", sofifa: ["Newcastle United"], lat: 54.976, lon: -1.622, c1: "#241f20", c2: "#ffffff", espn: 361,
    now: { coach: "Matthias Jaissle", formation: "4-3-3", standing: 3 }, past: { coach: "Kevin Keegan", formation: "4-4-2", standing: 4 } },
  { key: "Nottingham Forest", short: "Forest", sofifa: ["Nottingham Forest"], lat: 52.940, lon: -1.133, c1: "#dd0000", c2: "#ffffff", espn: 393,
    now: { coach: "Oliver Glasner", formation: "3-4-2-1", standing: 4 }, past: { coach: "Brian Clough", formation: "4-4-2", standing: 5 } },
  { key: "Ipswich Town", short: "Ipswich", sofifa: ["Ipswich Town"], lat: 52.055, lon: 1.145, c1: "#3a64a3", c2: "#ffffff", espn: 373,
    now: { coach: "No\u00a0manager", formation: "4-2-3-1", standing: 3 }, past: { coach: "George Burley", formation: "4-4-2", standing: 4 } },
  { key: "Manchester City", short: "Man City", sofifa: ["Manchester City"], lat: 53.483, lon: -2.200, c1: "#6cabdd", c2: "#1c2c5b", espn: 382, ucl: "Man City",
    now: { coach: "Enzo Maresca", formation: "4-2-3-1", standing: 3 }, past: { coach: "Pep Guardiola", formation: "4-3-3", standing: 5 } },
  { key: "Tottenham Hotspur", short: "Spurs", sofifa: ["Tottenham Hotspur"], lat: 51.604, lon: -0.066, c1: "#132257", c2: "#ffffff", espn: 367,
    now: { coach: "Roberto De Zerbi", formation: "4-2-3-1", standing: 4 }, past: { coach: "Harry Redknapp", formation: "4-4-2", standing: 3 } },
  { key: "Aston Villa", short: "Villa", sofifa: ["Aston Villa"], lat: 52.509, lon: -1.885, c1: "#670e36", c2: "#95bfe5", espn: 362, ucl: "Aston Villa",
    now: { coach: "Unai Emery", formation: "4-2-3-1", standing: 4 }, past: { coach: "Martin O'Neill", formation: "4-4-2", standing: 3 } },
  { key: "Chelsea", short: "Chelsea", sofifa: ["Chelsea"], lat: 51.482, lon: -0.191, c1: "#034694", c2: "#ffffff", espn: 363,
    now: { coach: "Xabi Alonso", formation: "3-4-2-1", standing: 5 }, past: { coach: "José Mourinho", formation: "4-3-3", standing: 5 } },
  { key: "Fulham FC", short: "Fulham", sofifa: ["Fulham FC", "Fulham"], lat: 51.475, lon: -0.222, c1: "#f4f1e8", c2: "#111111", espn: 370,
    now: { coach: "Álvaro Arbeloa", formation: "4-2-3-1", standing: 2 }, past: { coach: "Roy Hodgson", formation: "4-4-2", standing: 4 } },
  { key: "Sunderland", short: "Sunderland", sofifa: ["Sunderland"], lat: 54.915, lon: -1.388, c1: "#eb172b", c2: "#ffffff", espn: 366,
    now: { coach: "Régis Le Bris", formation: "4-2-3-1", standing: 3 }, past: { coach: "Peter Reid", formation: "4-4-2", standing: 3 } },
  { key: "Manchester United", short: "Man United", sofifa: ["Manchester United"], lat: 53.463, lon: -2.291, c1: "#da291c", c2: "#fbe122", espn: 360, ucl: "Man United",
    now: { coach: "Mauricio Pochettino", formation: "4-2-3-1", standing: 3 }, past: { coach: "Sir Alex Ferguson", formation: "4-4-2", standing: 5 } },
  { key: "Coventry City", short: "Coventry", sofifa: ["Coventry City"], lat: 52.448, lon: -1.496, c1: "#59cbe8", c2: "#ffffff", espn: 388,
    now: { coach: "Frank Lampard", formation: "4-2-3-1", standing: 3 }, past: { coach: "Gordon Strachan", formation: "4-4-2", standing: 3 } },
];

// The 40 sides, in island order (Past and Present of a club next to each other). id = index.
// Past sits a little west of the club's city, Present a little east, so the island keeps them neighbours.
export const SIDES = CLUBS.flatMap(c => ["past", "now"].map(era => ({
  key: `${c.short} ${era === "past" ? "Past" : "Present"}`, short: `${c.short} ${era === "past" ? "Past" : "Present"}`, club: c.key, clubShort: c.short, era,
  lat: c.lat + (era === "past" ? 0.001 : -0.001), lon: c.lon + (era === "past" ? -0.004 : 0.004),
  c1: c.c1, c2: c.c2, espn: c.espn, ...(era === "past" ? c.past : c.now),
})));
// the engine's CLUBS row shape: [key, short, lat, lon, c1, c2]
export const ENGINE_CLUBS = SIDES.map(s => [s.key, s.short, s.lat, s.lon, s.c1, s.c2]);
