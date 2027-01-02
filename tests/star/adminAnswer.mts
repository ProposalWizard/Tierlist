/** tests/star/adminAnswer.mts — a wrong "not an admin" must never stick. Fakes only. */
import { createAdminAnswer, KEEP_KEY, KEEP_MS, type Reply } from "@/lib/adminAnswer";
import { readRoleSure, type RoleClient } from "@/lib/roles";

let failed = 0;
const ok = (c: boolean, what: string) => { if (!c) { failed++; console.error(`  FAIL ${what}`); } else console.log(`  ✓ ${what}`); };
const YES: Reply = { isAdmin: true, isTester: true, sure: true };
const NO: Reply = { isAdmin: false, isTester: false, sure: true };
const UNSURE: Reply = { ...NO, sure: false };
const settle = () => new Promise(r => setTimeout(r, 0));

function rig(replies: (Reply | Error)[], id: string | null = "a", mem = new Map<string, string>()) {
  let calls = 0, clock = 1000;
  const waits: { fn: () => void; ms: number }[] = [];
  const box = createAdminAnswer({
    userId: async () => id,
    fetchReply: async () => { const r = replies[Math.min(calls++, replies.length - 1)]; if (r instanceof Error) throw r; return r; },
    store: () => ({ getItem: k => mem.get(k) ?? null, setItem: (k, v) => { mem.set(k, v); }, removeItem: k => { mem.delete(k); } }),
    now: () => clock,
    later: (fn, ms) => { waits.push({ fn, ms }); },
  });
  return { box, mem, waits, calls: () => calls, pass: (ms: number) => { clock += ms; } };
}

{ // the bug: stale login, then fine
  const r = rig([UNSURE, YES]); const seen: boolean[] = [];
  r.box.subscribe(a => seen.push(a.isAdmin));
  ok(!(await r.box.ask()).isAdmin && !r.mem.has(KEEP_KEY), "an unsure no is shown but not stored");
  r.waits.shift()!.fn(); await settle();
  ok(r.box.current()!.isAdmin && seen.join() === "false,true", "asked again: the page is told yes without a refresh");
}
{ const r = rig([UNSURE]); await r.box.ask();
  while (r.waits.length) { r.waits.shift()!.fn(); await settle(); }
  ok(r.calls() === 3, "an unsure no is asked again twice, then stops"); }
{ const r = rig([new Error("offline"), YES]); await r.box.ask(); r.waits.shift()!.fn(); await settle();
  ok(r.box.current()!.isAdmin, "a failed call is asked again"); }
{ const r = rig([NO, YES]); await r.box.ask();
  ok(!r.mem.has(KEEP_KEY) && r.waits.length === 0, "a sure no is not stored and not retried");
  r.box.onLogin("SIGNED_IN", "a"); await settle();
  ok(r.calls() === 1, "looking at the tab again costs no call");
  r.box.onLogin("TOKEN_REFRESHED", "a"); await settle();
  ok(r.box.current()!.isAdmin, "a login refresh asks a no again"); }
{ const r = rig([YES]); await r.box.ask(); r.box.onLogin("TOKEN_REFRESHED", "a"); await settle();
  ok(r.calls() === 1, "a yes is not asked again on a login refresh");
  const next = rig([NO], "a", r.mem); ok((await next.box.ask()).isAdmin && next.calls() === 0, "a yes is kept for the next page");
  const late = rig([NO], "a", r.mem); late.pass(KEEP_MS); ok(!(await late.box.ask()).isAdmin, "and only for 10 minutes");
  const other = rig([NO], "b", new Map(r.mem)); ok(!(await other.box.ask()).isAdmin, "a yes never carries to another account"); }
{ const mem = new Map([[KEEP_KEY, JSON.stringify({ id: "a", at: 1000, a: { isAdmin: false, isTester: false } })]]);
  ok((await rig([YES], "a", mem).box.ask()).isAdmin, "a no stored by the old version is ignored"); }
{ const r = rig([YES], null); await r.box.ask();
  ok(r.calls() === 0, "signed out makes no call");
  r.box.onLogin("SIGNED_IN", "a"); await settle(); ok(r.box.current()!.isAdmin, "signing in asks");
  r.box.onLogin("SIGNED_OUT", null); ok(!r.box.current()!.isAdmin, "signing out drops the yes at once"); }
{ const r = rig([YES]); await r.box.ask(); r.mem.clear();
  r.box.onLogin("SIGNED_IN", "b"); r.box.onLogin("SIGNED_OUT", null); await settle();
  ok(!r.box.current()!.isAdmin, "a late reply after signing out is dropped"); }
{ const client = (error: unknown, data: unknown) => ({ from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data, error }) }) }) }) }) as unknown as RoleClient;
  const bad = await readRoleSure(client("down", null), "a"), none = await readRoleSure(client(null, null), "a");
  ok(!bad.sure && none.sure && none.role === "player", "server: a failed read is unsure, no row is a sure no"); }

if (failed) { console.error(`\n${failed} failed`); process.exit(1); }
console.log("\nadminAnswer: all good");
