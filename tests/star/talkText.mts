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
import { answerWords, cutLines, type Piece } from "../../components/star/talk/talkLines";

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
cut('"TEN OUT OF TEN" goes in the window.', 'tell: "TEN OUT OF TEN" goes in the window.');
check(cutLines('"All right," he says, nodding.', den)[0]?.how === "nodding", "how he says it is kept for the body");
const a = answerWords('"Go on then, feed me a hundred."');
check(a.said === "Go on then, feed me a hundred." && a.does === null, "an answer in quotes is said");
const b = answerWords("Walk off.");
check(b.said === null && b.does === "Walk off.", "an answer without quotes is done");

// 5 ── the whole book
const dir = "lib/star/life/book/arcs", fill = (s: string) => s.replace(/\{if [^}]+\}/g, "").replace(/\{else\}/g, " ").replace(/\{\/if\}/g, "").replace(/\{[a-z0-9]+\.name\}/gi, "Den Marsh").replace(/\{[^}]+\}/g, "Den");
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
check(texts > 3000, `the whole book was read (${texts} texts)`);

console.log(fails ? `${fails} failed` : `talk words ok: ${spots} bubble places, ${texts} texts of the book`);
process.exit(fails ? 1 : 0);
