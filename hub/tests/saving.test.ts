/** Nobody loses a word: typing, losing the line, closing the tab, two people at once. */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { read, write } from "../shared/markdown";
import { mergeText } from "../web/src/screens/script/changes";
import { Saver, type Draft, type Saved, type SaveState } from "../web/src/screens/script/saving";
import { Keeper } from "../web/src/screens/script/keeper";
import { schemaOf } from "../web/src/screens/script/schema";
import { dice, SEEN } from "./dice";

/** A hub with one page in it, and people's screens looking at it. */
function hub(body: string | null) {
  const h = { page: body === null ? null : ({ id: "d1", rev: 1, body, changedBy: "mikey", changedVia: "site", changedAt: 0 } as Saved), kept: [] as string[], down: false, /** It saves, but its answer gets lost on the way back. */ deaf: false, no: null as string | null, slow: 0, asked: 0 };
  const fail = (code: string, m: string) => Object.assign(new Error(m), { code });
  const screen = (who: string, drawer: { d: Draft | null } = { d: null }) => {
    const s = { text: h.page?.body ?? "", said: [] as string[], saver: null as unknown as Saver, drawer, type: (t: string) => { s.text = t; s.saver.typed(); } };
    s.saver = new Saver({
      has: h.page && { ...h.page }, text: () => s.text, show: (t) => { s.text = t; }, tell: (x: SaveState) => { if (s.said.at(-1) !== x.is) s.said.push(x.is); }, now: () => Date.now(),
      draft: { get: () => drawer.d, set: (d) => { drawer.d = d; } }, look: async () => { if (h.down) throw fail("net", "off"); return h.page && { ...h.page }; },
      aside: async (_id, mine) => { h.asked++; if (h.slow) await new Promise((r) => setTimeout(r, h.slow)); if (h.down) throw fail("net", "off"); if (h.page!.body !== mine) { h.kept.push(h.page!.body, mine); h.page = { ...h.page!, rev: h.page!.rev + 2, changedBy: who, changedAt: Date.now() }; } if (h.deaf) throw fail("net", "off"); return { ...h.page! }; },
      send: async (a) => {
        h.asked++; if (h.slow) await new Promise((r) => setTimeout(r, h.slow)); if (h.down) throw fail("net", "off"); if (h.no) throw fail("bad", h.no);
        if ((h.page?.rev ?? 0) !== a.rev && h.page?.body !== a.body) throw fail("clash", "Somebody changed this.");
        if (h.page && (a.keep || h.page.changedBy !== who) && h.page.body.trim() && h.page.body !== a.body) h.kept.push(h.page.body);
        h.page = { id: "d1", rev: (h.page?.rev ?? 0) + (h.page?.body === a.body ? 0 : 1), body: a.body, changedBy: who, changedVia: "site", changedAt: Date.now() }; if (h.deaf) throw fail("net", "off"); return { ...h.page };
      },
    });
    return s;
  };
  return { h, screen };
}
const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);
beforeEach(() => { vi.useFakeTimers(); }); afterEach(() => { vi.useRealTimers(); });

describe("one person writing", () => {
  it("saves a second after they stop, and says so", async () => {
    const { h, screen } = hub("One"), s = screen("harry"); s.type("One t"); await pass(500); s.type("One two"); await pass(900); expect(h.asked).toBe(0); await pass(200);
    expect(h.page).toMatchObject({ body: "One two", rev: 2 }); expect(s.said).toEqual(["typing", "saving", "saved"]); expect(s.drawer.d).toBeNull();
  });
  it("saves every few seconds while they never stop", async () => {
    const { h, screen } = hub(""), s = screen("harry"); for (let i = 0; i < 100; i++) { s.type(`w${i}`); await pass(200); } expect(h.asked).toBeGreaterThanOrEqual(3); expect(h.asked).toBeLessThanOrEqual(4); await pass(2000); expect(h.page!.body).toBe("w99"); expect(s.saver.state.is).toBe("saved");
  });
  it("does not save a page nobody changed, or one that was put back as it was", async () => {
    const { h, screen } = hub("One"), s = screen("harry"); s.type("One!"); s.type("One"); await pass(3000); await s.saver.leave(); expect(h.asked).toBe(0); expect(s.said).toEqual(["typing", "saved"]);
  });
  it("saves what was typed while the last save was still on its way", async () => {
    const { h, screen } = hub("One"), s = screen("harry"); h.slow = 3000; s.type("Two"); await pass(1100); s.type("Three"); await pass(12_000); expect(h.page).toMatchObject({ body: "Three", rev: 3 }); expect(s.saver.state.is).toBe("saved"); expect(s.drawer.d).toBeNull();
  });
  it("keeps a copy on the device while there is no connection, and saves when it is back", async () => {
    const { h, screen } = hub("One"), s = screen("harry"); h.down = true; s.type("One, offline"); await pass(1500); expect(s.saver.state.is).toBe("offline"); expect(s.drawer.d).toMatchObject({ body: "One, offline", base: "One", rev: 1 });
    s.type("One, offline still"); await pass(4000); expect(s.drawer.d!.body).toBe("One, offline still"); h.down = false; s.saver.online(); await pass(10); expect(h.page!.body).toBe("One, offline still"); expect(s.saver.state.is).toBe("saved"); expect(s.drawer.d).toBeNull();
  });
  it("tries again by itself, even if nobody says the connection is back", async () => { const { h, screen } = hub("One"), s = screen("harry"); h.down = true; s.type("Two"); await pass(20_000); h.down = false; await pass(31_000); expect(h.page!.body).toBe("Two"); });
  it("says why the hub said no, and keeps the words", async () => { const { h, screen } = hub("One"), s = screen("harry"); h.no = "Too long."; s.type("Two"); await pass(1500); expect(s.saver.state).toEqual({ is: "stopped", why: "Too long." }); expect(s.drawer.d!.body).toBe("Two"); h.no = null; s.type("Twa"); await pass(1500); expect(h.page!.body).toBe("Twa"); });
  it("makes the copy first when the tab closes", async () => { const { h, screen } = hub("One"), s = screen("harry"); h.slow = 50; s.type("Two"); void s.saver.save({ closing: true }); expect(s.drawer.d!.body).toBe("Two"); await pass(100); expect(h.page!.body).toBe("Two"); expect(s.drawer.d).toBeNull(); });
  it("starts a script that did not exist", async () => { const { h, screen } = hub(null), s = screen("harry"); s.type("Hook"); await pass(1100); expect(h.page).toMatchObject({ rev: 1, body: "Hook" }); expect(s.saver.id).toBe("d1"); });
});

describe("only looking at a page", () => {
  // What is on the screen here is the text as this editor would write it, which is often not letter for letter what was saved.
  it.each(SEEN)("never saves it: %s", async (_, body) => {
    const { h, screen } = hub(body), s = screen("harry"), rough = write(read(body)); s.text = rough; expect(s.saver.open()).toBeNull(); expect(s.saver.dirty).toBe(false);
    await s.saver.save(); await s.saver.save({ closing: true }); s.saver.online(); await pass(60_000); await s.saver.leave(); expect(s.saver.hand()).toBeNull(); await pass(60_000);
    expect(h.asked).toBe(0); expect(h.page).toMatchObject({ body, rev: 1, changedBy: "mikey" }); expect(s.said).toEqual([]); expect(s.drawer.d).toBeNull();
    // Somebody else's change comes in: it is shown, and that is all.
    const b = screen("harry"); b.text = rough; h.page = { ...h.page!, rev: 2, body: `Quite another thing.\n\n${body}` }; b.saver.arrived({ ...h.page }); await b.saver.save({ closing: true }); await b.saver.leave(); await pass(60_000); expect(b.text).toBe(h.page.body); expect(h.asked).toBe(0); expect(h.page.rev).toBe(2);
  });
  it("gives a page nobody touched back letter for letter, also after a word was typed and taken out again", () => {
    const schema = schemaOf(); for (const [name, body] of [...SEEN, ...Array.from({ length: 300 }, (_, i) => [`random ${i}`, `${dice(i).text()}\n \n`] as const)]) {
      const k = new Keeper(schema), doc = k.open(body); expect(k.text(doc), name).toBe(body); const line = schema.nodes.paragraph!, more = doc.copy(doc.content.addToEnd(line.create(null, schema.text("More")))), back = schema.nodeFromJSON(doc.toJSON()) as typeof doc;
      expect(k.text(more), name).toMatch(/More$/); expect(k.text(back), name).toBe(body); expect(k.text(back.copy(back.content.addToEnd(line.create()).addToEnd(line.create()))), name).toBe(body); // the editor likes an empty line at the end
    }
  });
  it("still saves the first real letter, and only once", async () => {
    const { h, screen } = hub("Hello there.\n"), s = screen("harry"); s.text = "Hello there."; s.type("Hello there. Hi"); await pass(1100); expect(h.page).toMatchObject({ body: "Hello there. Hi", rev: 2 }); await s.saver.save({ closing: true }); await s.saver.leave(); await pass(5000); expect(h.asked).toBe(1);
    const t = screen("harry"); t.type("Hello there. Hi\n\n"); await pass(3000); expect(h.asked).toBe(1); expect(t.saver.state.is).toBe("saved"); // an empty line at the end is nothing to save
  });
});

describe("words that never reached the hub", () => {
  const lost = async (then?: (h: ReturnType<typeof hub>["h"]) => void) => { const x = hub("First line.\n\nSecond line."), a = x.screen("harry"); x.h.down = true; a.type("First line, better.\n\nSecond line."); await pass(1500); await a.saver.leave(); x.h.down = false; vi.clearAllTimers(); then?.(x.h); const b = x.screen("harry", a.drawer); return { ...x, b, did: b.saver.open() }; };
  it("are put back and saved", async () => { const { h, b, did } = await lost(); expect(did).toBe("back"); expect(b.text).toBe("First line, better.\n\nSecond line."); await pass(100); expect(h.page!.body).toBe(b.text); expect(b.drawer.d).toBeNull(); });
  it("go in beside somebody else's change to another part", async () => { const { h, b, did } = await lost((h) => { h.page = { ...h.page!, rev: 2, body: "First line.\n\nSecond line, by Mikey." }; }); expect(did).toBe("back"); await pass(100); expect(h.page!.body).toBe("First line, better.\n\nSecond line, by Mikey."); expect(b.saver.state.is).toBe("saved"); });
  it("are held up next to somebody else's change to the same part", async () => { const { h, b, did } = await lost((h) => { h.page = { ...h.page!, rev: 2, body: "Quite another first line.\n\nSecond line." }; }); expect(did).toBe("clash"); expect(b.text).toContain("better"); await pass(60_000); expect(h.page!.rev).toBe(2); await b.saver.keepMine(); expect(h.page!.body).toContain("better"); expect(h.kept).toEqual(["Quite another first line.\n\nSecond line."]); });
  it("are put back without a question when only the first half arrived before the tab closed", async () => {
    const x = hub("One"), a = x.screen("harry"); x.h.slow = 3000; a.type("One two"); await pass(1100); a.type("One two three"); void a.saver.save({ closing: true }); vi.clearAllTimers(); x.h.slow = 0; x.h.page = { ...x.h.page!, rev: 2, body: "One two", changedBy: "harry" };
    const b = x.screen("harry", { d: { ...a.drawer.d! } }); expect(b.saver.open()).toBe("back"); expect(b.text).toBe("One two three"); await pass(100); expect(x.h.page!.body).toBe("One two three"); expect(b.drawer.d).toBeNull();
  });
  it("are forgotten when they did arrive after all", async () => { const { b, did } = await lost((h) => { h.page = { ...h.page!, rev: 3, body: "First line, better and longer.\n\nSecond line." }; }); expect(did).toBeNull(); expect(b.text).toContain("longer"); expect(b.drawer.d).toBeNull(); });
});

describe("a bad connection", () => {
  it("is not mistaken for another person when only the answer got lost", async () => {
    const { h, screen } = hub("One"), s = screen("harry"); h.deaf = true; s.type("One two"); await pass(1100); expect(h.page!.body).toBe("One two"); expect(s.saver.state.is).toBe("offline"); s.type("One two three"); h.deaf = false; await pass(8000);
    expect(h.page!.body).toBe("One two three"); expect(s.said).not.toContain("clash"); expect(s.saver.state.is).toBe("saved"); expect(s.drawer.d).toBeNull();
  });
  it("still takes back what was taken back", async () => { const { h, screen } = hub("One"), s = screen("harry"); h.deaf = true; s.type("One two"); await pass(1100); s.type("One"); h.deaf = false; await pass(8000); expect(h.page!.body).toBe("One"); expect(s.saver.state.is).toBe("saved"); });
  it("goes on where you were when you leave a page and come back", async () => {
    const x = hub("One. Two."), a = x.screen("harry"); x.h.down = true; a.type("One. Two. Three."); await pass(1500); void a.saver.leave(); await pass(3000);
    const b = x.screen("harry", a.drawer); expect(b.saver.open(a.saver.hand())).toBe("back"); expect(b.text).toBe("One. Two. Three."); await pass(1500); b.type("One. Three. Four."); await pass(1500); x.h.down = false; b.saver.online(); await pass(100_000);
    expect(x.h.page!.body).toBe("One. Three. Four."); expect(b.said).not.toContain("clash"); expect(b.saver.state.is).toBe("saved"); expect(b.drawer.d).toBeNull();
  });
  it("saves once when you come back while the last save is still on its way", async () => {
    const x = hub("One"), a = x.screen("harry"); x.h.slow = 800; a.type("One two"); void a.saver.leave(); const b = x.screen("harry", a.drawer); b.saver.open(a.saver.hand()); expect(b.text).toBe("One two"); await pass(5000); expect(x.h.page).toMatchObject({ rev: 2, body: "One two" }); expect(b.saver.state.is).toBe("saved"); b.type("One two three"); await pass(5000); expect(x.h.page).toMatchObject({ rev: 3, body: "One two three" }); expect(b.said).not.toContain("clash");
  });
  it("has nothing to hand on when everything is saved", async () => { const { screen } = hub("One"), a = screen("harry"); a.type("Two"); await pass(1500); await a.saver.leave(); expect(a.saver.hand()).toBeNull(); });
});

describe("two people at once", () => {
  it("shows the other's change at once when you have typed nothing", async () => { const { h, screen } = hub("One"), a = screen("harry"), b = screen("mikey"); b.type("One by Mikey"); await pass(1100); a.saver.arrived({ ...h.page! }); expect(a.text).toBe("One by Mikey"); expect(a.saver.state.is).toBe("saved"); expect(h.asked).toBe(1); });
  it("puts both changes in when they are in different paragraphs", async () => {
    const { h, screen } = hub("A one.\n\nB two.\n\nC three."), a = screen("harry"), b = screen("mikey"); a.type("A one.\n\nB two.\n\nC three, Harry."); b.type("A one, Mikey.\n\nB two.\n\nC three."); await pass(3000); a.saver.arrived({ ...h.page! }); b.saver.arrived({ ...h.page! }); await pass(3000); const want = "A one, Mikey.\n\nB two.\n\nC three, Harry.";
    expect(h.page!.body).toBe(want); a.saver.arrived({ ...h.page! }); b.saver.arrived({ ...h.page! }); expect(a.text).toBe(want); expect(b.text).toBe(want); expect([a.saver.state.is, b.saver.state.is]).toEqual(["saved", "saved"]);
  });
  it("asks when it is the same paragraph, and saves nothing until somebody has chosen", async () => {
    const { h, screen } = hub("One"), a = screen("harry"), b = screen("mikey"); b.type("One by Mikey"); await pass(1100); a.type("One by Harry"); await pass(1500);
    expect(a.saver.state).toMatchObject({ is: "clash", theirs: { body: "One by Mikey", changedBy: "mikey" } }); a.type("One by Harry, more"); await pass(20_000); expect(h.page!.body).toBe("One by Mikey"); expect(a.drawer.d!.body).toBe("One by Harry, more");
    await a.saver.keepMine(); expect(h.page!.body).toBe("One by Harry, more"); expect(h.kept).toEqual(["One by Mikey"]); expect(a.saver.state.is).toBe("saved"); expect(a.drawer.d).toBeNull();
  });
  it("keeps yours in the history when you take theirs", async () => { const { h, screen } = hub("One"), a = screen("harry"), b = screen("mikey"); b.type("One by Mikey"); await pass(1100); a.type("One by Harry"); await pass(1500); await a.saver.useTheirs(); expect(a.text).toBe("One by Mikey"); expect(h.page!.body).toBe("One by Mikey"); expect(h.kept).toEqual(["One by Mikey", "One by Harry"]); expect(a.saver.state.is).toBe("saved"); });
  it("keeps asking when the line drops just as you take theirs", async () => {
    const { h, screen } = hub("One"), a = screen("harry"), b = screen("mikey"); b.type("One by Mikey"); await pass(1100); a.type("One by Harry"); await pass(1500); h.down = true; expect(await a.saver.useTheirs()).toBe(false); expect(a.saver.state).toMatchObject({ is: "clash", theirs: { body: "One by Mikey" } });
    h.down = false; a.saver.online(); await pass(60_000); expect(h.page!.body).toBe("One by Mikey"); expect(a.text).toBe("One by Harry"); expect(await a.saver.useTheirs()).toBe(true); expect(a.text).toBe("One by Mikey"); expect(h.page!.body).toBe("One by Mikey"); expect(h.kept).toContain("One by Harry");
  });
  it("gives the newest text when you take theirs, also when they went on meanwhile", async () => { const { h, screen } = hub("One"), a = screen("harry"), b = screen("mikey"); b.type("One by Mikey"); await pass(1100); a.type("One by Harry"); await pass(1500); b.type("One by Mikey, more"); await pass(1500); await a.saver.useTheirs(); expect(a.text).toBe("One by Mikey, more"); expect(h.page!.body).toBe("One by Mikey, more"); expect(h.kept).toContain("One by Harry"); });
  it("asks again next time when nobody has chosen, whatever was typed since", async () => {
    const x = hub("One"), a = x.screen("harry"), b = x.screen("mikey"); x.h.down = true; a.type("One by Harry"); await pass(1500); void a.saver.save({ closing: true }); a.saver.hand(); x.h.down = false; b.type("One by Mikey"); await pass(1500);
    for (let i = 0; i < 3; i++) { const c = x.screen("harry", a.drawer); expect(c.saver.open()).toBe("clash"); c.type(`${c.text}!`); await pass(2000); void c.saver.save({ closing: true }); c.saver.hand(); } expect(x.h.page!.body).toBe("One by Mikey"); expect(a.drawer.d).toMatchObject({ rev: 1, base: "One", body: "One by Harry!!!" });
  });
  it("does not mistake its own save for somebody else's", async () => { const { h, screen } = hub("One"), a = screen("harry"); h.slow = 500; a.type("Two"); await pass(1200); a.saver.arrived({ ...h.page!, rev: 2, body: "Two" }); await pass(2000); expect(a.saver.state.is).toBe("saved"); expect(h.asked).toBe(1); expect(a.said).toEqual(["typing", "saving", "saved"]); });
});

describe("a bad day", () => {
  it("loses no word: two people, a line that comes and goes, lost answers, closed tabs, pages left and opened again", async () => {
    for (let seed = 1; seed <= Number(process.env.DAYS ?? 150); seed++) {
      let n = seed * 7919; const roll = (k: number) => { n = (Math.imul(n, 1103515245) + 12345) & 0x7fffffff; return (n >>> 8) % k; }, x = hub("Alpha.\n\nBeta.\n\nGamma.\n\nDelta."), { h } = x, log: string[] = [], typed: string[] = [], set = new Set<string>(), words = (t: string): string[] => t.match(/w\d+/g) ?? [];
      const seats = ["harry", "mikey"].map((who) => ({ who, drawer: { d: null as Draft | null }, s: null as unknown as ReturnType<typeof x.screen> })), sit = (p: (typeof seats)[number], from?: Draft | null) => { p.s = x.screen(p.who, p.drawer); p.s.saver.open(from); }; seats.forEach((p) => sit(p));
      const choose = async (p: (typeof seats)[number], mine: boolean) => { const st = p.s.saver.state; if (st.is !== "clash") return; const a = p.s.text, b = st.theirs.body, [gone, stays] = mine ? [b, a] : [a, b]; for (const w of words(gone)) if (!words(stays).includes(w)) set.add(w); void (mine ? p.s.saver.keepMine() : p.s.saver.useTheirs()); await pass(9000); };
      for (let i = 0; i < 40; i++) {
        const p = seats[roll(2)]!, what = roll(12); log.push(`${p.who} ${what}`);
        if (what < 5) { const l = p.s.text.split("\n\n"), k = roll(l.length), w = `w${typed.length}`; typed.push(w); l[k] += ` ${w}`; p.s.type(l.join("\n\n")); }
        else if (what === 5) h.down = !h.down; else if (what === 6) h.deaf = !h.deaf; else if (what === 7) h.slow = [0, 300, 2500][roll(3)]!;
        else if (what === 8) { if (!h.down) p.s.saver.arrived({ ...h.page! }); }
        else if (what === 9) { void p.s.saver.leave(); await pass(roll(3) * 700); sit(p, p.s.saver.hand()); }
        else if (what === 10) { void p.s.saver.save({ closing: true }); p.s.saver.hand(); await pass(roll(2) * 3000); sit(p); }
        else await choose(p, !!roll(2));
        await pass([50, 400, 1200, 4000][roll(4)]!);
      }
      h.down = h.deaf = false; h.slow = 0; for (let k = 0; k < 8; k++) for (const p of seats) { p.s.saver.online(); await pass(3000); p.s.saver.arrived({ ...h.page! }); await choose(p, true); await pass(3000); }
      const lost = typed.filter((w) => !words(h.page!.body).includes(w) && !(set.has(w) && h.kept.some((t) => words(t).includes(w)))), now = seats.map((p) => p.s.saver.state.is), same = seats.every((p) => p.s.text === h.page!.body);
      if (lost.length || now.some((s) => s !== "saved") || !same) expect({ seed, lost, now, same, body: h.page!.body, log: log.join(", ") }).toBe("whole"); vi.clearAllTimers();
    }
  });
});

describe("joining two people's changes", () => {
  it("knows which paragraphs each of them changed", () => {
    const o = "# Hook\n\nOne.\n\nTwo.\n\n- a\n- b\n\nEnd.";
    expect(mergeText(o, o.replace("One.", "One!"), o.replace("Two.", "Two?"))).toBe(o.replace("One.", "One!").replace("Two.", "Two?")); expect(mergeText(o, o.replace("One.", "One!"), o.replace("One.", "Uno."))).toBeNull(); expect(mergeText(o, o.replace("One.", "One!"), o.replace("One.", "One!") + "\n\nPS.")).toBe(o.replace("One.", "One!") + "\n\nPS.");
    expect(mergeText(o, `${o}\n\nMine.`, `Theirs.\n\n${o}`)).toBe(`Theirs.\n\n${o}\n\nMine.`); expect(mergeText(o, o.replace("Two.\n\n", ""), o.replace("End.", "The end."))).toBe(o.replace("Two.\n\n", "").replace("End.", "The end.")); expect(mergeText(o, `${o}\n\nMine.`, `${o}\n\nTheirs.`)).toBeNull();
  });
  it("never loses a change, whatever the page", () => {
    for (let i = 1; i <= 400; i++) {
      const o = write(dice(i).doc()), c = read(o).content!; if (c.length < 3) continue; const put = (at: number, text: string) => write({ type: "doc", content: c.map((b, k) => (k === at ? { type: "paragraph", content: [{ type: "text", text }] } : b)) }), got = mergeText(o, put(0, "Harry was here"), put(c.length - 1, "Mikey was here"));
      if (!got?.includes("Harry was here") || !got.includes("Mikey was here")) expect({ i, o, got }).toBe("both"); expect(read(got!).content!.length).toBe(c.length);
    }
  });
});
