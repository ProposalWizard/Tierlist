/** The website's own small facts, checked against the server's rules. */
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { RULES } from "../worker/core/areas";
import { AREAS_OF } from "../web/src/lib/areas";
import { cutText } from "../web/src/lib/words";

describe("the website", () => {
  it("knows which areas every question depends on", () => {
    const real = Object.fromEntries(Object.entries(RULES).filter(([, r]) => r.type === "query").map(([k, r]) => [k, [...(r as { areas: readonly string[] }).areas].sort()]));
    expect(Object.fromEntries(Object.entries(AREAS_OF).map(([k, a]) => [k, [...a].sort()]))).toEqual(real);
  });
  it("makes a part of a page dark with data-dark only, because the built site ignores color-scheme on anything but the whole page", () => {
    const web = new URL("../web/src/", import.meta.url), css = readdirSync(web, { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".css") && f !== "kit/base.css"); expect(css.length).toBeGreaterThan(5);
    expect(css.filter((f) => /color-scheme\s*:/.test(readFileSync(new URL(f, web), "utf8")))).toEqual([]);
  });
  it("cuts long words neatly", () => { expect(cutText("One two three four", 9)).toBe("One two…"); expect(cutText("Short", 20)).toBe("Short"); });
});
