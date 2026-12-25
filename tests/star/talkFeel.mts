/**
 * HOW A LINE FEELS (lib/star/life/talkFeel.ts; Harry, 25 Dec 2026: "faces never react"). Pure, no screen.
 *
 *  1. The story's own word wins, then what the page says he does, then the tone, then the words.
 *  2. A caption is acted by the right man ("You nod." is you).
 *  3. Over the whole book of stories: many different faces, no face on more than half the lines, a body that does
 *     something on most lines, and every answer gets a reaction.
 */
import { readdirSync, readFileSync } from "node:fs";
import { ACTS, doneBy, FACES, feelingOf, reactionTo, type ReplyTone, type TalkFeel } from "../../lib/star/life/talkFeel";
import { answerWords, cutLines } from "../../components/star/talk/talkLines";

let fails = 0;
const check = (ok: boolean, msg: string) => { if (!ok) { fails++; if (fails < 25) console.log("FAIL", msg); } else if (process.env.V) console.log("ok  ", msg); };
const good = (f: TalkFeel) => (FACES as readonly string[]).includes(f.face) && (ACTS as readonly string[]).includes(f.act) && f.amount >= 0 && f.amount <= 1;

// 1
check(feelingOf({ text: "Fine.", feel: "angry" }).face === "angry", "the story's own face wins");
check(feelingOf({ text: "Fine.", feel: { act: "arms-folded" } }).act === "arms-folded", "the story's own move wins");
check(feelingOf({ text: "Fine.", how: "and grins" }).face === "grin", "what the page says he does comes next");
check(feelingOf({ text: "I'm so proud of you.", tone: null }).face === "proud", "the words count when nothing else does");
check(feelingOf({ text: "Get out.", tone: null }).face === "angry", "an angry line is angry");
check(feelingOf({ text: "Not a chance.", tone: "fiery" }).face === "angry", "a fiery answer is angry");
check(feelingOf({ text: "OUT", tone: null }).how === "shout" && feelingOf({ text: "… yeah.", tone: null }).how === "quiet", "capitals are shouted, a line that trails in is quiet");
const same = { text: "See you Tuesday then.", seed: 3 };
check(JSON.stringify(feelingOf(same)) === JSON.stringify(feelingOf(same)), "the same line feels the same every time");
check(["grin", "elated", "laughing"].includes(reactionTo({ tone: "kind", text: "x", mood: 2 }).face) && ["angry", "shocked"].includes(reactionTo({ tone: "fiery", text: "x", mood: -2 }).face), "the mood the story gives decides how he takes it");

// 2
check(doneBy("He shrugs.", "them")?.act === "shrug" && doneBy("He shrugs.", "you") === null, "he shrugs, not you");
check(doneBy("You nod.", "you")?.act === "nod" && doneBy("You nod.", "them") === null, "you nod, not him");
check(doneBy("Den puts his head in his hands.", "them", ["Den"])?.act === "hands-on-head", "a name is him too");
check(doneBy("It's raining on the car park.", "them") === null, "rain is nobody");

// 3
const dir = "lib/star/life/book/arcs", fill = (s: string) => s.replace(/\{if [^}]+\}/g, "").replace(/\{else\}/g, " ").replace(/\{\/if\}/g, "").replace(/\{[^}]+\}/g, "Den");
const faces = new Map<string, number>(), acts = new Map<string, number>(), react = new Map<string, number>();
let lines = 0, replies = 0;
const bump = (m: Map<string, number>, k: string) => m.set(k, (m.get(k) ?? 0) + 1);
for (const f of readdirSync(dir).filter((x) => x.endsWith(".json"))) {
  const a = JSON.parse(readFileSync(`${dir}/${f}`, "utf8"));
  for (const b of a.beats ?? []) for (const n of Object.values<{ say?: string | string[]; replies?: { label?: string; tone?: ReplyTone; silent?: boolean; mood?: number }[] }>(b.event?.talk?.nodes ?? {})) {
    const say = fill(Array.isArray(n.say) ? n.say.join(" ") : n.say ?? "");
    const p = cutLines(say, { names: ["Den"] });
    p.forEach((x, i) => {
      if (x.kind !== "say") return;
      const g = feelingOf({ text: x.text, how: x.how, before: p[i - 1]?.kind === "tell" ? p[i - 1].text : null, seed: i + lines });
      lines++; check(good(g), `a real face and move: ${x.text.slice(0, 60)}`); bump(faces, g.face); bump(acts, g.act);
    });
    for (const r of n.replies ?? []) {
      const said = answerWords(fill(r.label ?? "")).said ?? "", tone = r.silent ? "silent" as const : r.tone ?? "calm";
      const you = feelingOf({ text: said, tone, seed: replies }), him = reactionTo({ tone, text: said, mood: r.mood, seed: replies });
      replies++; check(good(you) && good(him), `your answer and his reaction: ${said.slice(0, 50)}`); bump(react, him.face);
    }
  }
}
const share = (m: Map<string, number>, k: string, of: number) => (m.get(k) ?? 0) / of;
check(lines > 800 && replies > 2000, `the whole book was read (${lines} lines, ${replies} answers)`);
check(faces.size >= 9, `at least nine different faces in the stories (${faces.size})`);
for (const [k] of faces) check(share(faces, k, lines) < 0.5, `no face on half the lines (${k} ${Math.round(share(faces, k, lines) * 100)}%)`);
check(share(acts, "none", lines) < 0.35, `the body does something on most lines (nothing on ${Math.round(share(acts, "none", lines) * 100)}%)`);
for (const [k] of acts) if (k !== "none") check(share(acts, k, lines) < 0.35, `no move on a third of the lines (${k} ${Math.round(share(acts, k, lines) * 100)}%)`);
check(react.size >= 5, `at least five ways to take an answer (${react.size})`);
if (process.env.V) for (const [n, m, of] of [["faces", faces, lines], ["moves", acts, lines], ["reactions", react, replies]] as const) console.log(n, [...m].sort((p, q) => q[1] - p[1]).map(([k, v]) => `${k} ${Math.round((v / of) * 100)}%`).join(" · "));

console.log(fails ? `${fails} failed` : `feelings ok: ${lines} lines with ${faces.size} faces and ${acts.size} moves, ${replies} answers with ${react.size} reactions`);
process.exit(fails ? 1 : 0);
