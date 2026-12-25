/** Scripts and pages: nothing written is lost, whoever wrote it and whatever they wrote over. */
import { describe, expect, it } from "vitest";
import { refLine, refsIn, saidWords, saySeconds } from "../shared/page";
import { run } from "../worker/core/areas";
import { claude, harry, helper, mikey, viewer, world, type World } from "./world";

const MIN = 60_000;
const script = (w: World) => { const v = w.as(harry, "video.create", { title: "Real Madrid 2018" }); return { v, d: w.as(harry, "doc.save", { videoId: v.id, body: "one", rev: 0 }) }; };
const kept = (w: World, id: string) => w.as(harry, "doc.history", { id }).map((r) => w.as(harry, "doc.version", { id, revId: r.id }).body);

describe("saving a script", () => {
  it("stops two people who start the same script at once", () => {
    const { w, v } = (() => { const w = world(); return { w, ...script(w) }; })();
    expect(() => w.as(mikey, "doc.save", { videoId: v.id, body: "two", rev: 0 })).toThrow(/Harry changed this just now/);
    expect(w.as(mikey, "doc.save", { videoId: v.id, body: "one", rev: 0 }).rev).toBe(1); // the same words are no quarrel
  });
  it("says whose Claude it was, and tells a Claude how to save again", () => {
    const w = world(), { v, d } = script(w); const e = w.as(claude, "doc.save", { id: d.id, body: "two", rev: d.rev });
    expect(e).toMatchObject({ rev: 2, changedBy: "u_mikey", changedVia: "claude", changedLabel: "Mikey's Claude" });
    expect(() => w.as(harry, "doc.save", { id: d.id, body: "three", rev: 1 })).toThrow(/Mikey's Claude changed this just now. Open it again/);
    w.as(harry, "doc.save", { id: d.id, body: "three", rev: 2 }); expect(() => w.as(claude, "doc.save", { videoId: v.id, body: "four", rev: 2 })).toThrow(/"rev" number/); expect(() => w.as(claude, "doc.save", { videoId: v.id, body: "four" })).toThrow(/Harry changed this/);
    expect(w.as(harry, "doc.history", { id: d.id }).map((r) => [r.rev, r.by, r.label, r.letters])).toEqual([[2, "u_mikey", "Mikey's Claude", 3], [1, "u_harry", null, 3]]);
  });
  it("keeps one version for ten minutes of your own typing, and always what somebody else wrote", () => {
    const w = world(), { d } = script(w); let rev = d.rev;
    const save = (body: string, who = harry, more = {}) => { rev = w.as(who, "doc.save", { id: d.id, body, rev, ...more }).rev; };
    save("one two"); save("one two three"); expect(kept(w, d.id)).toEqual([]);
    w.clock.now += 11 * MIN; save("one two three four"); expect(kept(w, d.id)).toEqual(["one two three"]);
    save("Mikey's words", mikey); expect(kept(w, d.id)[0]).toBe("one two three four"); save("Harry's again"); expect(kept(w, d.id)[0]).toBe("Mikey's words");
  });
  it("keeps the text when a lot of it is cut, when asked to, and not twice", () => {
    const w = world(), { d } = script(w), long = "word ".repeat(80).trim(); let rev = w.as(harry, "doc.save", { id: d.id, body: long, rev: d.rev }).rev;
    rev = w.as(harry, "doc.save", { id: d.id, body: "", rev }).rev; expect(kept(w, d.id)).toEqual([long]);
    rev = w.as(harry, "doc.save", { id: d.id, body: "mine", rev }).rev; rev = w.as(harry, "doc.save", { id: d.id, body: "mine too", rev, keep: true }).rev; expect(kept(w, d.id)).toEqual(["mine", long]);
    w.as(harry, "doc.restore", { id: d.id, revId: w.as(harry, "doc.history", { id: d.id })[1]!.id }); expect(kept(w, d.id)).toEqual(["mine too", "mine", long]);
  });
  it("keeps even a short text that is emptied a moment after it was written", () => { const w = world(), { d } = script(w); w.as(harry, "doc.save", { id: d.id, body: "one two", rev: 1 }); expect(kept(w, d.id)).toEqual([]); w.as(harry, "doc.save", { id: d.id, body: " ", rev: 2 }); expect(kept(w, d.id)).toEqual(["one two"]); });
  it("brings an older version back without losing the one it replaces, even a minute old", () => {
    const w = world(), { d } = script(w); w.as(claude, "doc.save", { id: d.id, body: "two", rev: 1 }); w.as(claude, "doc.save", { id: d.id, body: "two and a bit", rev: 2 });
    const h = w.as(claude, "doc.history", { id: d.id }); expect(w.as(claude, "doc.restore", { id: d.id, revId: h[0]!.id }).body).toBe("one"); expect(kept(w, d.id)).toEqual(["two and a bit", "one"]);
    expect(() => w.as(harry, "doc.restore", { id: d.id, revId: "nope1" })).toThrow(/gone/);
  });
  it("puts words that gave way in the history, and leaves the page as it is", () => {
    const w = world(), { d } = script(w); w.as(mikey, "doc.save", { id: d.id, body: "one by Mikey", rev: 1 }); const now = w.as(harry, "doc.aside", { id: d.id, body: "one by Harry" });
    expect(now).toMatchObject({ body: "one by Mikey", rev: 4 }); expect(kept(w, d.id)).toEqual(["one by Harry", "one by Mikey", "one"]); expect(w.as(harry, "doc.history", { id: d.id })[0]).toMatchObject({ by: "u_harry", rev: 3 });
    expect(w.as(harry, "doc.aside", { id: d.id, body: "one by Mikey" }).rev).toBe(4); expect(w.as(harry, "doc.aside", { id: d.id, body: " " }).rev).toBe(4); expect(kept(w, d.id)).toHaveLength(3); expect(() => w.as(viewer, "doc.aside", { id: d.id, body: "x" })).toThrow(/look and leave notes/);
  });
  it("never keeps an empty end, and never takes one for a change", () => {
    const w = world(), v = w.as(harry, "video.create", { title: "Quiz", script: "Hook\n\n" }), d = w.as(harry, "doc.get", { videoId: v.id })!; expect(d.body).toBe("Hook"); const said = () => w.db.all<{ n: number }>("SELECT count(*) n FROM events WHERE kind='script_saved'")[0]!.n, was = said();
    w.clock.now += 40 * MIN; for (const body of ["Hook\n", "Hook  ", "Hook\n\n\n", "Hook"]) for (const who of [mikey, claude, harry]) expect(w.as(who, "doc.save", { id: d.id, body, rev: 1 })).toMatchObject({ rev: 1, body: "Hook", changedBy: d.changedBy, changedAt: d.changedAt });
    expect(said()).toBe(was); expect(w.as(harry, "doc.history", { id: d.id })).toEqual([]);
    expect(w.as(claude, "doc.save", { id: d.id, body: "  Hook\n\nBeats\n", rev: 1 })).toMatchObject({ rev: 2, body: "  Hook\n\nBeats" }); expect(said()).toBe(was + 1); expect(w.as(harry, "doc.save", { kind: "page", title: "Plan", body: "January\n" }).body).toBe("January");
    // One that is in there from before, with an empty end: opened and saved by somebody else, it is still nobody's change. The next real change tidies it.
    w.db.run("UPDATE docs SET body=? WHERE id=?", "Hook\n\nBeats\n", d.id); expect(w.as(harry, "doc.save", { id: d.id, body: "Hook\n\nBeats", rev: 2 })).toMatchObject({ rev: 2, changedVia: "claude" }); expect(w.as(harry, "doc.save", { id: d.id, body: "Hook\n\nBeats", rev: 1 }).rev).toBe(2); // the same words are no quarrel either
    expect(w.as(harry, "doc.save", { id: d.id, body: "Hook\n\nBeats\n\nEnd\n", rev: 2 })).toMatchObject({ rev: 3, body: "Hook\n\nBeats\n\nEnd", changedBy: "u_harry" }); expect(kept(w, d.id)[0]).toBe("Hook\n\nBeats\n");
    const old = w.as(harry, "doc.history", { id: d.id })[0]!; expect(w.as(harry, "doc.restore", { id: d.id, revId: old.id })).toMatchObject({ rev: 4, body: "Hook\n\nBeats" }); expect(w.as(harry, "doc.restore", { id: d.id, revId: old.id }).rev).toBe(4);
  });
  it("lets an owner delete the older versions for good, and nobody else", () => {
    const w = world(), d = w.as(harry, "doc.save", { kind: "page", title: "Plan", body: "The secret" }); w.clock.now += 40 * MIN; w.as(harry, "doc.save", { id: d.id, body: "Nothing to see" }); w.clock.now += 40 * MIN; w.as(harry, "doc.save", { id: d.id, body: "Still nothing" }); expect(kept(w, d.id)).toEqual(["Nothing to see", "The secret"]);
    for (const who of [helper, claude]) expect(() => w.as(who, "doc.forget", { id: d.id }), who.name).toThrow(); expect(kept(w, d.id)).toHaveLength(2);
    expect(w.as(harry, "doc.forget", { id: d.id })).toEqual({ gone: 2 }); expect(kept(w, d.id)).toEqual([]); expect(w.as(harry, "doc.get", { id: d.id })).toMatchObject({ body: "Still nothing", rev: 3 }); expect(JSON.stringify(w.db.all("SELECT * FROM docs")) + JSON.stringify(w.db.all("SELECT * FROM events"))).not.toContain("secret"); expect(w.as(harry, "doc.forget", { id: d.id })).toEqual({ gone: 0 });
  });
  it("shows a version with the one before it", () => {
    const w = world(), { d } = script(w); w.as(claude, "doc.save", { id: d.id, body: "two", rev: 1 }); w.as(harry, "doc.save", { id: d.id, body: "three", rev: 2 });
    const h = w.as(viewer, "doc.history", { id: d.id }); expect(w.as(viewer, "doc.version", { id: d.id })).toMatchObject({ body: "three", before: "two", by: "u_harry", label: null, rev: 3 });
    expect(w.as(viewer, "doc.version", { id: d.id, revId: h[0]!.id })).toMatchObject({ body: "two", before: "one", label: "Mikey's Claude" }); expect(w.as(viewer, "doc.version", { id: d.id, revId: h[1]!.id }).before).toBeNull();
    const other = w.as(harry, "doc.save", { title: "Other", body: "x" }); expect(() => w.as(viewer, "doc.version", { id: other.id, revId: h[0]!.id })).toThrow(/gone/);
  });
  it("typing wakes the Plan when a script begins or is emptied, not at every save: an open Plan reads every video again each time", () => {
    const w = world(), v = w.as(harry, "video.create", { title: "Real Madrid 2018" }); let rev = 0;
    const wakes = (body: string) => { const r = run(w.db, harry, w.out, "doc.save", { videoId: v.id, body, rev }); rev = r.result.rev; expect(r.changed).toContain("docs"); expect(r.changed.includes("pages")).toBe(r.changed.includes("videos")); return r.changed.includes("videos"); }, has = () => w.as(harry, "videos.list", {})[0]!.hasScript;
    expect([wakes("They"), has()]).toEqual([true, true]); expect([wakes("They won"), wakes("They won it"), wakes("They won it three times")]).toEqual([false, false, false]); expect([wakes(" "), has()]).toEqual([true, false]); expect(run(w.db, harry, w.out, "doc.save", { videoId: v.id, body: "  ", rev }).changed).toEqual([]); expect([wakes("Again"), has()]).toEqual([true, true]);
    const d = w.as(harry, "doc.get", { videoId: v.id })!, old = w.as(harry, "doc.history", { id: d.id })[0]!; expect([wakes(""), has()]).toEqual([true, false]); expect(run(w.db, harry, w.out, "doc.restore", { id: d.id, revId: old.id }).changed.sort()).toEqual(["docs", "pages", "videos"]); expect(has()).toBe(true); // brought back, the Plan knows there is a script again
  });
  it("the list of pages hears when one is made, named, begun, emptied, moved or put away, not at every save", () => {
    const w = world(), v = w.as(harry, "video.create", { title: "Real Madrid 2018" }), wakes = (name: "doc.save" | "doc.archive" | "doc.belong" | "board.create" | "board.rename" | "board.archive" | "board.open" | "board.put", args: object) => { const r = run(w.db, harry, w.out, name, args as never); return [r.changed.includes("pages"), r.result as { id: string }] as const; };
    const [made, d] = wakes("doc.save", { title: "Plan", kind: "page" }); expect(made).toBe(true); for (const [name, more, yes] of [["doc.save", { body: "Three" }, true], ["doc.save", { body: "Three shorts" }, false], ["doc.save", { title: "Plan", body: "Three shorts a day" }, false], ["doc.save", { title: "The plan" }, true], ["doc.belong", { videoId: v.id }, true], ["doc.archive", {}, true], ["doc.save", { body: "" }, true]] as const) expect(wakes(name, { id: d.id, ...more })[0], `${name} ${JSON.stringify(more)}`).toBe(yes);
    const [begun, b] = wakes("board.create", { title: "Ideas" }); expect(begun).toBe(true); w.clock.now += 120_000; expect([wakes("board.put", { boardId: b.id, items: [{ kind: "note", x: 0, y: 0, w: 200, h: 100, data: { text: "Hi" } }] })[0], wakes("board.rename", { id: b.id, title: "More ideas" })[0], wakes("board.archive", { id: b.id })[0], wakes("board.open", { videoId: v.id })[0], wakes("board.open", { videoId: v.id })[0]]).toEqual([false, true, true, true, false]);
    expect(run(w.db, harry, w.out, "video.create", { title: "With a script", script: "Hook" }).changed).toContain("pages");
  });
  it("an empty script is a place to put a picture, not a script", () => {
    const w = world(), v = w.as(harry, "video.create", { title: "Ten questions" }); const d = w.as(harry, "doc.save", { videoId: v.id, body: "", rev: 0 }); expect(w.as(harry, "video.get", { id: v.id }).video).toMatchObject({ stage: "idea", hasScript: false });
    w.as(harry, "doc.save", { id: d.id, body: "Hook", rev: 1 }); expect(w.as(harry, "video.get", { id: v.id }).video).toMatchObject({ stage: "script", hasScript: true });
  });
  it("a viewer reads and never changes", () => {
    const w = world(), { d } = script(w); expect(w.as(viewer, "doc.get", { id: d.id })!.body).toBe("one");
    expect(() => w.as(viewer, "doc.save", { id: d.id, body: "no", rev: 1 })).toThrow(/look and leave notes/); expect(() => w.as(viewer, "doc.belong", { id: d.id, videoId: null })).toThrow(/look and leave notes/);
  });
});

describe("pages", () => {
  it("belong to a video or to none", () => {
    const w = world(), { v, d } = script(w), page = w.as(harry, "doc.save", { title: "Research", body: "Facts" });
    expect(w.as(harry, "docs.list", {}).map((p) => p.id)).toEqual([page.id]);
    expect(w.as(claude, "doc.belong", { id: page.id, videoId: v.code }).videoId).toBe(v.id); expect(w.as(harry, "docs.list", {})).toEqual([]); expect(w.as(harry, "video.get", { id: v.id }).docs.map((x) => [x.kind, x.title])).toEqual([["script", "Script"], ["page", "Research"]]);
    expect(w.as(harry, "doc.get", { videoId: v.id })!.id).toBe(d.id); // the script is still the script
    expect(w.as(harry, "doc.belong", { id: page.id, videoId: null }).videoId).toBeNull(); expect(w.as(harry, "docs.list", {})).toHaveLength(1);
    expect(() => w.as(harry, "doc.belong", { id: d.id, videoId: null })).toThrow(/script, so it stays/); expect(() => w.as(harry, "doc.belong", { id: page.id, videoId: "999" })).toThrow(/no video called/);
  });
});

describe("words in a page", () => {
  it("names what is placed so the line can always be read back", () => {
    for (const name of ["Ronaldo or Messi", "a [b] c", "with `ticks` and \\ slash", "  ", "two\nlines"]) { const line = refLine({ what: "swipe", id: "w1234", name }); expect(refsIn(line)).toEqual([{ what: "swipe", id: "w1234", name: line.slice(1, line.indexOf("]")), picture: false }]); expect(line).not.toMatch(/[`\\\n]/); }
    expect(refLine({ what: "file", id: "f1234", name: "", picture: true })).toBe("![Untitled](hub:file/f1234)");
  });
  it("counts only what is said out loud", () => {
    const words = (n: number) => Array.from({ length: n }, () => "goal").join(" ");
    expect(saySeconds(words(165))).toBe(60); expect(saySeconds(`# Hook\n\n${words(55)}\n\n[B-ROLL: the stadium at night]\n\n(slowly)\n\n> note to self\n\n[Example one two three](hub:swipe/w1234)`)).toBe(20);
    expect(saySeconds(`1. ${words(55)}\n2. ${words(55)}`)).toBe(40);
  });
  it("gives back the words to say, as plain words", () => {
    expect(saidWords("# Hook\n\nThey won it **three** times. *Who* is ~~not~~ still there?\\\nNobody.\n\n[B-ROLL: Ramos]\n\n1. (slowly) Marcelo, [left foot] of course\n2. Read [this](https://x.com/a) at 5 * 3 = 15\n- [ ] snake_case\n\n| a | b |\n| --- | --- |\n\n[Harry]: And you?\n\n---\n\n[An example](hub:swipe/w1234)"))
      .toBe("They won it three times. Who is not still there?\nNobody.\n\nMarcelo, of course\nRead this at 5 * 3 = 15\nsnake_case\n\nAnd you?");
  });
  it("takes the times on the lines over counting words, and a time of day is not one", () => {
    const kit = 'Format: one sleeve on screen, then the full shirt.\n\n**0:00-0:03** Screen: one sleeve, big. Say and show: "Can you name the kit from one sleeve?"\n\n**0:03-0:09** Kit 1 (easy). Say: "Number one. Easy start." Timer. Reveal: CELTIC home.\n\n**0:09-0:35** Kit 2. Say: "Number two." Timer.';
    expect(saySeconds(kit)).toBe(35); expect(saidWords(kit)).toBe("Can you name the kit from one sleeve?\nNumber one. Easy start.\nNumber two.");
    const open = "**0:00** If you were born as Ronaldo, a debt would buy you.\n> DRAWN: a boy on a plane\n\n**0:06** Your dad would die.\n\n**10:02** " + "goal ".repeat(55); expect(saySeconds(open)).toBe(602 + 20); expect(saidWords(open)).toMatch(/^If you were born as Ronaldo, a debt would buy you\.\n\nYour dad would die\.\n\ngoal goal/);
    expect(saidWords("20:45 at the Bernabéu.\n\n21:10 he scores.\n\n22:30 it is over.")).toBe("20:45 at the Bernabéu.\n\n21:10 he scores.\n\n22:30 it is over."); expect(saidWords('Fans say: "he is finished." But look at this.')).toBe('Fans say: "he is finished." But look at this.');
  });
  it("finds what is said in every way our own scripts are written, and leaves out the rest of the page", () => {
    const table = '# 001 script v3\n\nRewrite from the notes.\n\n## Visual rules\n- No cut-outs\n\n## The script\n\n| Key | Part | Spoken | On screen |\n|---|---|---|---|\n| L01 | intro | "He barely touches the ball." | Haaland, **full body** |\n| L02 | intro | "Twenty-four." | Counter to **24** |\n| L03 | one | "And that\'s *normal* for him." | |\n\n## Facts and sources\n\n| Claim | Status |\n|---|---|\n| 24 touches | one source |';
    expect(saidWords(table)).toBe("He barely touches the ball.\nTwenty-four.\nAnd that's normal for him.");
    expect(saidWords("**What was wrong:** the hook came late.\n\n### THE CHARGE\n> {H1} (old) He is always on the floor.\n> {O1} (new) He's not the only one.\n\n### THE VERDICT\n> {V1} (new) So our answer is no.\n\n## Cut from v5, and why\n- The purple cards")).toBe("He is always on the floor.\nHe's not the only one.\nSo our answer is no.");
    expect(saidWords("Everybody left without him.\n\nHe stayed in goal.\n\n## Where the facts come from\n- A newspaper, 1937")).toBe("Everybody left without him.\n\nHe stayed in goal."); expect(saidWords("## Hook\nThree facts nobody knows.\n\n## 3 facts about Pelé\nHe scored.\n\n## Titles he won\nThree.")).toBe("Three facts nobody knows.\n\nHe scored.\n\nThree.");
  });
});
