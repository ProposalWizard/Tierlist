/** Reads the numbers. Often while a post is young, less often later. */
import type { Handler } from "./engine";
import { Lost, Plain } from "./platform";
import { adapterFor } from "./platforms";

const HOUR = 3_600_000, DAY = 24 * HOUR;
export const accountSync: Handler = async (e, j) => {
  const a = e.t.accounts.get(j.key); if (!a || a.archivedAt || a.how === "hand" || a.state === "off") return;
  const ad = adapterFor(a), login = a.how === "practice" ? {} : e.login(a), posts = e.t.published.where("accountId=? AND goneAt IS NULL ORDER BY at DESC LIMIT 500", a.id), young = posts.some((p) => e.now - p.at < 3 * DAY), next = { again: e.now + (young ? (ad?.every ?? HOUR) : 6 * HOUR), data: null };
  if (!ad?.numbers) return next; if (!login) { e.do("account.lost", { id: a.id, why: "The sign-in is missing. Connect it again." }); return; }
  try { await ad.numbers({ e, account: a, login, posts, asked: !!j.data?.asked }); }
  catch (x) {
    if (x instanceof Lost) { e.do("account.lost", { id: a.id, why: x.message }); return { again: e.now + DAY, data: null }; }
    e.do("sync.failed", { accountId: a.id, note: x instanceof Plain ? x.message : "The numbers could not be read. The hub will try again." }); if (!(x instanceof Plain)) console.warn("sync", a.platform, x instanceof Error ? `${x.name}: ${x.message}` : String(x)); return { again: e.now + 2 * HOUR, data: null };
  }
  return next;
};
