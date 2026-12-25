/** The website's own small facts, checked against the server's rules. */
import { describe, expect, it } from "vitest";
import { RULES } from "../worker/core/areas";
import { AREAS_OF } from "../web/src/lib/areas";
import { cutText } from "../web/src/lib/words";

describe("the website", () => {
  it("knows which areas every question depends on", () => {
    const real = Object.fromEntries(Object.entries(RULES).filter(([, r]) => r.type === "query").map(([k, r]) => [k, [...(r as { areas: readonly string[] }).areas].sort()]));
    expect(Object.fromEntries(Object.entries(AREAS_OF).map(([k, a]) => [k, [...a].sort()]))).toEqual(real);
  });
  it("cuts long words neatly", () => { expect(cutText("One two three four", 9)).toBe("One two…"); expect(cutText("Short", 20)).toBe("Short"); });
});
