/** A link on a whiteboard gets its name, who made it and a picture, read in the same careful way as a saved example's. The rest of the whiteboard never waits for it. */
import { linkFound } from "../core/boards";
import { fileRules } from "../core/files";
import type { Handler } from "./engine";
import { alone, door, said } from "./look";
import { lookAtSome } from "./lookup";

export const boardLook: Handler = async (e, j) => {
  const t = e.t.boardItems.get(j.key), url = t?.data.url; if (!t || t.goneAt || typeof url !== "string" || t.data.found || alone(e)) return;
  const [got] = await lookAtSome([{ url, pictured: false, seconds: 1 }], door(e)); if (!got) return; if (!got.found) throw new Error(`a link did not answer: ${said(got.trouble)}`); // the clock tries again later
  const { title, author, url: full } = got.found, p = got.picture, name = `picture.${p?.ext}`; let picId: string | undefined;
  // Kept in the hub's own store: links to pictures elsewhere run out.
  if (p) try { const f = e.do("file.start", { name, type: p.type, bytes: p.bytes.length, what: { to: "board", boardId: t.boardId } }); await e.bucket.put(f.key, p.bytes, { httpMetadata: { contentType: p.type }, customMetadata: { name } }); picId = f.id; } catch (x) { console.warn("board picture", t.id, said(x)); }
  e.within((c) => {
    const kept = linkFound(c, t.id, url, { ...(title ? { title } : {}), ...(author ? { by: author } : {}), ...(full && full !== url ? { url: full } : {}), ...(picId ? { picId } : {}) }); if (!picId) return;
    if (kept) fileRules["file.ready"].run(c, { id: picId, bytes: p!.bytes.length }); else { c.t.files.patch(picId, { state: "gone" }); c.job("file.remove", picId); }
  });
};
