/**
 * lib/mb/cloud.ts — the save on the account (Mikey, 28 Dec 2026: "it hasn't saved my progress … It would be a save on my
 * account"). The device's own copy is always written first and the game never waits for this. Both sides only ever put
 * two saves together (save.ts `merge`), so an old device cannot undo a new one. Without the table (mb_saves.sql), the
 * line or an account, everything carries on from the device.
 */
import { claim, merge, share, tidy, type Save } from "./save";
/** "account": it is there. "device": only here. "busy": on its way. */
export type Kept = "busy" | "account" | "device";
interface Answer { mode: "account" | "device"; by?: string; name?: string; save?: unknown }
export class Cloud {
  state: Kept = "busy"; onState: () => void = () => {}; private last = ""; private timer: ReturnType<typeof setTimeout> | undefined; private going = false; private off = false; private wait = 1500; private ok = false;
  /** `get` is the save as it is now, `put` takes one that has been added to. */
  constructor(private get: () => Save, private put: (s: Save) => void, private ask: typeof fetch = (u, o) => fetch(u, o)) {}
  private say(s: Kept) { if (this.state !== s) { this.state = s; this.onState(); } }
  private async call(o?: RequestInit): Promise<Answer> { const r = await this.ask("/api/mb/save", { cache: "no-store", ...o }); if (r.status === 401 || r.status === 404) return { mode: "device" }; if (!r.ok) throw new Error(String(r.status)); return (await r.json()) as Answer; }
  private take(a: Answer) { if (a.mode !== "account" || !a.by) { this.ok = false; this.say("device"); return false; } let s = claim(this.get(), a.by); if (a.save) s = merge(s, tidy(a.save)); if (a.name && !s.name) s = { ...s, name: a.name }; this.ok = true; this.last = a.save ? JSON.stringify(share(tidy(a.save))) : ""; this.put(s); return true; }
  /** At the start, and when the page is looked at again: fetch what other devices did. */
  async pull() { if (this.going || this.off) return; this.going = true; try { if (this.take(await this.call())) { this.wait = 1500; } } catch { this.say("device"); this.again(); } this.going = false; if (this.ok) this.push(); }
  private again() { clearTimeout(this.timer); this.wait = Math.min(60000, this.wait * 2); if (!this.off) this.timer = setTimeout(() => void (this.ok ? this.send() : this.pull()), this.wait); }
  /** Something changed: send it shortly. Many small changes go as one. */
  push(soon = 1500) { if (!this.ok || this.off) return; if (JSON.stringify(share(this.get())) === this.last) return this.say("account"); this.say("busy"); clearTimeout(this.timer); this.timer = setTimeout(() => void this.send(), soon); }
  private async send(leaving = false) {
    if ((this.going && !leaving) || this.off || !this.ok) return; const body = JSON.stringify(share(this.get())); if (body === this.last) return this.say("account"); this.going = true;
    try { const a = await this.call({ method: "PUT", headers: { "Content-Type": "application/json" }, body, keepalive: leaving && body.length < 60000 }); if (a.mode !== "account") { this.ok = false; this.say("device"); } else { this.last = body; this.wait = 1500; } } catch { this.say("device"); this.again(); this.going = false; return; }
    this.going = false; this.push();
  }
  /** The page is being put away: no time to wait. */
  leave() { if (this.ok) { clearTimeout(this.timer); void this.send(true); } }
  stop() { this.leave(); this.off = true; clearTimeout(this.timer); }
}
