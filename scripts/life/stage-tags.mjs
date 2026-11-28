/**
 * THE STAGE WORD ON EVERY BEAT (job H, Harry 28 Nov 2026: "every convo (or a lot of them) should be
 * in 3D with a real person, or at least 50/50; maybe some can happen while scrolling your phone or
 * on a call then leading to stuff; maybe some can be screens, like the manager asking you to play
 * left back and it being a game thing").
 *
 *   node scripts/life/stage-tags.mjs          # print the counts, change nothing
 *   node scripts/life/stage-tags.mjs --write  # write "stage" (and "gameScreen") into every beat
 *
 * Only the two new words are written: no story text, effect or id changes. Rules, in order:
 *   1. a call, a text thread or a post (the template)          → phone
 *   2. a talk that opens a game (an activity)                  → screen, game
 *   3. the hand-picked lists below (read from the scenes)       → as listed
 *   4. the gaffer / coach / chairman / agent / sponsor with a contract, team sheet or board in it
 *                                                               → screen
 *   5. a letter, a parcel, a photo, a message, a ring           → phone
 *   6. everything else: face to face                            → 3d
 */
import fs from "fs";
const DIR = "lib/star/life/book/arcs/";

// Hand-picked from reading every beat's set-up (28 Nov 2026).
const SCREEN = {
  "team-sheet": ["tsh-1-dropped", "tsh-2-tuesday", "tsh-3-three", "tsh-4-back", "tsh-4b-miss", "tsh-5-kid", "dig-5-shirt", "ylb-2", "n9-1-shirt", "n9-2-gaffer",
    "sbl-1", "arm-3", "crf-2-hotel", "gst-2-later", "tml-2-later", "n9-2c-blank", "wed-2-saturday", "gwd-1-word", "gwd-2-cup", "doc-4", "cup-4-flight"],
  tactics: ["oop-1-ask", "oop-1b-choice", "oop-2-again", "arm-1", "brk-2-whiteboard", "wds-1-raft", "wds-2-again", "hdr-1-tea", "hdr-2-again", "ctk-1", "ctk-2", "ptk-1-ball", "ptk-2-shootout",
    "ptk-4-board", "dby-4-friday", "pon-3-pens", "hll-1", "hll-1d-deep", "hll-2", "gym-1", "rce-2-again", "ice-2-again", "cre-2-drill", "rmp-2-rules", "fkb-1d-deep", "rce-1-race"],
  contract: ["hil-1", "lhl-1-table", "lhl-2-later", "dig-3-coach", "wag-1-late", "lab-3-gaffer", "agp-2-photo", "lct-1", "lct-3", "bts-1-box", "bts-3-renewal",
    "msh-3-renewal", "doc-1", "oag-2", "inv-1", "lyr-4-banner", "agl-2-office", "tvs-1b-preseason"],
  // a moment in the middle of a match: shown over the match's own screen (the minute, the score)
  match: ["fkb-2-last", "hls-4-last", "ptt-2-twinge", "bbo-1-throw", "cup-3-debut", "con-1-corner", "lwb-1", "nem-5", "own-1-og", "ptk-3-real", "pon-4-next", "red-2-derby",
    "ref-3-cup", "rson-1b-box", "tck-1-tackle", "wko-3-minute", "wko-4-prices", "fix-2-penalty", "lgt-1-dark", "occ-2-again", "arm-2", "shs-1", "sig-1-sign", "lnm-2-last", "pht-2", "mbl-1-ball", "nem-1"],
};
const PHONE = ["bnb-2-later", "dby-3-paper", "dby-5-saturday", "occ-1b-shares", "com-1-lounge", "bcr-1", "bcr-2", "bin-1", "cpk-3-ticket", "chp-1-special", "chp-1d-deep",
  "xms-1b-letter", "fld-1-water", "gwd-4-pressure", "gch-1", "inv-3", "kit-1-sponsor", "kit-2-launch", "lan-3-leak", "lyr-3-january", "scf-1b-1971", "mbl-1d-deep",
  "nit-1-photo", "nit-3-nextlad", "red-1-office", "sig-1d-deep", "snr-1-night", "snr-2-later", "sst-2-later", "stg-3", "stu-1d-deep", "fan-3", "u9-3", "wdp-1-bride",
  "wdp-2-post", "lik-1-like", "lik-2-again", "agl-1d-deep", "lab-4-postcard", "env-2-news", "eni-2-later", "gtm-1-letter", "bbo-1d-deep", "hcg-2-later", "hcb-1-ask",
  "sgu-5", "stw-2-letter", "rld-2-later", "ref-1d-deep", "con-1d-deep", "lfi-1-letter", "exx-2-card", "toe-1-ask", "toe-2-later", "auc-2-who", "sgl-3-dinner",
  "yfc-3-parcel", "sbl-3", "tvs-2-repeat", "doc-5", "ss2-2-later", "adv-1d-deep"];
// Read as face to face, whatever the words in them match.
const FACE = ["chd-1-ask", "chd-2-dinner", "chd-3-after", "chs-1-car", "chs-1b-canteen", "glf-1-tee", "glf-2-again", "cso-3", "bts-1d-deep", "adv-1", "bfk-1-box",
  "b2-the-gaffer", "nbr-1-door", "bnb-1-read", "lan-1-carpark", "cpk-2-clip", "rrm-1", "ref-1-tunnel", "msc-1", "hck-1", "oag-1", "pht-3"];

const CON = /contract|extension|wage|clause|\bterms\b|new deal|boot deal|release clause|per week/;
const TS = /team ?sheet|starting (xi|eleven)|on the bench|dropped|line-?up|leave you out|left out/;
const TAC = /left back|right back|formation|tactic|whiteboard|magnet|\bposition\b/;
const NOTE = /^(a text|a letter|a parcel|a postcard|a message|a photo|a picture message|a card)\b|\brings\b|\btexts\b|on the radio|on the news/;
const textOf = (e) => JSON.stringify({ s: e.setup, t: e.talk?.nodes, c: e.choices?.map((c) => c.label) }).toLowerCase();

export function stageFor(arc, b) {
  const e = b.event;
  const id = b.id;
  if (e.template !== "talk-scene") return { stage: "phone" };
  // Den's first beat (Harry 28 Nov: "when you are talking to Den at first he should just be on the
  // training ground and walk up to you"): in person first; his game still opens from the talk.
  if (id === "b1-the-offer") return { stage: "3d" };
  if (JSON.stringify(e.talk ?? {}).includes('"activity"')) return { stage: "screen", gameScreen: "game" };
  for (const [k, ids] of Object.entries(SCREEN)) if (ids.includes(id)) return { stage: "screen", gameScreen: k };
  if (PHONE.includes(id)) return { stage: "phone" };
  if (FACE.includes(id)) return { stage: "3d" };
  const roles = Object.fromEntries([...arc.cast, ...(e.cast ?? [])].map((c) => [c.slot, c.pick]));
  const role = roles[e.speaker ?? arc.cast[0]?.slot];
  const txt = textOf(e);
  if (["chairman", "agent", "sponsor", "manager"].includes(role) && CON.test(txt)) return { stage: "screen", gameScreen: "contract" };
  if (["manager", "coach"].includes(role) && TS.test(txt)) return { stage: "screen", gameScreen: "team-sheet" };
  if (["manager", "coach"].includes(role) && TAC.test(txt)) return { stage: "screen", gameScreen: "tactics" };
  if (NOTE.test((e.setup ?? []).join(" ").toLowerCase())) return { stage: "phone" };
  return { stage: "3d" };
}

const write = process.argv.includes("--write");
const n = { "3d": 0, phone: 0, screen: 0 }, kinds = {};
for (const f of fs.readdirSync(DIR).filter((x) => x.endsWith(".json")).sort()) {
  const arc = JSON.parse(fs.readFileSync(DIR + f, "utf8"));
  arc.beats = arc.beats.map((b) => {
    const s = stageFor(arc, b);
    n[s.stage]++;
    if (s.gameScreen) kinds[s.gameScreen] = (kinds[s.gameScreen] ?? 0) + 1;
    // id, title, then the two words, then the beat as it was
    const { id, title, stage: _s, gameScreen: _g, ...rest } = b;
    return { id, title, stage: s.stage, ...(s.gameScreen ? { gameScreen: s.gameScreen } : {}), ...rest };
  });
  if (write) fs.writeFileSync(DIR + f, JSON.stringify(arc, null, 1) + "\n");
}
const all = n["3d"] + n.phone + n.screen;
const pc = (x) => `${x} (${Math.round((x / all) * 100)}%)`;
console.log(`${all} beats: 3d ${pc(n["3d"])}, phone ${pc(n.phone)}, screen ${pc(n.screen)}`);
console.log("screens:", kinds);
