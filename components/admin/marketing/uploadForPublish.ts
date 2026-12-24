/**
 * Upload one video straight into a space's storage (Mikey's own bucket for football and content, the team's Cloudflare
 * bucket for kib): ask the site for a signed link, then send the file to it. Shared by Marketing → Publish, Library
 * and Post. Resolves to the key the posting queue uses for the video. A small cover picture (a still from the start
 * of the video) is saved beside it afterwards; if the browser cannot make one the upload still succeeds.
 */
import type { Space } from "@/lib/publish/types";

/** A still from the start of a video file, as a small JPEG about 360 px wide. null when the browser cannot read the file. */
export function makeCover(file: File): Promise<Blob | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file), v = document.createElement("video");
    let settled = false;
    const done = (b: Blob | null) => { if (settled) return; settled = true; clearTimeout(timer); URL.revokeObjectURL(url); resolve(b); };
    const timer = setTimeout(() => done(null), 10_000);
    v.muted = true; v.playsInline = true; v.preload = "metadata"; v.src = url;
    v.onerror = () => done(null);
    v.onloadedmetadata = () => { v.currentTime = Math.min(0.5, (v.duration || 1) / 2); };
    v.onseeked = () => {
      try {
        if (!v.videoWidth || !v.videoHeight) return done(null);
        const w = 360, h = Math.round((w * v.videoHeight) / v.videoWidth), c = document.createElement("canvas");
        c.width = w; c.height = h; c.getContext("2d")!.drawImage(v, 0, 0, w, h);
        c.toBlob((b) => done(b), "image/jpeg", 0.8);
      } catch { done(null); }
    };
  });
}

/** Save a cover picture beside a video already in storage. Resolves true when it went up. */
export async function uploadCover(videoKey: string, space: Space, blob: Blob): Promise<boolean> {
  const r = await fetch("/api/admin/publish/upload", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cover_for: videoKey, size: blob.size, space }) });
  const a = await r.json().catch(() => ({}));
  if (!r.ok || !a.url) return false;
  const put = await fetch(a.url, { method: "PUT", body: blob });
  return put.ok;
}

export function uploadForPublish(file: File, space: Space, onProgress: (share: number) => void): Promise<string> {
  return fetch("/api/admin/publish/upload", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: file.name, size: file.size, space }) })
    .then(async (r) => { const a = await r.json().catch(() => ({})); if (!r.ok) throw new Error(a.error || `The site said no (${r.status}).`); return a as { key: string; url: string }; })
    .then((a) => new Promise<string>((resolve, reject) => {
      const x = new XMLHttpRequest(); x.open("PUT", a.url);
      x.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(e.loaded / e.total); };
      x.onload = () => (x.status >= 200 && x.status < 300 ? resolve(a.key) : reject(new Error(`Storage refused the file (${x.status}). If this is your own bucket, check its CORS rule.`)));
      x.onerror = () => reject(new Error("The upload was blocked or dropped. If this is your own bucket, check its CORS rule (setup step), then try again."));
      x.send(file.slice(0, file.size, ""));
    }))
    .then(async (key) => { try { const b = await makeCover(file); if (b) await uploadCover(key, space, b); } catch { /* the cover is a nicety */ } return key; });
}
