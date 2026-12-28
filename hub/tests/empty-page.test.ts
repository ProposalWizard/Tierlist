/** An empty page mends itself: when the site's own first files don't come, it loads again three times at most, and then it says so. */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";
const root = join(import.meta.dirname, ".."), read = (f: string) => readFileSync(join(root, f), "utf8"), again = read("web/public/again.js");

/** One visit after the other in the same window. Each says whether the program came and whether every look came. */
function visits(o: { kept?: Record<string, string> | null } = {}) {
  const kept = o.kept === undefined ? {} : o.kept, no = () => { throw new Error("SecurityError"); };
  const sessionStorage = kept ? { getItem: (k: string) => kept[k] ?? null, setItem: (k: string, v: string) => { kept[k] = v; }, removeItem: (k: string) => { delete kept[k]; } } : { getItem: no, setItem: no, removeItem: no };
  return { kept, open(here: boolean, look = true) {
    const said = { again: [] as number[], loads: 0, words: "", press: () => {} }, box = { set innerHTML(x: string) { said.words = x; } }, button = { set onclick(f: () => void) { said.press = f; } }; let load = () => {};
    runInNewContext(again, { addEventListener: (what: string, f: () => void) => { if (what === "load") load = f; }, document: { documentElement: { dataset: here ? { hub: "" } : {} }, querySelectorAll: () => [{ sheet: {} }, { sheet: look ? {} : null }], getElementById: () => box, querySelector: () => button }, sessionStorage, location: { reload: () => { said.loads++; } }, setTimeout: (f: () => void, ms: number) => { said.again.push(ms); f(); } });
    load(); return said;
  } };
}
describe("when the site's files don't come", () => {
  it("leaves a page alone that has everything, and forgets what was before", () => { const v = visits({ kept: { "hub-again": "2" } }), s = v.open(true); expect(s).toMatchObject({ again: [], loads: 0, words: "" }); expect(v.kept).toEqual({}); });
  it("loads it again three times, a little later each time, and then says so with a button", () => {
    const v = visits(); expect([1, 2, 3].map(() => v.open(false)).map((s) => [s.again, s.loads, s.words])).toEqual([[[800], 1, ""], [[1600], 1, ""], [[2400], 1, ""]]);
    const s = v.open(false); expect(s.loads).toBe(0); expect(s.words).toContain("The hub didn't load."); s.press(); expect(s.loads).toBe(1); expect(v.kept).toEqual({}); expect(v.open(false).again).toEqual([800]);
  });
  it("stops as soon as it works", () => { const v = visits(); v.open(false); v.open(true); expect(v.kept).toEqual({}); expect(v.open(false).again).toEqual([800]); });
  it("does the same for a page without its looks, but never takes away a page that works", () => { const v = visits(); for (let i = 0; i < 3; i++) expect(v.open(true, false).loads).toBe(1); expect(v.open(true, false)).toMatchObject({ loads: 0, words: "" }); });
  it("doesn't go round and round where nothing can be remembered", () => { const v = visits({ kept: null }), s = v.open(false); expect(s.again).toEqual([]); expect(s.words).toContain("Load it again"); expect(v.open(true)).toMatchObject({ again: [], words: "" }); });
  it("is on the page, waits for nothing, and hears from the program that it is here", () => { expect(read("index.html")).toContain('<script async src="/again.js"></script>'); expect(read("web/src/main.tsx")).toContain("document.documentElement.dataset.hub ="); expect(again).not.toMatch(/=>|`|\blet\b|\bconst\b/); });
});
