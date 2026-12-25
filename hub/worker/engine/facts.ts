/** A file that came in without its length and size, sent with curl for example. The hub reads them from the file itself, a few small pieces of it. */
import { readFilm } from "../../shared/film";
import { pictureSize } from "../../shared/picture";
import type { Handler } from "./engine";

/** A profile has 128 MB for everything, and five jobs run at once. The head of a two-hour film is about 5 MB. */
const HEAD = 8 * 1024 ** 2;
export const fileFacts: Handler = async (e, j) => {
  const f = e.t.files.get(j.key); if (!f || f.state !== "ready") return; const size = f.bytes ?? 0; let got: { seconds?: number; width?: number; height?: number } = {};
  const read = async (from: number, to: number) => { const o = await e.bucket.get(f.key, { range: { offset: from, length: to - from } }); if (!o) throw new Error("the file did not answer"); return new Uint8Array(await o.arrayBuffer()); };
  try { if (f.kind === "video") { const m = await readFilm(read, size, HEAD); if (m) got = { ...(m.seconds > 0 ? { seconds: m.seconds } : {}), ...(m.width && m.height ? { width: m.width, height: m.height } : {}) }; } else if (f.kind === "image" && size) got = pictureSize(await read(0, Math.min(size, 512 * 1024))) ?? {}; } catch (x) { if (!(x instanceof RangeError)) throw x; /* a damaged file says nothing: that is no reason to try again */ }
  e.do("file.facts", { id: f.id, ...got });
};
