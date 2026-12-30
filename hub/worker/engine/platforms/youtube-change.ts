/** Changes the title, description, tags or cover of a video that is already out. What was there is written down first, so it can go back. */
import type { Handler } from "../engine";
import { forLog, Plain } from "../platform";
import { API, Google, Trouble, UPLOAD, type Login } from "./google";

type Snippet = { title: string; description?: string; tags?: string[]; categoryId?: string; defaultLanguage?: string; defaultAudioLanguage?: string; thumbnails?: Record<string, { url?: string } | undefined> };

export const youtubeChange: Handler = async (e, j) => {
  const read = e.within((c) => { const p = c.t.published.get(j.key); if (!p) return null; const row = c.db.all<{ data: string }>("SELECT data FROM details WHERE publishedId=? AND kind='changes'", p.id)[0]; return { p, account: c.t.accounts.get(p.accountId)!, list: row ? JSON.parse(row.data) as import("../../core/results").Change[] : [] }; });
  const x = read?.list.find((i) => i.state === "waiting"); if (!read || !x) return;
  const { p, account } = read, say = (o: { before?: NonNullable<typeof x.before>; state?: "done" | "failed"; why?: string }) => e.do("published.changed", { id: p.id, n: x.n, ...o });
  try {
    const login = e.login<Login>(account); if (!login) throw new Plain("The sign-in is missing. Connect the channel again.");
    const yt = new Google(e, account, login), now = (await yt.call<{ items?: { snippet?: Snippet }[] }>("GET", `${API}/videos`, { q: { part: "snippet", id: p.externalId! } })).items?.[0]?.snippet;
    if (!now) throw new Plain("YouTube doesn't show this video any more.");
    if (!x.before) {
      let cover: string | null = null; const pic = now.thumbnails?.maxres?.url ?? now.thumbnails?.standard?.url ?? now.thumbnails?.high?.url;
      if ((x.want.coverId || x.want.oldCover) && pic) { const r = await e.fetch(pic); if (!r.ok) throw new Plain("The old cover could not be saved, so nothing was changed.", true); cover = `yt-old/${p.id}-${x.n}`; await e.bucket.put(cover, await r.arrayBuffer(), { httpMetadata: { contentType: r.headers.get("content-type") ?? "image/jpeg" } }); }
      say({ before: { title: now.title, description: now.description ?? "", tags: now.tags ?? [], cover } }); return { again: e.now + 1000 };
    }
    const w = x.want;
    if (w.title !== undefined || w.description !== undefined || w.tags !== undefined) await yt.call("PUT", `${API}/videos`, { q: { part: "snippet" }, json: { id: p.externalId, snippet: { title: w.title ?? now.title, description: w.description ?? now.description ?? "", tags: w.tags ?? now.tags ?? [], categoryId: now.categoryId, ...(now.defaultLanguage ? { defaultLanguage: now.defaultLanguage } : {}), ...(now.defaultAudioLanguage ? { defaultAudioLanguage: now.defaultAudioLanguage } : {}) } } });
    const key = w.oldCover ?? (w.coverId ? e.within((c) => c.t.files.get(w.coverId!)?.key ?? null) : null);
    if (w.coverId || w.oldCover) {
      const pic = key ? await e.bucket.get(key) : null; if (!pic) throw new Plain("The cover picture is missing.");
      const bytes = await pic.arrayBuffer(), type = pic.httpMetadata?.contentType ?? (w.coverId ? e.within((c) => c.t.files.get(w.coverId!)?.type) : null) ?? "image/jpeg";
      if (!/^image\/(jpeg|png)$/.test(type)) throw new Plain("YouTube only takes a JPG or PNG cover."); if (bytes.byteLength > 2 * 1024 * 1024) throw new Plain("YouTube only takes a cover up to 2 MB.");
      await yt.call("POST", `${UPLOAD}/thumbnails/set`, { q: { videoId: p.externalId! }, headers: { "content-type": type }, body: () => bytes });
    }
    say({ state: "done" });
  } catch (err) {
    if (err instanceof Plain && (err.retry || (err instanceof Trouble && err.retry)) && j.tries < 3) throw err;
    if (!(err instanceof Plain)) console.warn("change", forLog(err));
    say({ state: "failed", why: err instanceof Plain ? err.message.slice(0, 500) : "It didn't go through. Try again." });
  }
};
