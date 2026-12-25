/**
 * THE TALK SCREEN'S WORDS (components/star/talk/talkText.ts, talkLines.ts; Harry, 25 Dec 2026). Pure, no screen.
 *
 *  1. Reading time: 0.35 s and 0.28 s a word, never under 1.2 s.
 *  2. A long line is cut into pages: no word lost, none out of order, never over the line limit.
 *  3. The bubble: inside its area and never on a face, for every place a head can be, as long as there is room.
 *  4. Written talk → lines: his words, your words, what happens, in the order they were written.
 *  5. Every text in the book of stories goes through 2 and 4 without losing a spoken word.
 */
import { readdirSync, readFileSync } from "node:fs";
import { bare, bubblePath, FACE_CLEAR, placeBubble, readSeconds, splitPages, tightWidth, wrapLines, type HeadOnStage } from "../../components/star/talk/talkText";
import { answerWords, CALLED, cutLines, type Piece } from "../../components/star/talk/talkLines";

let fails = 0;
const check = (ok: boolean, msg: string) => { if (!ok) { fails++; if (fails < 25) console.log("FAIL", msg); } else if (process.env.V) console.log("ok  ", msg); };

// 1 ── reading time
check(readSeconds("No.") === 1.2, "a word stays up 1.2 s");
check(Math.abs(readSeconds("one two three four five six seven eight nine ten") - 3.15) < 1e-9, "ten words stay up 3.15 s");

// 2 ── pages (a letter is 9 px wide here, a space 5)
const wide = (s: string) => s.split(/\s+/).filter(Boolean).map((w) => w.length * 9);
const linesAt = (px: number) => (s: string) => wrapLines(wide(s), 5, px);
const paged = (t: string, px: number, max: number, tag: string) => {
  const p = splitPages(t, linesAt(px), max);
  check(p.join(" ") === t.trim().split(/\s+/).join(" "), `${tag}: every word is there, in order: ${t.slice(0, 60)}`);
  check(p.every((x) => linesAt(px)(x) <= max), `${tag}: no page over ${max} lines: ${t.slice(0, 60)}`);
  return p;
};
check(paged("Short.", 230, 4, "short").length === 1, "a short line is one page");
const two = paged("I'm not asking you to like it. I'm asking you to turn up on Tuesday, run until you are sick, and then do it again on Wednesday without telling anybody at all.", 230, 4, "long");
check(two.length === 2, `two sentences, two pages (${two.length})`);
check(bare("“Sign it.”") === "Sign it." && bare('"One." and "two."') === '"One." and "two."', "one pair of quotes round the whole line comes off");
check(tightWidth(wide("You were snatching at them Saturday."), 5, 260, 2).lines === 2, "a middling line hugs two lines");

// 3 ── the bubble
const over = (b: { x: number; y: number }, w: number, h: number, c: { x: number; y: number; r: number }) => Math.hypot(Math.max(b.x, Math.min(b.x + w, c.x)) - c.x, Math.max(b.y, Math.min(b.y + h, c.y)) - c.y) < c.r * FACE_CLEAR.k + FACE_CLEAR.px - 0.6;
let spots = 0, notClear = 0;
for (const [W, H, top] of [[390, 844, 52], [360, 640, 48], [412, 915, 60]] as const) {
  const area = { x: 10, y: top, w: W - 20, h: H * 0.7 - 8 - top };
  for (const [w, h] of [[120, 54], [190, 66], [262, 108]] as const) for (const r of [18, 30, 46]) for (let x = 0; x <= W; x += 26) for (let y = 20; y <= H * 0.72; y += 26) for (const mate of [false, true]) {
    const head: HeadOnStage = { x, y, r, others: mate ? [{ x: W - x, y: y + 20, r: r * 0.8 }] : [] };
    const p = placeBubble({ w, h, head, area });
    spots++;
    check(p.x >= area.x - 0.01 && p.y >= area.y - 0.01 && p.x + w <= area.x + area.w + 0.01 && p.y + h <= area.y + area.h + 0.01, `bubble ${w}x${h} inside at ${W}x${H}, head ${x},${y},${r}`);
    const hit = over(p, w, h, head) || (head.others ?? []).some((o) => over(p, w, h, o));
    check(p.clear === !hit, `it knows if it covers a face (${W}x${H} ${w}x${h} head ${x},${y},${r})`);
    if (hit) notClear++;
    check(/^M[-\d. LQZ]+$/.test(bubblePath(w, h, p.side, { x: p.tip.x - p.x, y: p.tip.y - p.y })), "its outline is a drawing");
  }
}
check(notClear === 0, `on a phone there is always a clear place (${notClear} of ${spots} covered a face)`);

// 4 ── written talk
const den = { names: ["Den", "Den Marsh", "the kit man"] };
const flat = (p: Piece[]) => p.map((x) => `${x.kind}: ${x.text}`).join(" | ");
const cut = (t: string, want: string, sp: Parameters<typeof cutLines>[1] = den) => { const got = flat(cutLines(t, sp)); check(got === want, `${t}\n       got  ${got}\n       want ${want}`); };
cut('He\'s still holding the pen. "Sign it." He looks at the door.', "tell: He's still holding the pen. | say: Sign it. | tell: He looks at the door.");
cut('"Boring," he says. "You were good."', "say: Boring. You were good.");
cut('Den says, "Come here."', "say: Come here.");
cut('Your dad: "Go on then."', 'tell: Your dad: "Go on then."');
cut('You say: "Not tonight." He nods.', "you: Not tonight. | tell: He nods.");
cut('"No worries." He asks the left back.', "say: No worries. | tell: He asks the left back.");
cut('The sign on the door says: "BACK AT TWO"', 'tell: The sign on the door says: "BACK AT TWO"');
cut("Nobody speaks for a while.", "tell: Nobody speaks for a while.");
// somebody who is not in the picture says it: it stays with his name, never in the bubble of the man you talk to
cut('"Is that him?" says an old man. "It is."', 'tell: "Is that him?" says an old man. "It is."');
cut('"Is that him?" says an old man. Den looks round. "It is."', 'tell: "Is that him?" says an old man. Den looks round. | say: It is.');
cut('"I hear he\'s on standby," says the woman behind the glass.', 'tell: "I hear he\'s on standby," says the woman behind the glass.');
cut('"He\'s keen!" somebody shouts, and the whole room goes.', 'tell: "He\'s keen!" somebody shouts, and the whole room goes.');
cut('"You\'ve got a TOP HALF," says one of them.', 'tell: "You\'ve got a TOP HALF," says one of them.');
cut('"Well, he wouldn\'t say," says Mum. She doesn\'t put the phone down.', 'tell: "Well, he wouldn\'t say," says Mum. She doesn\'t put the phone down.');
cut('An old man in a flat cap shouts, "Get rid!" "Ignore him," says Den.', 'tell: An old man in a flat cap shouts, "Get rid!" | say: Ignore him.');
cut('"He\'s got a GAME," the man tells them.', 'tell: "He\'s got a GAME," the man tells them.');
cut('"No," she says.', 'tell: "No," she says.', { names: ["Den"], she: false });
cut('"Right," says the kit man, going past. "Other one."', "say: Right. Other one.");
// somebody else does something, and then there are words: they are his, "he says" or not, until the man you talk to is back
cut('The young lad looks at you. "Ta," he says. "Really." Den turns round. "Go on."', 'tell: The young lad looks at you. "Ta," he says. "Really." Den turns round. | say: Go on.');
cut('Your mum\'s got the biscuits open. "Who\'s this one?"', 'tell: Your mum\'s got the biscuits open. "Who\'s this one?"');
cut('Your mum\'s got the biscuits open. "Not now," he says.', "tell: Your mum's got the biscuits open. | say: Not now.");
cut('Somebody asks him. "Nowhere," he says.', "tell: Somebody asks him. | say: Nowhere.");
cut('Sandra puts her head round. "One more minute."', 'tell: Sandra puts her head round. "One more minute."', { names: ["Den"], others: ["Sandra"] });
cut('"TEN OUT OF TEN" goes in the window.', 'tell: "TEN OUT OF TEN" goes in the window.');
check(cutLines('"All right," he says, nodding.', den)[0]?.how === "nodding", "how he says it is kept for the body");
const a = answerWords('"Go on then, feed me a hundred."');
check(a.said === "Go on then, feed me a hundred." && a.does === null, "an answer in quotes is said");
const b = answerWords("Walk off.");
check(b.said === null && b.does === "Walk off.", "an answer without quotes is done");

// 5 ── the whole book
const dir = process.env.BOOK ?? "lib/star/life/book/arcs", fill = (s: string) => s.replace(/\{if [^}]+\}/g, "").replace(/\{else\}/g, " ").replace(/\{\/if\}/g, "").replace(/\{[a-z0-9]+\.name\}/gi, "Den Marsh").replace(/\{[^}]+\}/g, "Den");
let texts = 0;
const one = (t: string) => {
  texts++;
  const p = cutLines(t, den);
  const quoted = [...t.replace(/[“”]/g, '"').matchAll(/"([^"]+)"/g)].map((m) => m[1]).join(" ");
  const shown = p.map((x) => x.text).join(" ").toLowerCase();
  const bagOf = (s: string) => s.toLowerCase().match(/[a-z0-9’']+/g) ?? [];
  const bag = bagOf(shown), seen = new Map<string, number>();
  for (const w of bag) seen.set(w, (seen.get(w) ?? 0) + 1);
  const lost = bagOf(quoted).filter((w) => { const n = seen.get(w) ?? 0; if (!n) return true; seen.set(w, n - 1); return false; });
  check(!lost.length, `spoken words lost (${lost.join(" ")}): ${t.slice(0, 120)}`);
  check(p.length > 0 && p.every((x) => x.text.trim().length > 0), `nothing empty: ${t.slice(0, 80)}`);
  check(p.every((x) => x.kind === "tell" || !/["“”]/.test(x.text)), `no quote marks left in a spoken line: ${t.slice(0, 100)}`);
  check(p.every((x, i) => i === 0 || !(x.kind === "tell" && p[i - 1].kind === "tell")), `two captions in a row are one: ${t.slice(0, 80)}`);
  for (const x of p) paged(x.text, 236, 4, "book");
};
const walk = (o: unknown): void => {
  if (typeof o === "string" || !o || typeof o !== "object") return;
  if (Array.isArray(o)) { o.forEach(walk); return; }
  for (const [k, v] of Object.entries(o)) {
    const say = (k === "setup" || k === "say" || k === "text" || k === "outcome") && (typeof v === "string" || (Array.isArray(v) && v.every((x) => typeof x === "string")));
    if (say) { const t = fill(Array.isArray(v) ? v.join(" ") : (v as string)).trim(); if (t) one(t); } else walk(v);
  }
};
for (const f of readdirSync(dir).filter((x) => x.endsWith(".json"))) walk(JSON.parse(readFileSync(`${dir}/${f}`, "utf8")));
// 6 ── whose words: every quote in the book with "says somebody" by it goes to the right place. Everybody has his own name here
//      (slot kitman = "Kitman"), and the one you talk to is the node's `who`. (BOOK=<folder> reads another copy of the book.)
type Any = Record<string, any>;
const V6 = "(?:says|said|asks|shouts|whispers|mutters|calls|yells|adds|replies|answers|tells (?:you|them|him|her))";
const by6 = { of: 0, his: 0, others: 0, wrong: 0 }, wrong6: string[] = [];
const nameOf = (slot: string) => `Zed${slot.replace(/[^a-z]/gi, "").toLowerCase()}`;
const whose = (raw: string, slot: string, pick: string, at: string) => {
  const t = raw.replace(/\{if [^}]+\}|\{\/if\}|\{else\}/g, " ").replace(/\{([a-z0-9]+)\.(?:name|short)\}/gi, (_, s) => nameOf(s)).replace(/\{[^}]+\}/g, "Seven").replace(/\s+/g, " ").trim();
  const names = [nameOf(slot), `the ${slot}`, ...(CALLED[pick] ?? CALLED[slot] ?? [])], p = cutLines(t, { names, others: [...new Set(t.match(/Zed[a-z]+/g) ?? [])].filter((x) => x !== nameOf(slot)) });
  if (process.env.DUMP) p.forEach((x, i) => { if (x.kind === "tell" && /"/.test(x.text)) console.log(`DUMP [${slot}] ${x.text.slice(0, 200)}`); });
  const flat6 = (x: string) => ` ${x.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()} `, mine = flat6(p.filter((x) => x.kind === "say").map((x) => x.text).join(" "));
  for (const m of t.matchAll(/"([^"]+)"/g)) {
    const after = t.slice(m.index! + m[0].length), before = t.slice(0, m.index!);
    // (counted from the front: is this really an opening mark?)
    if ((before.match(/"/g) ?? []).length % 2) continue;
    const a = new RegExp(`^,? (?:${V6} ([^.,!?"]+)|([a-z][^.,!?"]*?|Zed[a-z]+) ${V6}(?=[.,!?]| (?:to|into|from|through|at|again)\\b|$))`).exec(after), b = a ? null : new RegExp(`(?:^|[.!?"] )([^.!?"]+?) ${V6}[^.!?"]{0,30}[,:] $`).exec(before);
    const who = (a?.[1] ?? a?.[2] ?? b?.[1])?.trim();
    if (!who || /^(?:he|she|they) /i.test(who) || /\b(?:he|she|they|you|it|I)$/i.test(who) || /^(?:to|into|it|so|that|again|nothing|on|in|over|through) ?/.test(who)) continue;
    const his = names.some((n) => who.toLowerCase().startsWith(n.toLowerCase()) || who.endsWith(` ${n}`)), shown = flat6(m[1]);
    // (the same words twice in one text, "No," from both of them, cannot be told apart here)
    if (flat6(t).split(shown).length > 2) continue;
    by6.of++; by6[his ? "his" : "others"]++;
    if (mine.includes(shown) !== his && !(his && p.some((x) => x.kind === "tell" && x.text.includes(m[1])) && !mine)) { by6.wrong++; wrong6.push(`${at} [${slot}] ${his ? "his words are not in his bubble" : `"${who}" is not in the picture`}: ${before.slice(-40)}${m[0]}${after.slice(0, 50)}`); }
  }
};
const joinT = (v: unknown) => (Array.isArray(v) ? v : [v]).filter((x): x is string => typeof x === "string");
for (const f of readdirSync(dir).filter((x) => x.endsWith(".json"))) {
  const j = JSON.parse(readFileSync(`${dir}/${f}`, "utf8")) as Any;
  for (const arc of (Array.isArray(j) ? j : [j]) as Any[]) for (const beat of (arc.beats ?? []) as Any[]) {
    const e = beat.event as Any, pickOf = (s: string) => ([...(e.cast ?? []), ...(arc.cast ?? [])].find((x: Any) => x.slot === s)?.pick ?? s) as string;
    const read = (o: unknown, slot: string): void => {
      if (!o || typeof o !== "object") return;
      if (Array.isArray(o)) { o.forEach((x) => read(x, slot)); return; }
      const w = typeof (o as Any).who === "string" ? (o as Any).who : slot;
      for (const [k, v] of Object.entries(o as Any)) if (["setup", "say", "outcome", "text"].includes(k) && joinT(v).length) joinT(v).forEach((t) => whose(t, w, pickOf(w), `${f}/${beat.id}`)); else read(v, w);
    };
    read(e, e.speaker ?? "");
  }
}
if (process.env.V || by6.wrong) console.log(wrong6.slice(0, Number(process.env.N ?? 12)).join("\n"));
console.log(`whose words: ${by6.of} quotes with a name by them, ${by6.his} said by the one you talk to, ${by6.others} by somebody who is not in the picture, ${by6.wrong} in the wrong place`);
check(by6.wrong <= 0, `quotes in the wrong place: ${by6.wrong}`);
check(texts > 3000, `the whole book was read (${texts} texts)`);

console.log(fails ? `${fails} failed` : `talk words ok: ${spots} bubble places, ${texts} texts of the book`);
process.exit(fails ? 1 : 0);
