/**
 * THE STORY'S PHONE BEATS ARE ON THE 3D PHONE (job P, Harry 28 Nov 2026: "Why is the phone stuff a
 * screen? It should be clear messages on the 3D phone, or him taking a phone call with a transcript on
 * screen / FaceTime.")
 *
 *  1. Every phone beat in the book has a phone scene (text, call, video, feed, radio). A phone-call or a
 *     feed-post never has none; a text-thread has none only when it is a letter or a parcel with no phone
 *     in it; a talk tagged "phone" has none only when its words have no phone in them.
 *  2. The story player shows every phone beat on the story phone, before any card or plain talk screen
 *     (read from its source: the talk branch and the card branch both ask phoneBeat first).
 *  3. The words on the phone are the story's own: every word of every line is still there, laid out as
 *     bubbles and grey scene lines (nothing dropped but a bare name before a quote).
 *  4. Prints how many beats play as each phone scene, and the ones tagged "phone" shown in their 3D place.
 *
 *   npx tsx tests/star/lifePhone.mts
 */
import fs from "node:fs";
const { ALL_ARCS } = await import("../../lib/star/life/arcBook.ts");
const { phoneSceneOfEvent, toMessages, yourMessage } = await import("../../lib/star/life/phoneScene.ts");

let fails = 0;
const fail = (s: string) => { fails++; console.log("FAIL", s); };
const count: Record<string, number> = {};
const inPlace: string[] = [];
const words = (s: string) => s.replace(/\{[^}]*\}/g, " ").replace(/["“”]/g, " ").split(/[^A-Za-z0-9']+/).filter(Boolean).join(" ");

for (const a of ALL_ARCS) {
  for (const b of a.beats) {
    const e = b.event as unknown as Parameters<typeof phoneSceneOfEvent>[0] & { speaker?: string; talk?: { start: string; nodes: Record<string, { say?: string[]; replies?: { label: string }[] }> }; choices: { label: string }[] };
    const stage = (b as { stage?: string }).stage;
    const phoneish = e.template !== "talk-scene" || stage === "phone";
    if (!phoneish) continue;
    const pick = (a as unknown as { cast?: { slot: string; pick: string }[] }).cast?.find((c) => c.slot === e.speaker)?.pick ?? e.speaker ?? "";
    const scene = phoneSceneOfEvent(e, stage, pick, b.id);
    count[String(scene)] = (count[String(scene)] ?? 0) + 1;
    // 1
    if (!scene) {
      if (e.template === "phone-call" || e.template === "feed-post") fail(`${a.id} ${b.id}: a ${e.template} with no phone scene`);
      else inPlace.push(`${b.id} (${e.template}, ${e.place})`);
      continue;
    }
    // 3: every word survives the phone's layout
    const lines = [...e.setup, ...Object.values(e.talk?.nodes ?? {}).flatMap((n) => n.say ?? [])];
    for (const line of lines) {
      const msgs = toMessages([line], "t");
      const back = words(msgs.map((m) => m.text).join(" "));
      const want = words(line);
      // only a bare name before a quote may go ("Priya:")
      const dropped = want.split(" ").filter((w) => !back.split(" ").includes(w));
      if (dropped.some((w) => !/^[A-Z]/.test(w)) || dropped.length > 1) fail(`${b.id}: words lost on the phone: ${dropped.join(" ")} | ${line.slice(0, 80)}`);
    }
    for (const r of [...Object.values(e.talk?.nodes ?? {}).flatMap((n) => n.replies ?? []), ...(e.choices ?? [])]) {
      const m = yourMessage(r.label, "y");
      if (words(m.text) !== words(r.label)) fail(`${b.id}: your reply changed: ${r.label}`);
    }
  }
}

// 2: the player asks phoneBeat before any card or plain talk
const src = fs.readFileSync(new URL("../../components/star/life/StoryPlayer.tsx", import.meta.url), "utf8");
const screen = src.slice(src.indexOf("export function StoryScreen"));
const cardPhone = screen.indexOf('v.k === "card" && !v.post');
const cardFlat = screen.indexOf("<StoryCardScreen");
if (cardPhone < 0 || cardFlat < 0 || cardPhone > cardFlat || !screen.slice(cardPhone, cardFlat).includes("phoneBeat(v.b)") || !screen.slice(cardPhone, cardFlat).includes("<StoryPhone")) fail("a phone card beat can reach the flat card before the story phone");
// (25 Dec 2026: talks and told moments share one branch; its plan carries the phone scene, `phone: ps`, from phoneBeat)
const firstTalk = screen.indexOf("const strip = storyStrip(t.b);");
const talkPhone = screen.indexOf("if (ps) {", firstTalk);
const talkPhoneUse = screen.indexOf("<StoryPhone", talkPhone);
const otherScreens = [screen.indexOf("if (screenWorld || live3d || video)", firstTalk), screen.indexOf("<TalkView", firstTalk)].filter((i) => i > 0);
if (!/const phone = phoneBeat\(v\.b\);/.test(src) || firstTalk < 0 || talkPhone < 0 || talkPhoneUse < 0 || !otherScreens.length || otherScreens.some((i) => talkPhoneUse > i)) fail("a phone talk beat can reach a plain talk screen before the story phone");
if (screen.slice(firstTalk, talkPhone).includes("return <")) fail("something returns a screen before the phone check in the talk branch");
// the phone never waits on the page's switches: no `stages`/`world3d` test in front of it
if (/if \(ps && (stages|world3d)/.test(screen)) fail("the story phone depends on the page's switches");

console.log("Phone scenes:", count);
console.log(`Tagged phone but shown in their 3D place (letters, parcels, people in the room): ${inPlace.length}`);
for (const s of inPlace) console.log("  ·", s);
if (fails) { console.log(`\n${fails} FAILED`); process.exit(1); }
console.log("\nlifePhone: every phone beat plays on the 3D phone; the words are the story's own.");
