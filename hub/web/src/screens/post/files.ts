/** Getting a finished file onto the device in somebody's hand: the phone's own share sheet where it takes files, else a download. */
interface F { name: string; type: string; url: string }
/** More than this is too much for a phone to hold in one go. */
const MOST = 400e6;

/** True on a phone or tablet whose share sheet can take these files. */
export function canShare(files: readonly F[]): boolean { try { return files.length > 0 && matchMedia("(pointer: coarse)").matches && !!navigator.canShare?.({ files: files.map((f) => new File([""], f.name, { type: f.type })) }); } catch { return false; } }

/** Brings the files over whole, saying how far it is (0 to 1). Fails with the name "TooBig" when a phone can't hold them. */
export async function fetchFiles(files: readonly F[], far: (n: number) => void): Promise<File[]> {
  const out: File[] = []; far(0);
  for (const [i, f] of files.entries()) {
    const r = await fetch(f.url); if (!r.ok || !r.body) throw new Error("missing");
    const all = Number(r.headers.get("content-length")) || 0; if (all > MOST) { void r.body.cancel(); throw Object.assign(new Error("too big"), { name: "TooBig" }); }
    const bits: BlobPart[] = [], from = r.body.getReader(); let have = 0;
    for (;;) { const { done, value } = await from.read(); if (done) break; bits.push(value); have += value.length; if (all) far((i + Math.min(1, have / all)) / files.length); }
    out.push(new File(bits, f.name, { type: f.type }));
  }
  return out;
}

export function saveFile(url: string, name: string) { const a = document.createElement("a"); a.href = url; a.download = name; a.style.display = "none"; document.body.append(a); a.click(); a.remove(); }
