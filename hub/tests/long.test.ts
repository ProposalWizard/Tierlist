/** Long and awkward text in every text field of every tool. A pattern that is slow on such a text would hold up a whole profile, for everybody, as often as somebody repeats it. */
import { beforeAll, describe, expect, it } from "vitest";
import * as look from "../worker/connector/tools/look";
import * as make from "../worker/connector/tools/make";
import * as post from "../worker/connector/tools/post";
import { TOOL_NAMES } from "../worker/connector/tools/index";
import { z } from "../worker/core/kit";
import { door, fill, type Door } from "./door";

interface Shape { type?: string; enum?: unknown[]; const?: unknown; properties?: Record<string, Shape>; items?: Shape; anyOf?: Shape[] }
type Args = Record<string, unknown>;
/** Every place in a tool's input that takes free text: a function that puts a text there, with whatever has to be around it. */
function places(s: Shape, at: string): { at: string; put: (was: unknown, text: string) => unknown }[] {
  if (s.anyOf) return s.anyOf.flatMap((x) => places(x, at)); if (s.type === "string") return s.enum || s.const !== undefined ? [] : [{ at, put: (_, t) => t }];
  if (s.type === "array" && s.items) return places(s.items, `${at}[]`).map((p) => ({ at: p.at, put: (was, t) => [p.put(Array.isArray(was) ? was[0] : undefined, t)] }));
  return Object.entries(s.properties ?? {}).flatMap(([k, x]) => places(x, at ? `${at}.${k}` : k).map((p) => ({ at: p.at, put: (was: unknown, t: string) => ({ ...(was as Args | undefined), [k]: p.put((was as Args | undefined)?.[k], t) }) })));
}
const N = 60_000, TEXTS: [string, string][] = [["spaces", `a${" ".repeat(N)}b`], ["line breaks", `1${"\n".repeat(N)}pm`], ["commas", "tiktok, ".repeat(N / 8)], ["ands", "x and ".repeat(N / 6)], ["dashes", `0${"-".repeat(N)}5`], ["digits", "1".repeat(N)], ["brackets", "[".repeat(N)], ["links", "http://".repeat(N / 7)], ["signs", "\u202e#".repeat(N / 2)]];
/** What a call needs besides the text, so that the text is really read. */
const WITH: Record<string, Args[]> = {
  save_video: [{ title: "Long", video: "short 9" }], write: [{ to: "script", video: "short 9" }, { to: "page", title: "Long" }, { to: "whiteboard", video: "short 9" }, { to: "results", title: "Long" }], upload: [{ to: "short 9", files: ["a.mp4"] }], notes: [{ video: "short 1", add: [{ text: "Long" }] }],
  prepare_post: [{ video: "short 1", accounts: ["tiktok"], day: "tomorrow", time: "18:00" }], find: [{ what: "videos" }, { what: "examples" }, { what: "pages" }], save_example: [{ link: "https://www.tiktok.com/@x/video/7400000000000000001" }], save_partner: [{ name: "Long" }],
};
const TOOLS = [look, make, post].flatMap((m) => Object.values(m) as unknown[]).filter((x): x is { name: string; args: z.ZodType } => typeof x === "object" && x !== null && "args" in x && "run" in x);

let d: Door, me: string; beforeAll(() => { d = door(); fill(d, 14); me = d.key({ mayApprove: true }); });
describe("long and awkward text", () => {
  it("covers every tool", () => { expect(TOOLS.map((t) => t.name).sort()).toEqual([...TOOL_NAMES].sort()); });
  for (const t of TOOLS) it(`is no trouble for ${t.name}`, async () => {
    const all = places(z.toJSONSchema(t.args, { io: "input", unrepresentable: "any" }) as Shape, ""), slow: string[] = []; if (t.name !== "today") expect(all.length).toBeGreaterThan(0);
    for (const p of all) for (const w of WITH[t.name] ?? [{}]) for (const [name, text] of TEXTS) {
      const once = async () => { d.clock.now += 1000; const at = performance.now(), r = await d.use(me, t.name, p.put(w, text) as Args); expect(r.text.length, `${t.name} ${p.at} ${name}`).toBeLessThan(20_500); return performance.now() - at; };
      // A busy computer is slow now and then; a bad pattern is slow every time.
      let ms = await once(); for (let i = 0; i < 2 && ms > 700; i++) ms = Math.min(ms, await once()); if (ms > 700) slow.push(`${p.at}, ${name}: ${Math.round(ms)} ms`);
    }
    expect(slow).toEqual([]);
  }, 120_000);
  it("is refused when it is a list of far too many accounts", async () => { const r = await d.use(me, "save_video", { video: "short 9", accounts: Array.from({ length: 61 }, (_, i) => `tiktok ${i}`) }); expect(r.error).toBe(true); expect(r.text).toMatch(/lot of accounts/); });
  it("changes nothing in what is understood", async () => {
    const r = await d.use(me, "save_video", { video: "short 9", accounts: ["  TikTok ,\n youtube   and  Instagram ", "tiktok"], day: "\t tomorrow \n", time: "at   9 pm   UK  time" }); expect(r.error, r.text).toBe(false); expect(r.text).toMatch(/For: Knowitball \(TikTok\), Knowitball \(YouTube\) and Knowitball \(Instagram\)|For: .*TikTok.*YouTube.*Instagram/); expect(r.text).toContain("21:00");
    const n = await d.use(me, "notes", { video: "short 1", add: [{ text: "Here", at: " 0:03   to  0:05 " }] }); expect(n.error, n.text).toBe(false); expect((await d.use(me, "notes", { video: "short 1", add: [{ text: "Here", at: "0:03-0:05-0:07" }] })).text).toMatch(/not a moment/);
  });
});
