/**
 * The story as a page anyone can read on a phone: the idea, the people, the chapters, the endings, and every scene
 * of the script with its answers to tap. Built straight from lib/star/storyMode/script/*.txt, so it is never out of date.
 *   node scripts/story-mode/page.mjs <out.html>
 */
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const dir = join(root, "lib/star/storyMode/script");
const out = process.argv[2] ?? "/tmp/half-each.html";
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/* ── the faces ─────────────────────────────────────────────────────────── */
const SK = { light: "#e9b995", pale: "#f2cdb2", olive: "#dba67c", brown: "#7a4d33", red: "#e2a48a" };
const F = {
  you: { n: "Jamie", bg: "#5f7f8c", skin: SK.olive, hair: "#2f211a", style: "messy", top: "#8b9298" },
  marv: { n: "Marv", bg: "#c2702a", skin: SK.pale, hair: "#d3631d", style: "mop", top: "#2f4a3b", freckles: 1, grin: 1, long: 1 },
  dad: { n: "Dad", bg: "#6d7a5a", skin: SK.olive, hair: "#4a3f38", style: "thin", top: "#26324a", stubble: "#8d847c" },
  mum: { n: "Mum", bg: "#a5607a", skin: SK.olive, hair: "#33231c", style: "clip", top: "#1d1d20", lash: 1 },
  cass: { n: "Cass", bg: "#6f8a4b", skin: SK.pale, hair: "#cf6a26", style: "pony", top: "#3f5a38", freckles: 1, lash: 1 },
  len: { n: "Len", bg: "#a08c5b", skin: SK.red, hair: "#eeeae0", style: "cap", hat: "#7b6a4c", top: "#cdb98e", glasses: 1 },
  vic: { n: "Vic", bg: "#b4672f", skin: SK.brown, hair: "#4b4744", style: "crop", top: "#e29a22", beard: "#8f8a85", tired: 1 },
  ellis: { n: "Ellis", bg: "#5b6fae", skin: SK.light, hair: "#8a6236", style: "part", top: "#f0b23a" },
  garrity: { n: "Garrity", bg: "#3f7f66", skin: SK.red, hair: "#5a3a26", style: "bald", top: "#e29a22", beard: "#5a3a26", big: 1 },
  nicky: { n: "Nicky", bg: "#a98a1f", skin: SK.light, hair: "#1f1a18", style: "slick", top: "#3a63c9", shades: 1, grin: 1 },
  clive: { n: "Clive", bg: "#7c6496", skin: SK.red, hair: "#d5d6d8", style: "part", top: "#b98d55" },
  tull: { n: "Ray Tull", bg: "#7c3130", skin: SK.light, hair: "#3a332e", style: "crop", top: "#17181b", tache: "#3a332e" },
  keith: { n: "Keith", bg: "#8a7557", skin: SK.red, hair: "#7d736a", style: "thin", top: "#6a2f2f", big: 1 },
  baz: { n: "Baz", bg: "#4d8074", skin: SK.brown, hair: "#222", style: "cap", hat: "#26343f", top: "#c9ced2", stubble: "#4a2f20" },
  rep1: { n: "Reporter", bg: "#767d86", skin: SK.light, hair: "#6a5a49", style: "part", top: "#4d5661" },
  rep2: { n: "Reporter", bg: "#767d86", skin: SK.brown, hair: "#241a16", style: "clip", top: "#5b4a61", lash: 1 },
  ref: { n: "The ref", bg: "#5a5a5a", skin: SK.light, hair: "#3b2f28", style: "crop", top: "#141414" },
  steward: { n: "Steward", bg: "#b57a18", skin: SK.light, hair: "#55483d", style: "crop", top: "#ee6c1d" },
};
const HAIR = {
  messy: (c) => `<path fill="${c}" d="M27 47q-3-24 10-28 2-6 12-6 5-4 11 0 9 0 12 8 5 5 2 24l-5 3q1-13-5-18-9 5-20 3-8 2-11 14z"/><path fill="${c}" d="M33 22l-6 0 8-7zM60 15l7-6 1 9z"/>`,
  mop: (c) => `<path fill="${c}" d="M26 45q-5-22 7-28-1-7 9-6 6-7 14-1 9-3 13 5 8 5 5 28l-5 4q1-14-3-18-7 6-15 2-8 6-14 1-6 5-7 14z"/><path fill="${c}" d="M40 14q3-9 10-8-6 3-5 8zM58 12q7-5 11 0-7 0-7 5z"/>`,
  thin: (c) => `<path fill="${c}" d="M27 50q-4-20 5-26 1 7-2 13 1 8-1 13zM73 50q4-20-5-26-1 7 2 13-1 8 1 13z"/><path fill="${c}" opacity=".75" d="M34 24q16-12 32 0-5-10-16-10t-16 10z"/>`,
  clip: (c) => `<path fill="${c}" d="M26 50q-5-34 24-35 29 1 24 35l-5-3q1-15-9-20-16 8-29 4-1 9-2 17z"/><path fill="${c}" d="M42 16q-2-12 9-12t10 12z"/>`,
  pony: (c) => `<path fill="${c}" d="M68 26q18 2 16 40-10-4-12-18z"/><path fill="${c}" d="M26 48q-4-33 24-33t24 33l-5-3q0-13-8-18-16 6-29 3-2 9-2 16z"/>`,
  cap: (c, h) => `<path fill="${c}" d="M26 46q-1 8 2 14l5-4-1-14zM74 46q1 8-2 14l-5-4 1-14z"/><path fill="${h}" d="M24 38q-2-24 27-24 26 0 26 22-24-6-53 2z"/><path fill="${h}" d="M22 40q22-13 54-5 6 4 2 8-28-8-56-3z" opacity=".85"/><path fill="#00000022" d="M24 40q24-9 53-3v3q-26-6-53 3z"/>`,
  crop: (c) => `<path fill="${c}" d="M27 44q-2-29 23-29t23 29l-4-2q-2-13-8-16-11-4-22 0-6 4-8 16z"/>`,
  part: (c) => `<path fill="${c}" d="M27 45q-4-30 22-31 27-1 25 31l-5-3q0-9-4-15-18 3-28-3-6 6-6 18z"/><path stroke="#00000030" stroke-width="1.5" fill="none" d="M37 24q3-6 9-9"/>`,
  slick: (c) => `<path fill="${c}" d="M27 42q-3-29 23-29t23 29l-4-3q-3-10-9-13-10-3-20 0-6 3-9 13z"/><path stroke="#ffffff33" stroke-width="1.5" fill="none" d="M38 22q12-7 24 0M41 18q9-5 18 0"/>`,
  bald: () => `<path fill="#ffffff2a" d="M38 21q7-7 16-5-9 1-14 9z"/>`,
};
const face = (id, f) => {
  const w = f.big ? 25.5 : f.long ? 22 : 23, h = f.long ? 30 : 27, cy = f.long ? 46 : 45;
  return `<symbol id="f-${id}" viewBox="0 0 100 100"><rect width="100" height="100" fill="${f.bg}"/>` +
    `<path fill="${f.top}" d="M${f.big ? 6 : 13} 100q2-22 26-25h22q24 3 26 25z"/><path fill="${f.skin}" d="M41 64h18v12q-9 8-18 0z"/><path fill="#00000022" d="M41 70q9 7 18 0v3q-9 8-18 0z"/>` +
    `<circle cx="${50 - w}" cy="48" r="4.6" fill="${f.skin}"/><circle cx="${50 + w}" cy="48" r="4.6" fill="${f.skin}"/><ellipse cx="50" cy="${cy}" rx="${w}" ry="${h}" fill="${f.skin}"/>` +
    (f.stubble ? `<path fill="${f.stubble}" opacity=".45" d="M28 50q1 24 22 24t22-24q-4 9-10 9-12-4-24 0-6 0-10-9z"/>` : "") +
    (f.beard ? `<path fill="${f.beard}" d="M${50 - w} 46q0 ${f.big ? 38 : 30} ${w} ${f.big ? 38 : 30}t${w}-${f.big ? 38 : 30}q-3 11-10 12-15-5-30 0-7-1-10-12z"/>` : "") +
    HAIR[f.style](f.hair, f.hat) +
    `<g fill="#241a16"><ellipse cx="41" cy="46" rx="2.5" ry="${f.tired ? 2 : 3}"/><ellipse cx="59" cy="46" rx="2.5" ry="${f.tired ? 2 : 3}"/></g>` +
    `<g stroke="${f.style === "bald" || f.style === "cap" ? "#6d5a4a" : f.hair}" stroke-width="2.2" stroke-linecap="round" fill="none"><path d="M36.500 ${f.tired ? 40.5 : 39}q4-2 8.500 0M55 ${f.tired ? 39.5 : 39}q4-2 8.500 0"/></g>` +
    (f.lash ? `<g stroke="#241a16" stroke-width="1.4"><path d="M37 44l-2.500-1.500M63 44l2.500-1.500"/></g>` : "") +
    (f.freckles ? `<g fill="#b5652f" opacity=".7"><circle cx="37" cy="53" r=".9"/><circle cx="40" cy="55" r=".9"/><circle cx="35" cy="56" r=".8"/><circle cx="63" cy="53" r=".9"/><circle cx="60" cy="55" r=".9"/><circle cx="65" cy="56" r=".8"/></g>` : "") +
    `<path stroke="#00000033" stroke-width="1.8" fill="none" stroke-linecap="round" d="M50 48q-3 5 1 6"/>` +
    (f.grin ? `<path fill="#fff" stroke="#8a3b2c" stroke-width="1.4" d="M41 60q9 4 18 0-2 8-9 8t-9-8z"/>` : `<path stroke="#8a4a38" stroke-width="2" fill="none" stroke-linecap="round" d="M43.500 62q6.500 ${f.tired ? -1 : 2.4} 13 0"/>`) +
    (f.tache ? `<path fill="${f.tache}" d="M39 60q11-8 22 0-11-1-22 0z"/>` : "") +
    (f.glasses ? `<g fill="#ffffff22" stroke="#3a3228" stroke-width="1.8"><circle cx="41" cy="46.500" r="6.500"/><circle cx="59" cy="46.500" r="6.500"/><path d="M47.500 46h5M34.500 46l-7-1M65.500 46l7-1"/></g>` : "") +
    (f.shades ? `<g fill="#15161a"><rect x="33" y="21" width="15" height="8" rx="3"/><rect x="52" y="21" width="15" height="8" rx="3"/><rect x="46" y="23" width="8" height="2"/></g>` : "") + `</symbol>`;
};
const pic = (id, cls = "") => `<svg class="f ${cls}" aria-hidden="true"><use href="#f-${id}"/></svg>`;

/* ── conditions in plain words ─────────────────────────────────────────── */
const COND = {
  "sunday.pass": "your pass got there", "roof.g0": "you hit the wall", "trial.left1 and trial.left2": "both lefts went in", "trial.left1 or trial.left2": "one left went in", "tried": "you tried to tell him before", "tape.t1": "it went in", "hedge.h1": "it stayed in", "picked.office1=better and told": "you'd said Christmas, and you've told Marv", "cage2.yours1 and cage2.yours2": "you got two", "january.j2": "you used your right", "liedCass": "you told Cass he knew", "namedLen": "you told Len it was Marv", "hidMarv": "you kept Len away from Marv", "source=cass": "it was Cass", "derby1.run": "you get past him", "blame=dad": "you said it was your dad's sheet", "sheet=van": "you put the team sheet back", "picked.say=quiet": "you looked at your feet", "picked.cass=doesnt": "you told Cass he didn't want one", "garages3.m7": "it goes in", "cage3.empty": "it goes in", "blame=sheet": "you put the team sheet on the desk", "trust<=-3 or !told and lies>=5 and !owned and !named": "you've lied to him all season", "picked.flask=marv": "you told Len it was Marv", "picked.flask=dont": "you told Len he didn't want another go", "picked.flask=no": "you told Len you didn't know him", "picked.office1=better": "you'd said Christmas", "foot2.his": "it goes in", "straight": "you told him it was you or him", "picked.club=stan": "you told him to go there", "picked.club=dont": "you couldn't answer him", "derby2.penellis": "Ellis scored the penalty", "derby2.penyou": "you scored the penalty", "picked.pen=give": "you gave Ellis the penalty", "picked.pen=quiet": "you let Ellis have the penalty", "picked.pen4=still": "you said no twice", "blame=len": "you blamed Len", "!semi.semileft": "you missed it", "picked.grass=flat": "you told him it's flat", "picked.grass=just": "you told him it's just grass", "semi2.semilast and !semi.semileft": "you scored the second one", "semi2.semilast": "you scored", "dadWalk": "you got out of the van that night", "final1.f1 and final1.f2": "you scored both", "!final1.f1 and !final1.f2": "you missed both", "picked.place=him": "you told Vic to pick Marv", "picked.place=me": "you told Vic to pick you", "ellisPen": "Ellis took the fifth penalty", "ellisPen or ellis>=4": "only if you let Ellis take the fifth penalty, or you were good to him twice", "hispen.his": "he scores it", "!lastother.o2": "you miss it", "secondmarv.m1": "Marv scored", "!lastmarv.m2": "he misses it", "secondpair.p2": "Marv scored", "!lastpair.p3": "it stays out", "secondalone.a1": "you scored", "!lastalone.a2": "you miss it", "lastalone.a2": "you won it", "lastmarv.m2": "Marv won it", "lastpair.p3": "you won it", "rang": "you rang him at half-time",
  told: "you've told Marv", "!told": "you haven't told Marv", letter: "you read the letter", hero: "you scored tonight", "sunday.winner": "you scored the winner on Sunday",
  signed: "you signed", lenGone: "you blamed Len", denied: "you said there was no other nine", named: "you said the goals were Marv's", bought: "Marv signed the paper", "!bought": "Marv never signed the paper",
  "marvClub=city": "Marv's at your club", "marvClub=stanmere": "Marv's at Stanmere", "marvClub=none": "Marv's still at the car wash", "marvClub!=stanmere": "Marv isn't at Stanmere",
  toldTelly: "you gave the goals back on the telly", "told=chips": "you told him over the chips", "told=chippy or told=phone": "you told him tonight", "told=cage": "you told him in the cage", "told=phone": "it was Cass's text that did it",
  "told and named": "you'd told him, and you said his name", "told and !named": "you'd told him, but you didn't say his name", "told and denied": "you'd told him, and you denied him", "told and walked": "you'd told him, and you walked out",
  "signed or show": "you took the paper to Marv", pair: "you said put us both on", keptIt: "you kept it", halfEach: "you gave Marv the second half", credits: "the credits have finished",
  "!named or !told": "you still owe him", "!bought and forced": "Marv didn't sign, and you never owned up", "!bought and !forced": "Marv didn't sign, and he still trusts you a bit",
  "trust<=-3 or !told and lies>=4 and !owned and !named": "you've lied to him all season", "trialgame.chance": "you scored", "trial.goals>=2": "you hit most of them", "sheet=bin": "you binned the team sheet",
  "secondpair.p3": "you win it", "secondmarv.m2": "Marv wins it", "secondalone.a2": "you win it", saidIt: "you told Len on the phone", promised: "you promised Cass", "picked.phone2=is": "you said it was another Cass",
  "picked.pen=take": "you took the penalty", "picked.fifth=ellis": "Ellis took it", "picked.chips=tell": "you said it first", "picked.chips=quiet": "you said nothing at the bus stop", "picked.chippy=quiet": "you had a chip",
  "picked.carwash=first": "you nearly told him at the car wash", "picked.cage=tell": "you told him in the cage", "picked.cage=quiet": "you said nothing in the cage", "lastother.o2": "you win it", "fifth.goals>=1": "it goes in",
  ellisDeal: "you made the deal with Ellis", "derby2.goals>=1": "it goes in", "debut.left or debut.last": "you scored", cheat: "you lied to the ref", "cage2.his2": "Marv's right foot works", "cage1.goals>=2": "you hit most of them",
  anotherLad: "you'd told Vic there was another lad", "!saidGo": "he hasn't said it yet", walked: "you walked out", toldVicLeft: "you'd said your left's no good", toldEllis: "you told Ellis the truth", ellisRefused: "you told Ellis to tell them",
  "source=ellis": "it was Ellis", "picked.fifth=marv": "Marv took it", "picked.chips=left": "you said Len liked your left", "picked.carwash=quiet": "you said nothing at the car wash", coveredLen: "you covered for Len", "trust>=3": "only if Marv trusts you", "sheet=pocket": "only if you kept the team sheet",
};
const missing = new Set();
const cond = (c) => { const k = c.trim(); if (!COND[k]) { missing.add(k); return k; } return COND[k]; };

/* ── the script, line by line ──────────────────────────────────────────── */
const PLACE = { rec: "The Rec", van: "Dad's van", kitchen: "Your kitchen", carwash: "The car wash", "training-ground": "Kingsmoor's training ground", "dressing-room": "The dressing room", office: "Vic's office", busstop: "The bus stop", street: "Your street", cage: "The cage", tunnel: "The tunnel", pitch: "The pitch", "car-park": "The car park", lounge: "Your front room", "press-room": "The press room", pub: "The Feathers", canteen: "The canteen" };
const FOOT = { left: "your left", right: "your right", either: "left or right", pass: "a pass", penalty: "a penalty", dribble: "one man to beat" };
const FACE = { "eyes-closed": "eyes shut" };

const files = readdirSync(dir).filter((f) => /^ch\d+\.txt$/.test(f)).sort();
const matches = {}, chapters = [];
let nScenes = 0, nChoices = 0, nMoments = 0, words = 0;
for (const f of files) {
  const L = readFileSync(join(dir, f), "utf8").split("\n").map((l) => l.trimEnd());
  const ch = { n: 0, title: "", when: "", scenes: [] };
  let i = 0, sc = null;
  while (i < L.length) {
    const l = L[i].trim(); i++;
    if (!l || l.startsWith("//")) continue;
    let m;
    if ((m = /^CHAPTER (\d+) \| (.+?) \| (.+)$/.exec(l))) { ch.n = +m[1]; ch.title = m[2]; ch.when = m[3]; continue; }
    if (l.startsWith("NEXT:")) { ch.next = l.slice(5).trim(); continue; }
    if (l.startsWith("MATCH ")) {
      const [id, place, mood, title, score, shirt] = l.slice(6).split("|").map((x) => x.trim());
      const M = (matches[id] = { id, place, title, score, shirt, moments: [] });
      while (L[i]?.trim().startsWith("*")) { const p = L[i].trim().slice(1).split("|").map((x) => x.trim()); i++; const [what, when] = p[5].split(/ \?(?=\()/); M.moments.push({ min: p[1], as: p[2], kind: p[3], hard: +p[4], what, when }); nMoments++; }
      continue;
    }
    if (l.startsWith("RECAP")) { sc = null; while (L[i]?.trim().startsWith("-")) i++; continue; }
    if (l.startsWith("SCENE ")) { const [id, place, , card] = l.slice(6).split("|").map((x) => x.trim()); sc = { id, place, card, lines: [] }; ch.scenes.push(sc); nScenes++; continue; }
    if (sc) { if (l.startsWith("cast:")) continue; if (l.startsWith("when:")) { sc.when = l.slice(5).trim(); continue; } sc.lines.push(l); }
  }
  chapters.push(ch);
}

/** Lines → HTML. Choices nest: an answer's own lines run to the next "= label" at its level, or JOIN. */
function render(lines, at = 0, stop = () => false) {
  let h = "", i = at;
  while (i < lines.length) {
    const l = lines[i];
    if (stop(l)) break;
    let m;
    if (l.startsWith(">")) { h += `<p class="n">${esc(l.slice(1).trim())}</p>`; words += l.split(" ").length; i++; continue; }
    if ((m = /^\[(\S+)\s*(.*)\]$/.exec(l))) {
      const [, v, a] = m;
      if (v === "wait" && +a >= 1.2) h += `<p class="w" title="${a} seconds">nobody says anything</p>`;
      else if (v === "title") h += `<p class="big">HALF EACH</p>`;
      else if (v === "slow") h += `<p class="d">[slow]</p>`;
      else h += `<p class="d">[${esc(l.slice(1, -1))}]</p>`;
      i++; continue;
    }
    if (l.startsWith("CHOICE ")) {
      const [, id, t] = /^CHOICE (\S+)\s*(\d+)?/.exec(l); i++; nChoices++;
      const opts = [];
      while (lines[i]?.startsWith("- ")) {
        const o = lines[i].slice(2); i++;
        const mm = /^(.*?)\s*->\s*(\S+)\s*(\{.*?\})?\s*(?:\?(.*))?$/.exec(o);
        let [btn, say] = mm[1].split(" | ").map((x) => x.replace(/^\([^)]*\)\s*/, "").trim());
        opts.push({ btn: btn === "..." ? "Say nothing" : btn, say: say && say !== "-" ? say : "", label: mm[2], when: mm[4]?.trim() });
      }
      const body = {};
      while (lines[i]?.startsWith("= ")) { const lab = lines[i].slice(2).trim(); const r = render(lines, i + 1, (x) => x.startsWith("= ") || x === "JOIN"); body[lab] = r.html; i = r.at; }
      if (lines[i] === "JOIN") i++;
      h += `<div class="ch"><p class="q">You choose${t ? `<span>${t} seconds</span>` : ""}</p>` + opts.map((o) => `<details class="a"><summary><b>${esc(o.btn)}</b>${o.when ? `<i>${esc(cond(o.when.replace(/^\((.*)\)$/, "$1")))}</i>` : ""}</summary><div>${o.say ? `<p class="l">${pic("you")}<span><b>Jamie</b> ${esc(o.say)}</span></p>` : ""}${body[o.label] || `<p class="n">It carries on.</p>`}</div></details>`).join("") + `</div>`;
      continue;
    }
    if (l.startsWith("IF ")) {
      // the whole IF / ELSIF / ELSE / ENDIF chain here, so an inner one never ends an outer one
      const end = (x) => /^(ELSIF |ELSE$|ENDIF$)/.test(x);
      while (lines[i] !== "ENDIF" && i < lines.length) {
        const c = /^(?:IF|ELSIF) (.*)$/.exec(lines[i]);
        const r = render(lines, i + 1, end);
        h += `<div class="if"><p class="c">${c ? `If ${esc(cond(c[1]))}` : "Otherwise"}</p>${r.html}</div>`;
        i = r.at;
      }
      i++; continue;
    }
    if (l.startsWith("PLAY ")) {
      const M = matches[l.slice(5).trim()]; i++;
      h += `<div class="mt"><p class="q">You play<span>${esc(M.shirt)}</span></p><h5>${esc(M.title)}${/^\d+-\d+$/.test(M.score) && M.score !== "0-0" ? ` <em>${M.score}</em>` : ""}</h5><ul>${M.moments.map((x) => `<li><b>${/^\d+$/.test(x.min) ? `${x.min}'` : esc(x.min)}</b>${x.as !== "you" ? `<strong>As ${esc(F[x.as].n)}.</strong> ` : ""}${esc(x.what.replace(/ (This one teaches|If it gets there he heads).*$/, ""))}</li>`).join("")}</ul></div>`;
      continue;
    }
    if (l.startsWith("GOTO ")) { h += `<p class="g">Goes to: ${esc(TITLE[l.slice(5).trim()] ?? l.slice(5))}</p>`; i++; continue; }
    if (l.startsWith("ENDING ")) { h += `<p class="big end">${esc(END[l.slice(7).trim()])}<small>The end</small></p>`; i++; continue; }
    if (l.startsWith("SET ")) { i++; continue; }
    if ((m = /^([A-Z][A-Z0-9]+)(?: \(([^)]*)\))?: (.*)$/.exec(l))) {
      const id = m[1].toLowerCase(), how = (m[2] ?? "").split(",").map((x) => x.trim()).filter(Boolean).map((x) => ({ phone: "on the phone", telly: "on the telly", shout: "shouting", quiet: "quietly" })[x] ?? FACE[x] ?? x).join(", ");
      if (!F[id]) missing.add("face " + id);
      h += `<p class="l">${pic(id)}<span><b>${esc(F[id]?.n ?? id)}</b>${how ? `<i>${esc(how)}</i>` : ""} ${esc(m[3].replace(/\{said\.\w+\}/g, "(your own words)"))}</span></p>`; words += m[3].split(" ").length; i++; continue;
    }
    missing.add("line " + l); i++;
  }
  return { html: h, at: i };
}
const TITLE = { "reveal-chips": "he already knew", "reveal-cage": "he already knew", "reveal-chippy": "say it again", "wall-end": "what he came to say" };
const END = { each: "Half each", pair: "The pair of you", other: "The other end", telly: "On the telly", both: "Both halves" };

/* ── the words around the script ───────────────────────────────────────── */
const PEOPLE = [
  ["you", "Jamie Rook", "19. This is you.", "Wants to be a footballer. Won't say he knows it isn't his."],
  ["marv", "Marv Devlin", "19. Your best mate. Works at the car wash.", "Wants you to tell him the truth. Won't ask for it."],
  ["dad", "Tony Rook", "Your dad. Runs the Sunday team.", "Wants you to have it. Won't say what he did."],
  ["len", "Len Purvis", "71. The scout. Flask, bad eyes.", "Wants one last good one. Won't say he got the wrong lad."],
  ["vic", "Vic Amadi", "The gaffer. Hasn't slept since 1998.", "Worked it out in November. Won't say so till March."],
  ["ellis", "Ellis Crane", "20. The other striker. Everything zipped up.", "Two thousand nights in his dad's car. Thinks somebody should have to do the nights."],
  ["cass", "Cass Devlin", "Marv's sister. Works at the local paper.", "Has both halves on video, side by side."],
  ["mum", "Dee Rook", "Your mum. Does everybody's hair.", "Bought one pair of boots for two boys."],
  ["garrity", "Stu Garrity", "36. The captain. No knees left.", "Would like to know if you've got a garden."],
  ["nicky", "Nicky Pell", "Your agent. You didn't ask for one.", "Always eating. Calls you Cookie."],
  ["clive", "Clive Renner", "The chairman.", "Wants it to go away. Calls you Jason."],
  ["tull", "Ray Tull", "The gaffer at Stanmere, the other lot.", "Very warm coat. Would start Marv on Saturday."],
];
const ACTS = [
  ["It starts on a kick. Left foot, top corner. That wasn't you. You've just got off the bus. Marv, who never turns up, has got your shirt on, and that's his third. At half-time he has to run to work, so you swap: same shirt, same boots. The scout in the old car has already driven off. On Monday the phone rings, and it's for you.", "Marv's third, before you know it's him. Then the winner, in the mud, on your right.", "Marv asks what they liked about you. What do you say?"],
  ["Your only ball goes on the garage roof the night before the trial. Everyone at Kingsmoor City has heard about your left foot. You haven't got one. Len the scout knows the second you get out of the van, and he says nothing. They give you till May.", "Two horrible lefts, with the whole squad watching. Len's car is behind the goal. Then the garages, at midnight, on your own.", "Chips at the bus stop. \"Did he say anything about Sunday?\""],
  ["The gaffer puts tape on your right boot and bans it. So every night, behind the flats, the best left foot in town teaches you to be him, and you teach him his right. His sister has both halves on video. In his boot bag there's a letter from City, from when he was fourteen. On the back it says: be taller.", "The cage. You take the lefts. Then you play as Marv and take the rights.", "\"Why your left?\" And Len, by the fence: \"D'you know him?\""],
  ["Your first match, four thousand people. Your dad's seat is empty. He's out by the bins, listening to it on the radio. Ellis has a folder with your name on it. And Marv's bought a scarf, and he's waiting for you to say it.", "Your debut. It drops on your left.", "\"Say it.\""],
  ["In January they make you a song. In February it's on the front page: ROOKED. The chairman wants you to lie to thirty cameras. Eight thousand people sing WHO ARE YA, and it's a fair question. Then, in the van, in the rain, your dad tells you what he did at half-time. \"He asked me how to spell it.\" \"I went slow.\"", "Three good weeks. Then the derby, with both ends booing you, and a penalty, if you take it off Ellis.", "\"Who's Marvin Devlin?\""],
  ["Marv's sat on your front wall, and he remembers every single time you could have told him. The chairman's got five thousand pounds for him if he'll sign to say it never happened. Then a Sunday in the park, eight men and a dog. One pair of boots between you, and for once you're both on the pitch.", "The Rec, in the sun. You play as Marv, on his left.", "\"What would you do?\" This is where the story goes three ways."],
  ["It turns out everybody knew. The gaffer has one place and two of you. Marv shows him the foot. Ellis gets let go by a man holding a hot chocolate. And the semi-final comes down to one penalty.", "Marv's left, with everybody stopped to look. The semi-final. Then the fifth penalty: you choose who takes it, and you play as him.", "You, Marv or Ellis?"],
  ["The final. Eighty thousand people. Win it and you go up. Half-time, level. Vic's got a pen and a blank bit of paper, and he asks you the same thing the scout asked your dad.", "The second half. Who you are depends on what you said.", "\"Who's my nine?\""],
];
const ENDS = [
  ["each", "marv", "You say Marv Devlin. He asks how you spell it, and you don't go slow. You take your boots off. You play the second half as him.", "Marv's at your club, and you give it up."],
  ["pair", "ellis", "The pair of you, up front, at last. Ellis is already undoing his laces.", "Marv's at your club, and you let Ellis have his kick."],
  ["other", "dad", "He's playing for them. The ref's got his book out: did you get the ball? And your dad's at the side with a box he doesn't know how to hand over.", "He went to Stanmere."],
  ["telly", "len", "Marv had been paid to say it never happened. They put a microphone in your face, live, in front of everyone.", "He signed the paper, and you can't keep it up."],
  ["both", "you", "You kept it. June, the car wash. He does your wheels twice. \"That's eight pounds.\"", "You say Jamie Rook, or you say hard work."],
];
const body = chapters.map((c, k) => {
  const [what, play, ask] = ACTS[k];
  const scenes = c.scenes.map((s) => `<section class="sc"><h4>${esc(PLACE[s.place] ?? s.place)}${s.card && s.card !== "-" ? `<span>${esc(s.card)}</span>` : ""}</h4>${s.when ? `<p class="c">Only if ${esc(cond(s.when))}</p>` : ""}${render(s.lines).html}</section>`).join("");
  return `<article class="cp" id="chapter-${c.n}"><p class="num">${c.n}</p><h3>${esc(c.title)}<span>${esc(c.when)}</span></h3><p>${esc(what)}</p><dl><dt>You play</dt><dd>${esc(play)}</dd><dt>It asks you</dt><dd>${esc(ask)}</dd></dl><details class="rd"><summary>Read chapter ${c.n}, every scene</summary><div class="script">${scenes}${c.next ? `<p class="next"><b>Next:</b> ${esc(c.next)}</p>` : ""}</div></details></article>`;
}).join("");
if (missing.size) console.error("not in plain words yet:", [...missing]);

const css = `
:root{color-scheme:light dark;--bg:light-dark(#eef0ea,#161c19);--ink:light-dark(#1a211d,#eef1ec);--soft:light-dark(#4f5b54,#a9b5ad);--line:light-dark(#cfd6cd,#2e3933);--card:light-dark(#fbfcf9,#1e2622);--grass:light-dark(#3f5a48,#2c4235);--hot:light-dark(#b9520f,#f39a4d);--sky:light-dark(#c9d3d2,#22302f)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}html{scroll-padding-top:16px}
body{margin:0;background:var(--bg);color:var(--ink);font:16.5px/1.55 "Source Sans 3","Segoe UI",system-ui,sans-serif;overflow-x:clip}
.in{max-width:760px;margin:0 auto;padding:0 16px}
h1,h2,h3,.big{font-family:"Barlow Condensed","Arial Narrow",Impact,sans-serif;font-weight:700;line-height:1.02;margin:0;letter-spacing:0}
.hero{background:var(--grass);color:#fff}.hero svg.scene{display:block;width:100%;height:auto;max-height:64vh}
.hero .in{padding-top:18px;padding-bottom:30px}.hero h1{font-size:clamp(54px,17vw,104px)}.hero p{margin:8px 0 0;font-size:20px;max-width:34ch}.hero .by{font-size:15px;opacity:.86;max-width:60ch;margin-top:14px}
main section.b{padding:38px 0 6px}h2{font-size:36px;margin-bottom:14px}
.strip{display:flex;flex-direction:column;gap:14px;margin:0;padding:0;list-style:none}.strip li{display:grid;grid-template-columns:128px 1fr;gap:14px;align-items:center}.strip svg{width:100%;height:auto;border-radius:10px;display:block}.strip b{display:block;font-size:18px}
.who{display:grid;grid-template-columns:repeat(auto-fill,minmax(154px,1fr));gap:18px 14px;margin:0;padding:0;list-style:none}.who .f{width:100%;height:auto;aspect-ratio:1;border-radius:14px}.who b{display:block;font-size:18px;margin-top:8px;line-height:1.2}.who span{display:block;font-size:15px;color:var(--soft);line-height:1.35;margin-top:3px}.who span+span{color:var(--ink)}
.f{border-radius:50%;flex:none;overflow:hidden}
.cp{position:relative;padding:24px 0 26px;border-top:1px solid var(--line)}.cp:first-of-type{border-top:0;padding-top:4px}.cp .num{position:absolute;right:0;top:16px;margin:0;font:700 64px/1 "Barlow Condensed",Impact,sans-serif;color:var(--line);z-index:0}.cp h3{font-size:32px;position:relative;padding-right:56px}.cp h3 span{display:block;font:400 15px/1.4 "Source Sans 3",system-ui,sans-serif;color:var(--soft);margin-top:4px}.cp>p{margin:10px 0 0;position:relative}
dl{margin:12px 0 0}dt{font-weight:700;color:var(--hot);font-size:15px}dd{margin:0 0 8px}
details.rd>summary{display:block;background:var(--grass);color:#fff;border-radius:12px;padding:13px 16px;font-weight:700;cursor:pointer;margin-top:12px;list-style:none;min-height:48px}summary::-webkit-details-marker{display:none}details.rd>summary::after{content:"Open";float:right;font-weight:400;opacity:.85}details.rd[open]>summary::after{content:"Close"}
.script{padding:6px 0 4px}.sc{padding:22px 0 8px;border-bottom:1px dashed var(--line)}.sc:last-of-type{border-bottom:0}h4{margin:0 0 10px;font-size:20px;line-height:1.2}h4 span{display:block;font-weight:400;color:var(--soft);font-size:15px;margin-top:2px}
.l{display:flex;gap:10px;margin:0 0 10px;align-items:flex-start}.l .f{width:34px;height:34px;margin-top:2px}.l b{font-size:15px}.l i{color:var(--soft);font-size:15px;margin-left:6px}.l span{display:block}.l span b{display:inline}
.n{margin:0 0 12px;padding-left:44px;color:var(--soft)}.w{margin:2px 0 12px 44px;font-size:14px;color:var(--soft);opacity:.75;font-style:italic}.d{display:none;margin:0 0 6px 44px;font:13px/1.4 ui-monospace,Menlo,monospace;color:var(--soft)}.cams .d{display:block}
.g{margin:4px 0 8px 44px;font-size:15px;color:var(--hot)}.c{margin:0 0 8px;font-size:14px;font-weight:700;color:var(--hot)}.if{border-left:3px solid var(--line);padding:2px 0 2px 12px;margin:0 0 12px}
.ch,.mt{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px 14px;margin:6px 0 16px}.q{margin:0 0 8px;font-weight:700;font-size:15px}.q span{float:right;font-weight:400;color:var(--soft)}
.a{border-top:1px solid var(--line)}.a>summary{padding:11px 0;cursor:pointer;list-style:none;min-height:44px}.a>summary::before{content:"+";display:inline-block;width:22px;color:var(--hot);font-weight:700}.a[open]>summary::before{content:"\\2212"}.a>summary i{display:block;font-size:14px;color:var(--soft);margin-left:22px}.a>div{padding:4px 0 6px}.a>div>.ch{margin-left:0}
.mt{background:var(--grass);color:#fff;border:0}.mt .q span{color:#ffffffc0}.mt h5{margin:0 0 6px;font:700 24px/1.1 "Barlow Condensed",Impact,sans-serif}.mt h5 em{font-style:normal;opacity:.8}.mt ul{margin:0;padding:0;list-style:none}.mt li{display:block;padding:7px 0;border-top:1px solid #ffffff2e;line-height:1.4}.mt li>b{margin-right:8px}
.big{font-size:54px;text-align:center;margin:22px 0}.big small{display:block;font:400 15px/1.5 "Source Sans 3",system-ui,sans-serif;color:var(--soft)}.next{margin:18px 0 4px;color:var(--soft)}
.map{width:100%;height:auto;display:block}.ends{list-style:none;margin:18px 0 0;padding:0}.ends li{display:grid;grid-template-columns:64px 1fr;gap:14px;padding:16px 0;border-top:1px solid var(--line)}.ends .f{width:64px;height:64px}.ends b{font:700 26px/1.05 "Barlow Condensed",Impact,sans-serif;display:block}.ends span{display:block;margin-top:4px}.ends i{display:block;color:var(--soft);font-size:15px;margin-top:4px}
.calls{padding-left:22px;margin:0}.calls li{margin:0 0 14px}.calls b{display:block}.tog{display:flex;gap:10px;align-items:center;margin:0 0 6px;min-height:44px}.tog input{width:22px;height:22px;accent-color:var(--hot)}
details.nb{border-top:1px solid var(--line);margin-top:26px;padding:12px 0 60px}details.nb summary{cursor:pointer;font-weight:700;min-height:44px}
@media(max-width:420px){.who{grid-template-columns:1fr 1fr}.strip li{grid-template-columns:112px 1fr}}`;

/* ── the drawings: the Rec at half-time, the four panels, the map ──────── */
const man = (x, y, s, o) => `<g transform="translate(${x} ${y}) scale(${s})">${o.sit ? `<path d="M-10 -14q10-6 20 0l22 8q3 4-2 5l-24-3-16 2z" fill="${o.shorts ?? "#20242a"}"/><path d="M30 -9l8 7-3 4-8-6z" fill="${o.skin}"/><path d="M-9 -14q-3-24 7-28 12-2 13 8l2 18q-11 5-22 2z" fill="${o.top}"/><path d="M6 -34q12 4 18 20l-5 3q-6-11-15-14z" fill="${o.top}"/>` : `<path d="M-6 -26L-${o.run ? 14 : 7} 0h6l8-22zM5 -26L${o.run ? 17 : 8} -${o.run ? 6 : 0}h-6L-3 -24z" fill="${o.skin}"/><path d="M-9 -34h18l2 13h-21z" fill="${o.shorts ?? "#20242a"}"/><path d="M-10 -60q10-5 20 0l1 27h-22z" fill="${o.top}"/><path d="M-10 -58l-${o.run ? 12 : 5} 20 4 2 8-14zM10 -58l${o.run ? 11 : 5} 18-4 3-8-14z" fill="${o.top}"/>`}<circle cx="${o.sit ? 2 : 1}" cy="${o.sit ? -52 : -70}" r="9.500" fill="${o.skin}"/><path d="M${o.sit ? -8 : -9} ${o.sit ? -53 : -71}q0-13 11-12 10 1 9 9-7 1-12-1-3 5-8 4z" fill="${o.hair}"/>${o.nine ? `<text x="0" y="${o.sit ? -22 : -42}" text-anchor="middle" font="700" font-size="13" font-weight="800" fill="#e9ede8" font-family="Arial">9</text>` : ""}</g>`;
const rain = (w, h, n, o = 0.35) => `<g stroke="#dfe8e6" stroke-width="1.6" opacity="${o}">${Array.from({ length: n }, (_, i) => { const x = (i * 97) % w, y = (i * 53) % h; return `<path d="M${x} ${y}l-7 20"/>`; }).join("")}</g>`;
const car = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-46 0v-14q0-6 7-7l12-3 12-14h30l16 15 16 4q5 2 5 8v11z" fill="#c9b98f"/><path d="M-23 -24l10-11h13v11zM4 -35h12l12 11H4z" fill="#5a6b6c"/><path d="M8 -25l10-9M16 -24l9-7" stroke="#1d2421" stroke-width="1.6"/><circle cx="-26" cy="0" r="9" fill="#1d2421"/><circle cx="32" cy="0" r="9" fill="#1d2421"/><circle cx="-26" cy="0" r="3.500" fill="#98a19c"/><circle cx="32" cy="0" r="3.500" fill="#98a19c"/></g>`;
const goal = (x, y, s) => `<path d="M${x} ${y}v-${46 * s}h${84 * s}v${46 * s}" fill="none" stroke="#f4f6f2" stroke-width="${3.4 * s}"/>`;
const SKN = { m: "#f2cdb2", j: "#dba67c" };
const hero = `<svg class="scene" viewBox="0 0 760 430" preserveAspectRatio="xMidYMax slice" role="img" aria-label="A park pitch in the rain at half-time. Marv runs for his bus in socks and one slider. You sit in the mud lacing the boots. An old car is by the gate."><rect width="760" height="430" fill="#8c9a98"/><path d="M0 190h760v-34l-40-12-30 14-60-20-50 22-70-26-44 20-66-16-50 20-80-24-60 26-50-12-70 24-90-10z" fill="#6f7f7b"/><g fill="#5d6b67"><path d="M30 190v-34l22-16 22 16v34zM74 190v-34l22-16 22 16v34zM118 190v-34l22-16 22 16v34zM162 190v-34l22-16 22 16v34z"/></g><path d="M0 188h760v242H0z" fill="#4c6650"/><path d="M0 250q200-24 380-6t380-8v194H0z" fill="#435c48"/><path d="M250 330q120-34 260 0 90 40-40 70-170 24-260-14-50-32 40-56z" fill="#5b4a36" opacity=".8"/><path d="M300 352q70-14 130 2-40 16-130-2z" fill="#8fa09c" opacity=".5"/><path d="M380 236v194" stroke="#dfe6dd" stroke-width="4" opacity=".55"/>${goal(556, 234, 1.05)}${car(120, 232, 1.05)}<path d="M206 206h-34" stroke="#4a3a28" stroke-width="5"/>${man(236, 356, 1.75, { run: 1, top: "#8d9aa0", skin: SKN.m, hair: "#d3631d", shorts: "#262b31" })}<path d="M196 366h22l3 5h-24z" fill="#262b31"/><path d="M296 398h24l3 5h-26z" fill="#262b31" transform="rotate(-14 306 400)"/>${man(520, 384, 1.95, { sit: 1, top: "#2b3c5a", skin: SKN.j, hair: "#2f211a", nine: 1 })}<g transform="translate(596 384)"><path d="M0 0q-2-14 4-16 9 6 22 8 7 3 6 8z" fill="#1a1d1b"/><path d="M8 -11l5 6M13 -8l5 6" stroke="#f0ede2" stroke-width="2"/></g>${rain(760, 430, 74)}</svg>`;
const pan = (inner, sky = "#8c9a98", grass = "#4c6650") => `<svg viewBox="0 0 160 120" aria-hidden="true"><rect width="160" height="120" fill="${sky}"/><path d="M0 62h160v58H0z" fill="${grass}"/>${inner}</svg>`;
const ball = (x, y, r = 5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="#222" stroke-width="1"/>`;
const strip = [
  [pan(`${goal(96, 74, 0.62)}${man(48, 108, 0.92, { run: 1, top: "#2b3c5a", skin: SKN.m, hair: "#d3631d", nine: 1 })}<path d="M66 100Q96 84 138 50" stroke="#fff" stroke-width="2" stroke-dasharray="4 4" fill="none"/>${ball(138, 50)}${rain(160, 120, 14)}`), "First half", "Marv's in your shirt. Three goals, left foot. In the old car, somebody writes down: nine."],
  [pan(`${car(112, 70, 0.62)}<path d="M150 66h12" stroke="#fff" stroke-width="2"/><g transform="translate(-14 0)">${man(46, 112, 0.9, { top: "#8d9aa0", skin: SKN.m, hair: "#d3631d" })}${man(86, 112, 0.9, { top: "#2b3c5a", skin: SKN.j, hair: "#2f211a", nine: 1 })}</g>${rain(160, 120, 14)}`), "Half-time", "He's got a shift at the car wash. He gives you your shirt back, then your boots. The old car drives away."],
  [pan(`${goal(18, 74, 0.62)}${man(104, 110, 0.95, { run: 1, top: "#2b3c5a", skin: SKN.j, hair: "#2f211a", nine: 1 })}${ball(74, 104)}<path d="M150 66l-18 0" stroke="#4a3a28" stroke-width="3"/>${rain(160, 120, 14)}`), "Second half", "It's you now. Same shirt, same number. Nobody's watching."],
  [pan(`<rect width="160" height="120" fill="#d9a45a"/><path d="M0 84h160v36H0z" fill="#8a5b34"/><rect x="58" y="18" width="44" height="80" rx="8" fill="#17191c"/><rect x="62" y="26" width="36" height="62" rx="3" fill="#e9efe9"/><text x="80" y="46" font-size="6.600" font-weight="700" text-anchor="middle" fill="#17191c" font-family="Arial">Kingsmoor</text><text x="80" y="57" font-size="6.600" font-weight="700" text-anchor="middle" fill="#17191c" font-family="Arial">City</text><circle cx="80" cy="74" r="7" fill="#3f9a5b"/><path d="M48 34q-8 12 0 24M40 28q-12 18 0 36M112 34q8 12 0 24M120 28q12 18 0 36" stroke="#5b3719" stroke-width="3" fill="none" stroke-linecap="round"/>`), "Monday", "The phone rings at your house. \"That left foot,\" he says. Marv's at work with his phone turned up loud."],
].map(([s, a, b]) => `<li>${s}<div><b>${a}</b>${esc(b)}</div></li>`).join("");
const box = (x, y, w, h, t, s, fill, ink = "#fff") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9" fill="${fill}"/><text x="${x + w / 2}" y="${y + (s ? h / 2 - 3 : h / 2 + 5)}" text-anchor="middle" font-size="14.500" font-weight="700" fill="${ink}">${t}</text>${s ? `<text x="${x + w / 2}" y="${y + h / 2 + 14}" text-anchor="middle" font-size="12" fill="${ink}">${s}</text>` : ""}`;
const map = `<svg class="map" viewBox="0 0 360 372" role="img" aria-label="Chapters one to five are one road. Chapter six splits three ways: Marv joins your club, goes to Stanmere, or signs the paper. Chapter eight has five endings." font-family="Source Sans 3,Arial,sans-serif"><g stroke="var(--soft)" stroke-width="2.500" fill="none"><path d="M180 44v42M180 128C180 150 62 146 62 170M180 128v42M180 128c0 22 118 18 118 42M62 212C62 240 36 236 36 262M62 212c0 28 46 24 46 50M180 212v50M298 212c0 28-46 24-46 50M298 212c0 28 26 24 26 50"/></g>${box(60, 4, 240, 42, "Chapters 1 to 5", "One road. What he remembers changes.", "var(--grass)")}${box(60, 86, 240, 42, "Chapter 6: the paper, the park", "\"What would you do?\"", "var(--hot)", "light-dark(#fff,#1b120a)")}${box(4, 170, 116, 42, "Your club", "one place, two of you", "#7a5a1e")}${box(128, 170, 104, 42, "Stanmere", "the other lot", "#8a2f2c")}${box(240, 170, 116, 42, "He signs it", "it never happened", "#4c5a63")}${[["each", 0], ["pair", 72], ["other", 144], ["telly", 216], ["both", 288]].map(([id, x]) => { const w = END[id].split(" "); const a = id === "pair" ? "The pair" : id === "other" ? "The other" : id === "telly" ? "On the" : w[0], b = id === "pair" ? "of you" : id === "other" ? "end" : id === "telly" ? "telly" : w[1]; return `<rect x="${x + 2}" y="262" width="68" height="52" rx="9" fill="var(--card)" stroke="var(--soft)" stroke-width="1.500"/><text x="${x + 36}" y="285" text-anchor="middle" font-size="13.500" font-weight="700" fill="var(--ink)">${a}</text><text x="${x + 36}" y="302" text-anchor="middle" font-size="13.500" font-weight="700" fill="var(--ink)">${b}</text>`; }).join("")}<text x="180" y="342" text-anchor="middle" font-size="13" fill="var(--soft)">Both halves can come from your own club too.</text><text x="180" y="359" text-anchor="middle" font-size="13" fill="var(--soft)">After the credits: October again, from the bus stop.</text></svg>`;

const html = `<!DOCTYPE html><html lang="en-GB"><head><meta charset="utf-8"><title>Half Each: the story</title><meta name="claude:search" content="The story mode of Knowitball, a football game, to read on a phone: the idea in four drawings, the people, eight chapters, five endings, and the whole script with answers to tap. Looks like a rainy park pitch in grey-green with orange.">
<meta name="viewport" content="width=device-width,initial-scale=1"><link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@700&family=Source+Sans+3:ital,wght@0,400;0,700;1,400&display=swap" rel="stylesheet"><style>${css}</style></head><body>
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${Object.entries(F).map(([id, f]) => face(id, f)).join("")}</defs></svg>
<header class="hero">${hero}<div class="in"><h1>Half Each</h1><p>The scout came for your best mate. The club rang you.</p><p class="by">Story mode, the script. ${chapters.length} chapters, ${Object.keys(matches).length} matches, five endings, about 55 minutes a go. Every line can change: leave a comment on it.</p></div></header>
<main class="in">
<section class="b"><h2>What happened that Sunday</h2><ul class="strip">${strip}</ul></section>
<section class="b"><h2>The people</h2><ul class="who">${PEOPLE.map(([id, n, a, b]) => `<li>${pic(id)}<b>${esc(n)}</b><span>${esc(a)}</span><span>${esc(b)}</span></li>`).join("")}</ul></section>
<section class="b"><h2>The story</h2><label class="tog"><input type="checkbox" id="cams"> Show the camera and sound notes in the script</label>${body}</section>
<section class="b"><h2>Five ways it ends</h2>${map}<ul class="ends">${ENDS.map(([id, who, a, b]) => `<li>${pic(who)}<div><b>${esc(END[id])}</b><span>${esc(a)}</span><i>${esc(b)}</i></div></li>`).join("")}</ul></section>
<section class="b"><h2>Your calls</h2><ol class="calls"><li><b>You play as Jamie, with his own face and name.</b>So your dad, your mum and the boots all belong to you. If you'd rather it was the player's own footballer, the family scenes get weaker.</li><li><b>No swearing anywhere.</b>It keeps the age rating low. A Sunday league with none is a small lie. I left it clean.</li><li><b>The names.</b>Jamie Rook, Marv Devlin, Kingsmoor City, Stanmere. All made up. The front page needs "Rook" to work.</li><li><b>The one where you keep it is meant to hurt.</b>Nobody shouts at you. He just washes your car.</li></ol></section>
<details class="nb"><summary>How it was checked</summary><p>Measured: the computer played it 1,500 times with random answers. No dead ends. A go lasts about 55 minutes, with 44 kicks. Endings came up: Both halves 35%, On the telly 30%, The other end 24%, Half each 10%, The pair of you 2% (you have to be good to Ellis, so it is rare on purpose).</p><p>${nScenes} scenes, ${nChoices} questions, ${nMoments} kicks. Two readers went through the first draft line by line: a football fan and a football man. This is the second draft, with their notes in. Not checked: nobody outside has played it yet, and the 3D is being built now.</p></details>
</main><script>{const c=document.getElementById("cams");c.addEventListener("change",()=>document.body.classList.toggle("cams",c.checked))}</script></body></html>`;
writeFileSync(out, html);
console.log(`${out}: ${(html.length / 1024).toFixed(0)} KB, ${nScenes} scenes, ${nChoices} questions, ${nMoments} kicks, ${words} words${missing.size ? `, ${missing.size} things missing` : ""}`);
