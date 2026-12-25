/** The website's own small facts, checked against the server's rules. */
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { RULES } from "../worker/core/areas";
import { AREAS_OF } from "../web/src/lib/areas";
import { cutText } from "../web/src/lib/words";

describe("the website", () => {
  it("knows which areas every question depends on", () => {
    const real = Object.fromEntries(Object.entries(RULES).filter(([, r]) => r.type === "query").map(([k, r]) => [k, [...(r as { areas: readonly string[] }).areas].sort()]));
    // "~" stands before what a page only shows in passing.
    expect(Object.fromEntries(Object.entries(AREAS_OF).map(([k, a]) => [k, a.map((x) => x.replace("~", "")).sort()]))).toEqual(real);
    // Every hour new numbers come in, for every account. A page that lists nothing but numbers of posts hears of new posts too.
    for (const [k, a] of Object.entries(AREAS_OF)) if (a.includes("numbers")) expect(a, k).toContain("results");
  });
  it("asks for what somebody types when the typing stops, not at every letter: a search reads every script, example and whiteboard there is", () => {
    const web = new URL("../web/src/", import.meta.url), found: string[] = [];
    for (const f of readdirSync(web, { recursive: true, encoding: "utf8" }).filter((x) => x.endsWith(".tsx"))) {
      const text = readFileSync(new URL(f, web), "utf8"); for (const line of text.split("\n").filter((l) => l.includes("useQ("))) for (const [, word = ""] of line.matchAll(/[{ ]q: (\w+)/g)) { found.push(f); expect(text, `${f}: ${word}`).toContain(`setTimeout(() => set${word[0]!.toUpperCase()}${word.slice(1)}(`); }
    }
    expect(found).toContain("shell/Find.tsx"); expect(found.length).toBeGreaterThan(3);
  });
  it("makes a part of a page dark with data-dark only, because the built site ignores color-scheme on anything but the whole page", () => {
    const web = new URL("../web/src/", import.meta.url), css = readdirSync(web, { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".css") && f !== "kit/base.css"); expect(css.length).toBeGreaterThan(5);
    expect(css.filter((f) => /color-scheme\s*:/.test(readFileSync(new URL(f, web), "utf8")))).toEqual([]);
  });
  it("cuts long words neatly", () => { expect(cutText("One two three four", 9)).toBe("One two…"); expect(cutText("Short", 20)).toBe("Short"); });
});
