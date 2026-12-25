/** A pretend account. It behaves like a real one, so the whole path can be tried without posting anything. */
import type { Adapter } from "../platform";
export const practice: Adapter = {
  maybeLive: (s) => !!s.sent,
  async advance(g) {
    const s = g.step as { uploaded?: boolean; sent?: number };
    if (/fail please/i.test(g.text.text + g.text.title)) return { fail: "The practice account was asked to fail, so it did." };
    if (!s.uploaded) { g.save({ uploaded: true }, "ready"); return { wait: g.at }; }
    if (g.now < g.at) return { wait: g.at };
    if (!s.sent) { g.save({ ...s, sent: g.now }, "sending"); return { wait: g.now + 1500, state: "checking" }; }
    return { done: { externalId: `practice-${g.target.id}`, link: `https://example.com/practice/${g.target.id}`, at: s.sent } };
  },
  async numbers({ e, account, posts }) {
    const posts2 = posts.filter((p) => p.externalId).map((p) => { let h = 7; for (const ch of p.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0; const top = 400 + (h % 9000), age = Math.max(0, e.now - p.at) / 86_400_000, views = Math.round(top * (1 - Math.exp(-age / 2))); return { externalId: p.externalId!, numbers: { views, likes: Math.round(views * 0.05), comments: Math.round(views * 0.004), shares: Math.round(views * 0.006) } }; });
    e.do("sync.save", { accountId: account.id, posts: posts2 });
  },
};
