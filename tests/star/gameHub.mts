/** Game hub: areas, the job list, and the connector's messages. No database, no network. */
import assert from "node:assert/strict";
import { parseScreen, roomOf, screenFile } from "../../lib/hub/screens";
import { areaOf } from "../../lib/hub/areas";
import { openJobs, questions, type Now, type TaskRow } from "../../lib/hub/jobs";
import { handle, TOOLS, type HubStore } from "../../lib/hub/mcp";

assert.equal(areaOf("lib/star/canvasEngine.ts"), "match");
assert.equal(areaOf("lib/star/garden3d/scene.ts"), "3d");
assert.equal(areaOf("lib/star/cups.ts"), "career");
assert.equal(areaOf("app/admin/team/page.tsx"), "admin");
assert.equal(areaOf("brain/x.md"), null);

const tasks: TaskRow[] = [];
let now: Now | null = null;
const store: HubStore = {
  me: "Harry",
  tasks: async () => [...tasks],
  pushed: async () => [{ id: "lag", owner: "all", title: "Lag test", prompt: "Run it", from: "Mikey", added: "2026-12-01T00:00:00Z" }],
  areas: async () => ({ areas: [], problem: null }),
  nows: async () => (now ? { Harry: now } : {}),
  setNow: async (n) => { now = n; },
  insert: async (r) => { tasks.push({ id: tasks.length + 1, done_at: null, created_at: "2026-12-30T00:00:00Z", ...r }); },
  newScreen: async (area, title, ext) => ({ uploadUrl: `https://x/${screenFile(area, title, ext, 1)}` }),
  setDone: async (id, at) => { tasks.find((t) => t.id === id)!.done_at = at; },
};
type Reply = { result: { isError?: boolean; content: { text: string }[]; tools: unknown[] } };
const rpc = async (method: string, params?: Record<string, unknown>) => (await handle(store, { id: 1, method, params })) as Reply;
const call = (name: string, args: Record<string, unknown> = {}) => rpc("tools/call", { name, arguments: args });

assert.equal(await handle(store, { method: "notifications/initialized" }), null);
assert.equal((await rpc("tools/list")).result.tools.length, TOOLS.length);
await call("add_job", { owner: "mikey", title: "Kits" });
assert.equal(tasks[0].owner, "Mikey");
assert.ok((await call("finish_job", { ref: "t1" })).result.isError, "not your job");
await call("start_job", { ref: "job:lag" });
assert.equal((now as Now | null)?.title, "Lag test");
await call("finish_job", { ref: "job:lag" });
assert.equal(now, null);
assert.deepEqual(openJobs(tasks, await store.pushed()).filter((j) => j.ref === "job:lag").map((j) => j.owner), ["Mikey", "Leo"]);
await call("ask_yes", { question: "Push it?" });
assert.deepEqual(questions(tasks).map((q) => [q.from, q.text, q.answer]), [["Harry", "Push it?", null]]);
assert.ok(!openJobs(tasks, []).some((j) => j.title.includes("Push it?")));
const f = screenFile("3d", "New garden!", "png", 1000);
assert.deepEqual([parseScreen("Leo", f, "u")?.title, parseScreen("Leo", f, "u")?.area, roomOf("3d"), roomOf("money")], ["New garden", "3d", "3d", "career"]);
assert.equal(parseScreen("Leo", "cover.png", "u"), null);
assert.ok((await call("show_screen", { title: "Keeper", area: "match", format: "png" })).result.content[0].text.includes("content-type: image/png"));
assert.ok((await call("show_screen", { title: "x", area: "nope", format: "png" })).result.isError);
console.log("gameHub: all checks passed");
