/**
 * Three platform files that keep the rules for platform files, on a platform that is also the judge.
 * `boxes` works like Instagram and Facebook: something private is made, and publishing the same one twice still gives one post.
 * `timers` works like YouTube: a private upload that can be changed, and that the platform makes public by itself at a time.
 * `keys` works like the posting service: one request makes it public, and the same key never makes a second post.
 */
import type * as T from "../../shared/types";
import type { Engine } from "../../worker/engine/engine";
import { Lost, type Adapter, type Going, type Next, type Step } from "../../worker/engine/platform";
import { practice } from "../../worker/engine/platforms/practice";
import type { Answer, Ask, Thing } from "./judge";

const MIN = 60_000;
/** After this long a request that got no answer is surely not still on its way. */
const LANDED = 15 * MIN;
async function ask(e: Engine, a: Ask): Promise<Answer> {
  const r = await e.fetch(`https://pretend.test/${e.space.id}`, { method: "POST", body: JSON.stringify(a) });
  if (r.status === 401) throw new Lost("Pretend signed the hub out. Connect it again."); if (r.status >= 500) throw new Error(`pretend said ${r.status}`); return (await r.json()) as Answer;
}
const thing = (g: Going): Thing => ({ token: String(g.login.token), account: g.account.id, target: g.target.id, post: g.post.id, video: g.video.id, files: g.files.map((f) => f.key), cover: g.video.coverId ? g.e.t.files.get(g.video.coverId)!.key : null, title: g.text.title, text: g.text.text, options: JSON.stringify(g.options) });
/** What it was made of, to see later whether that is still what is wanted. The post counts too: a second go is a post of its own. */
const madeOf = (t: Thing) => JSON.stringify([t.post, t.files, t.cover, t.title, t.text, t.options]);
const out = (box: string, x: Answer): Next => ({ done: { externalId: box, link: x.link!, at: x.at } });
/** Reading numbers costs calls too, and can be just as slow or stuck as posting. Not every hour, or a test does little else. */
const reads: Pick<Adapter, "numbers" | "every"> = { numbers: async ({ e }) => { for (let i = 0; i < 6; i++) await ask(e, { do: "read" }); }, every: 5 * 60 * MIN };

interface Made { box?: string; of?: string; made?: number; asked?: number; goes?: number }
const as = (g: Going) => g.step as Made & { [k: string]: unknown };
/** "Not found" is no proof: a platform may not know yet what it was given a moment ago. */
const sure = (s: Made, now: number) => now >= Math.max(s.made ?? 0, s.asked ?? 0, s.goes ?? 0) + LANDED;
function gone(g: Going, s: Made): Next {
  const now = g.e.now; if (!sure(s, now)) return { wait: now + MIN };
  // It may have been public, and somebody took it down. Never a second one by itself: what was written down stays, so people are told to look.
  if (s.asked || s.goes) return { fail: "Pretend doesn't know this video any more." }; g.save({}, "preparing"); return { wait: now };
}
async function clear(e: Engine, step: Step, keepLive: boolean | undefined) {
  const s = step as Made, box = s.box; if (!box) return; const r = await ask(e, { do: "look", box }); if (r.state === "none") { if (!sure({ ...s, goes: undefined }, e.now)) throw new Error("not found, but it was made a moment ago"); return; }
  if (r.state === "live") { if (keepLive) return { live: { externalId: box, link: r.link!, at: r.at } }; await ask(e, { do: "hide", box }); return { hidden: true }; } await ask(e, { do: "drop", box }); return;
}

export const boxes: Adapter = {
  maybeLive: (s) => !!s.asked, tidy: (e, _a, _l, step, keepLive) => clear(e, step, keepLive), ...reads,
  async advance(g) {
    const s = as(g), t = thing(g), of = madeOf(t);
    if (!s.box) { if (g.late) return { fail: "It was too late, so it was not sent. Pick a new time." }; g.save({}, "preparing"); const r = await ask(g.e, { do: "make", key: t.target, thing: t }); if (r.no) return { fail: r.no }; g.save({ box: r.box!, of, made: g.e.now }, "preparing"); return { wait: g.e.now + 10_000 }; }
    const r = await ask(g.e, { do: "look", box: s.box }), idle = { box: s.box, of, made: s.made! }; if (r.state === "live") return out(s.box, r); if (r.state === "working") return { wait: g.e.now + 20_000 }; if (r.state === "none") return gone(g, s);
    // Asked for, and still not public: maybe the request is only slow. After a while it is certain that it never came in.
    if (s.asked && g.e.now < s.asked + LANDED && (s.of !== of || g.late)) return { wait: s.asked + LANDED };
    if (s.of !== of) { g.leave({ box: s.box, made: s.made }); g.save({}, "preparing"); return { wait: g.e.now }; }
    if (g.late) { g.save(idle, "ready"); return { fail: "It was too late, so it was not sent. Pick a new time." }; }
    if (s.asked) g.save(idle, "ready"); if (g.e.now < g.at) { g.save(idle, "ready"); return { wait: g.at }; }
    g.save({ ...idle, asked: g.e.now }, "sending"); const p = await ask(g.e, { do: "publish", box: s.box }); if (!p.no) return out(s.box, p);
    // A no can also mean "you asked before, and it is out". So it looks once more before it gives up.
    const q = await ask(g.e, { do: "look", box: s.box }); if (q.state === "live") return out(s.box, q);
    // And a no to a second go says nothing about the first one, that may still be on its way. Then "asked" stays, and people are told to look.
    if (!s.asked) g.save(idle, "ready"); return { fail: p.no };
  },
};
export const timers: Adapter = {
  maybeLive: (s) => !!s.asked, goesAt: (s) => (s.goes as number | undefined) ?? null, tidy: (e, _a, _l, step, keepLive) => clear(e, step, keepLive), ...reads,
  async hold(e, _a, _l, step, since) {
    const { goes: _, ...rest } = step as Made, box = rest.box!, r = await ask(e, { do: "look", box }); if (r.state === "none") { if (!sure(rest, e.now)) throw new Error("not found, but it was made a moment ago"); return { step: {} }; }
    if (r.state === "live") { if (r.at! < since) return { step: { ...rest }, live: { externalId: box, link: r.link!, at: r.at } }; await ask(e, { do: "hide", box }); return { step: { ...rest }, hidden: true }; }
    // It went public between the look and this. Then the next try sees that, and says so.
    const no = await ask(e, { do: "time", box, at: null }); if (no.no) throw new Error(no.no); return { step: { ...rest } };
  },
  async advance(g) {
    const s = as(g), t = thing(g), of = madeOf(t), late: Next = { fail: "It was too late, so it was not sent. Pick a new time." };
    // There is a time on it that nobody's yes covers any more. Whether it went out before that or after is for the job that takes the time off to say.
    if (s.goes && !s.asked && !g.yes) return { wait: g.e.now + 20_000, hold: true };
    if (!s.box) { if (g.late) return late; g.save({}, "preparing"); const r = await ask(g.e, { do: "make", key: t.target, thing: t }); if (r.no) return { fail: r.no }; g.save({ box: r.box!, of, made: g.e.now }, "preparing"); return { wait: g.e.now + 10_000 }; }
    const r = await ask(g.e, { do: "look", box: s.box }), now = g.e.now, idle = { box: s.box, of, made: s.made! }, old = { ...idle, of: s.of! }; if (r.state === "live") return out(s.box, r); if (r.state === "working") return { wait: now + 20_000 };
    if (r.state === "none") return gone(g, s); if (s.asked && now < s.asked + LANDED && (s.of !== of || g.late)) return { wait: s.asked + LANDED };
    const files = (x: string | undefined) => JSON.stringify((JSON.parse(x ?? "[]") as unknown[]).slice(0, 2));
    if (files(s.of) !== files(of)) { g.leave({ box: s.box, made: s.made, ...(s.goes ? { goes: s.goes } : {}) }); g.save({}, "preparing"); return { wait: now }; }
    // The old time comes off before anything else is changed, so the old words can't slip out meanwhile.
    if (s.goes && (s.goes !== g.at || s.of !== of)) { await ask(g.e, { do: "time", box: s.box, at: null }); g.save(old, "preparing"); return { wait: now }; }
    if (s.of !== of) { if (g.late) return late; g.save(old, "preparing"); await ask(g.e, { do: "edit", box: s.box, thing: t }); g.save(idle, "ready"); return { wait: g.e.now }; }
    if (s.goes && now < s.goes + 30_000) { if (now < s.goes) return { wait: s.goes + 5000, state: "ready" }; return { wait: now + 10_000 }; }
    if (g.late) { g.save(idle, "ready"); return late; }
    if (now < g.at - MIN) { g.save({ ...idle, goes: g.at }, "ready"); await ask(g.e, { do: "time", box: s.box, at: g.at }); return { wait: g.at + 5000 }; }
    if (now < g.at) { g.save(idle, "ready"); return { wait: g.at }; }
    if (s.asked) g.save(idle, "ready"); g.save({ ...idle, asked: now }, "sending"); const p = await ask(g.e, { do: "publish", box: s.box }); if (!p.no) return out(s.box, p);
    const q = await ask(g.e, { do: "look", box: s.box }); if (q.state === "live") return out(s.box, q); if (!s.asked) g.save(idle, "ready"); return { fail: p.no };
  },
};
export const keys: Adapter = {
  maybeLive: (s) => !!s.asked, ...reads,
  async advance(g) {
    const s = as(g) as { key?: string; of?: string; asked?: number }, t = thing(g), of = madeOf(t), now = g.e.now;
    if (s.asked) {
      const r = await ask(g.e, { do: "find", key: s.key! }); if (r.state === "live") return out(r.box!, r); if (r.state === "working") return { wait: g.e.now + 15_000, state: "checking" };
      // Nobody has heard of it. With the same key it is safe to say it again. With other words it needs a new key, and then the first one must surely be lost.
      if ((s.of !== of || g.late) && now < s.asked + LANDED) return { wait: s.asked + LANDED };
    }
    if (g.late) { g.save({}, "ready"); return { fail: "It was too late, so it was not sent. Pick a new time." }; } if (now < g.at) { g.save({}, "ready"); return { wait: g.at }; }
    const key = s.of === of && s.key ? s.key : `${t.target}-${now}`; if (s.asked) g.save({ key, of }, "ready"); g.save({ key, of, asked: now }, "sending");
    const r = await ask(g.e, { do: "send", key, thing: t }); if (r.no) { if (!s.asked) g.save({}, "ready"); return { fail: r.no }; } return { wait: g.e.now + 5000, state: "checking" };
  },
};
export function pretendFor(a: Pick<T.Account, "platform" | "how">): Adapter | null { return a.how === "practice" ? practice : a.how === "hand" ? null : a.how === "service" ? keys : a.platform === "youtube" ? timers : boxes; }
