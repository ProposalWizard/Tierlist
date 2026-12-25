/** Every file of the server can be the first one loaded. Two files that need each other while they load work in one order and break in another. */
import { describe, expect, it, vi } from "vitest";
const files = { ...import.meta.glob("../worker/core/*.ts"), ...import.meta.glob("../worker/engine/*.ts"), ...import.meta.glob("../worker/engine/platforms/*.ts") };
describe("loading", () => {
  it.each(Object.keys(files).filter((f) => !f.includes(".test.")))("%s loads first without trouble", async (f) => { vi.resetModules(); expect(await files[f]!()).toBeTruthy(); });
});
