#!/usr/bin/env node
/**
 * MATCHDAY GOALS — every goal of one real match, as data the goal recreation
 * page (/star-goal-recreate2-dev) plays in our 3D world.
 *
 *   node scripts/matchday/goals.mjs <espnEventId> [--out goals.json]
 *
 * Source: ESPN's public match summary (keyEvents). Each scoring event carries
 * the shot spot (fieldPositionX/Y, Opta-style 0..100, attacking towards x = 100,
 * y < 50 = the attacker's RIGHT) and where it crossed the line (goalPositionY),
 * plus a sentence ("right footed shot from the centre of the box to the bottom
 * left corner. Assisted by X with a cross following a corner") that gives the
 * body part, the height, the assist type and the set piece.
 * When ESPN has no spot for a goal, the sentence's zone is turned into a spot
 * (ZONES below). Understat was not needed: ESPN carries the spot live, minutes
 * after the goal, and Understat lags.
 *
 * Output pitch frame = lib/star/play3d's: metres, x across (0..68, goal centre
 * CX = 34, the attacker's right is +x), y out from the goal line (y = 0), z up.
 */
import fs from "node:fs";

const CX = 34, PITCH_W = 68, LEN = 105, GOAL_W = 7.32;
const args = process.argv.slice(2);
const id = args.find((a) => /^\d+$/.test(a));
const outI = args.indexOf("--out");
const out = outI >= 0 ? args[outI + 1] : null;
const league = (args.find((a) => a.startsWith("--league=")) || "--league=eng.1").slice(9);
if (!id) { console.error("usage: node scripts/matchday/goals.mjs <espnEventId> [--out goals.json] [--league=eng.1]"); process.exit(2); }

/** TV abbreviations (ESPN's own are sometimes ambiguous: "MAN" for United). */
const ABBR = {
  "Manchester United": "MUN", "Manchester City": "MCI", "Newcastle United": "NEW", "Brentford": "BRE",
  "Arsenal": "ARS", "Chelsea": "CHE", "Liverpool": "LIV", "Tottenham Hotspur": "TOT", "Aston Villa": "AVL",
  "Everton": "EVE", "West Ham United": "WHU", "Brighton & Hove Albion": "BHA", "Crystal Palace": "CRY",
  "Fulham": "FUL", "AFC Bournemouth": "BOU", "Nottingham Forest": "NFO", "Wolverhampton Wanderers": "WOL",
  "Leeds United": "LEE", "Sunderland": "SUN", "Burnley": "BUR", "Coventry City": "COV", "Ipswich Town": "IPS", "Hull City": "HUL",
};
/** Kit colours only (no badges). pattern: the play3d shirt pattern (style3d/toon/kitPattern.ts). */
const KITS = {
  "Manchester United": { shirt: "#da020e", trim: "#ffffff", shorts: "#ffffff", socks: "#111111" },
  "Newcastle United": { shirt: "#f4f4f4", trim: "#111111", shorts: "#111111", socks: "#111111", pattern: { kind: "stripes", colour: "#111111" } },
  "Brentford": { shirt: "#e30613", trim: "#ffffff", shorts: "#111111", socks: "#e30613", pattern: { kind: "stripes", colour: "#f4f4f4" } },
  "Manchester City": { shirt: "#6cabdd", trim: "#ffffff", shorts: "#ffffff", socks: "#6cabdd" },
  "Arsenal": { shirt: "#ef0107", trim: "#ffffff", shorts: "#ffffff", socks: "#ef0107" },
  "Liverpool": { shirt: "#c8102e", trim: "#ffffff", shorts: "#c8102e", socks: "#c8102e" },
  "Chelsea": { shirt: "#034694", trim: "#ffffff", shorts: "#034694", socks: "#ffffff" },
};

const fetchJson = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(`${r.status} ${u}`); return r.json(); };
const sum = await fetchJson(`https://site.api.espn.com/apis/site/v2/sports/soccer/${league}/summary?event=${id}`);
const comp = sum.header.competitions[0];
const teamOf = (c) => {
  const name = c.team.displayName;
  const col = (h, d) => (h && /^[0-9a-f]{6}$/i.test(h) ? `#${h}` : d);
  const kit = KITS[name] ?? { shirt: col(c.team.color, "#dddddd"), trim: col(c.team.alternateColor, "#111111") };
  return { id: c.team.id, name, abbr: ABBR[name] ?? (c.team.abbreviation || name.slice(0, 3)).toUpperCase(), kit, score: Number(c.score ?? 0) };
};
const home = teamOf(comp.competitors.find((c) => c.homeAway === "home"));
const away = teamOf(comp.competitors.find((c) => c.homeAway === "away"));
// a kit clash (both shirts near the same colour): the away side wears a change kit in ESPN's second colour
{
  const rgb = (x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16));
  const d = (p, q) => Math.hypot(...rgb(p).map((v, i) => v - rgb(q)[i]));
  if (d(home.kit.shirt, away.kit.shirt) < 120) {
    const alt = comp.competitors.find((c) => c.homeAway === "away").team.alternateColor;
    const shirt = alt && /^[0-9a-f]{6}$/i.test(alt) && d(`#${alt}`, home.kit.shirt) > 120 ? `#${alt}` : "#1f2937";
    away.kit = { shirt, trim: "#ffffff", shorts: shirt, socks: shirt };
    away.changeKit = true;
  }
}

/** ESPN's zone words → an Opta-style spot (x towards goal, y < 50 = attacker's right), used when the event has no spot. */
const ZONES = [
  [/very close range/, [96, 50]], [/six yard box/, [95.5, 50]], [/centre of the box/, [88, 50]],
  [/right side of the box/, [88, 34]], [/left side of the box/, [88, 66]], [/outside the box/, [78, 50]],
  [/long range/, [72, 50]], [/difficult angle/, [95, 20]],
];
const sideShift = (t) => (/on the left|left side/.test(t) ? 16 : /on the right|right side/.test(t) ? -16 : 0);

/** The words for where it went in, and a point in the goal mouth (x across, z up). */
function goalMouth(text, gy) {
  const m = text.match(/to the (high centre of the goal|centre of the goal|(?:top|bottom) (?:left|right) corner|(?:top|bottom|high|low) centre)/);
  const words = m ? m[1].replace(" of the goal", "").replace(" corner", "") : "centre";
  const top = /top|high/.test(words), bottom = /bottom|low/.test(words);
  // goalPositionY: Opta 0..100 across the pitch, the posts at 50 ± 5.4
  let x;
  if (typeof gy === "number") x = CX + ((50 - gy) / 100) * PITCH_W;
  else x = CX + (/left/.test(words) ? -1 : /right/.test(words) ? 1 : 0) * (GOAL_W / 2 - 0.6);
  // into a corner: at least near the post
  const half = GOAL_W / 2 - 0.35;
  if (/left|right/.test(words) && Math.abs(x - CX) < 2.2) x = CX + Math.sign((x - CX) || (/left/.test(words) ? -1 : 1)) * 2.4;
  x = Math.max(CX - half, Math.min(CX + half, x));
  const z = top ? 2.05 : bottom ? 0.25 : 1.05;
  return { words, x: +x.toFixed(2), z };
}

let h = 0, a = 0;
const goals = [];
for (const k of sum.keyEvents ?? []) {
  if (!k.scoringPlay) continue;
  const text = k.text ?? "";
  if (/disallowed|ruled out/i.test(text)) continue;
  const type = k.type?.text ?? "";
  const own = /own goal/i.test(type) || /^Own Goal/i.test(text);
  const pen = /penalty/i.test(type) || /converts the penalty/.test(text);
  const isHome = k.team?.id === home.id;
  if (isHome) h++; else a++;
  // ESPN's team on an own goal is the team that BENEFITS
  const team = isHome ? home : away;
  const scorerName = k.participants?.[0]?.athlete?.displayName ?? text.match(/Goal by ([^,]+)/)?.[1] ?? "?";
  const assister = !own && k.participants?.[1]?.athlete?.displayName ? k.participants[1].athlete.displayName : null;
  const bodyPart = /header/i.test(type) || / header /.test(text) ? "header" : /left footed/.test(text) ? "left foot" : /right footed/.test(text) ? "right foot" : "right foot";
  const situation = own ? "own goal" : pen ? "penalty" : /free kick|free-kick/i.test(type + " " + text) && !/following a set piece|won a free kick/.test(text) ? "free kick"
    : /following a corner/.test(text) || /corner/.test(text.split("Assisted")[1] ?? "") ? "corner"
    : /set piece/.test(text) ? "set piece" : /fast break/.test(text) ? "fast break" : "open play";
  const assistType = !assister ? (situation === "corner" ? "corner" : "none") : /with a cross/.test(text) ? "cross" : /through ball/.test(text) ? "through ball"
    : /headed pass/.test(text) ? "headed pass" : situation === "corner" ? "corner" : "pass";
  // the spot (Opta-style) → our pitch
  let ox = k.fieldPositionX, oy = k.fieldPositionY, fromText = false;
  if (pen) { ox = 88.5; oy = 50; }
  if (typeof ox !== "number" || typeof oy !== "number" || (ox === 0 && oy === 0)) {
    const z = ZONES.find(([re]) => re.test(text));
    [ox, oy] = z ? z[1] : [88, 50];
    oy += sideShift(text);
    fromText = true;
  }
  const start = { x: +(CX + ((50 - oy) / 100) * PITCH_W).toFixed(2), y: +(((100 - ox) / 100) * LEN).toFixed(2) };
  if (pen) { start.x = CX; start.y = 11; }
  const gm = goalMouth(text, k.goalPositionY);
  goals.push({
    minute: k.clock?.displayValue ?? "", period: k.period?.number ?? 1,
    team: team.name, teamAbbr: team.abbr, side: isHome ? "home" : "away",
    scorerName, assister, bodyPart, situation, assistType,
    startXY: start, spotFromText: fromText,
    goalMouthTarget: gm.words, goalMouth: { x: gm.x, z: gm.z },
    score: { home: h, away: a }, text,
  });
}
const res = { event: id, league, home, away, status: comp.status?.type?.name ?? "", date: comp.date, goals, made: new Date().toISOString() };
const json = JSON.stringify(res, null, 2);
if (out) { fs.writeFileSync(out, json); console.error(`${goals.length} goals → ${out} (${home.abbr} ${h}–${a} ${away.abbr}, ${res.status})`); }
else process.stdout.write(json + "\n");
