#!/usr/bin/env node
// Puts the finished 3D short films (made on 25 December, kept in our R2 box) on their videos in the hub.
//   node scripts/deploy.mjs --shorts3d            adds every film a video doesn't have yet. Run it again any time.
// Needs HUB_SETUP_KEY (deploy.mjs puts it in place and takes it away) and CLOUDFLARE_ACCOUNT_ID.
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const arg = (n) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? null : process.argv[i + 1]; };
const SITE = String(arg("site") ?? "").replace(/\/$/, ""), SPACE = arg("space"), KEY = process.env.HUB_SETUP_KEY, ACC = process.env.CLOUDFLARE_ACCOUNT_ID;
if (!SITE || !SPACE || !KEY || !ACC) throw new Error("Say --site and --space, and set HUB_SETUP_KEY and CLOUDFLARE_ACCOUNT_ID.");
const BOX = `https://api.cloudflare.com/client/v4/accounts/${ACC}/r2/buckets/kib-marketing/objects`, dir = mkdtempSync(join(tmpdir(), "shorts3d-"));
/** curl, because it goes out the way this machine is set up to. Reading only. */
const curl = (...a) => spawnSync("curl", ["-sS", "-m", "180", "-H", `Authorization: Bearer ${process.env.CLOUDFLARE_API_TOKEN ?? "dummy"}`, ...a], { encoding: "utf8", maxBuffer: 2 ** 26 });
const inBox = JSON.parse(curl(`${BOX}?prefix=shorts3d-farm/out/&per_page=1000`).stdout).result.map((o) => o.key);
const hub = async (body) => { for (let i = 1; ; i++) { const r = await fetch(`${SITE}/api/setup`, { method: "POST", headers: { "content-type": "application/json", "x-hub-setup": KEY, origin: SITE }, body: JSON.stringify({ space: SPACE, as: "Harry", label: "3D films", ...body }) }).catch(() => null), j = await r?.json().catch(() => null); if (r?.ok) return j.value; if (i > 4) throw new Error(j?.message ?? `the hub said ${r?.status ?? "nothing"}`); await new Promise((f) => setTimeout(f, i * 1500)); } };
const put = async (url, body) => { const r = await fetch(url, { method: "PUT", body }), j = await r.json().catch(() => null); if (!r.ok) throw new Error(j?.message ?? `upload ${r.status}`); return j.value; };
const send = async (file, name, type, what, facts = {}) => {
  const size = statSync(file).size, up = await hub({ do: "upload", with: { name, type, bytes: size, what, one: true } });
  return put(`${up.url}?${new URLSearchParams(facts)}`, readFileSync(file));
};
const listed = await hub({ do: "as", name: "videos.list", with: { kind: "short" } }), videos = Array.isArray(listed) ? listed : listed.videos;
const byEpisode = new Map(videos.flatMap((v) => { const m = /Episode (\d+) of the 3D shorts/.exec(v.note ?? ""); return m ? [[Number(m[1]), v]] : []; }));
let done = 0, had = 0; const trouble = [];
for (const key of inBox.filter((k) => k.endsWith("/video.mp4")).sort()) {
  const folder = key.split("/")[2], v = byEpisode.get(Number(folder));
  if (!v) { trouble.push(`film ${folder}: no video in the hub says it is that episode`); continue; }
  if (v.latest) { had++; continue; }
  try {
    const get = (k, to) => { const out = curl("-o", to, "-w", "%{http_code}", `${BOX}/${encodeURIComponent(k)}`).stdout; if (out !== "200") throw new Error(`download ${out}`); };
    const film = join(dir, "f.mp4"), cover = join(dir, "c.jpg"); get(key, film);
    const p = JSON.parse(spawnSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height:format=duration", "-of", "json", film], { encoding: "utf8" }).stdout || "{}");
    await send(film, `${v.code} ${v.title}.mp4`, "video/mp4", { to: "version", videoId: v.id, note: "The 3D film made on 25 December" }, { seconds: p.format?.duration ?? "", width: p.streams?.[0]?.width ?? "", height: p.streams?.[0]?.height ?? "" });
    const jpg = `shorts3d-farm/out/${folder}/cover.jpg`; if (inBox.includes(jpg) && !v.coverId) { get(jpg, cover); await send(cover, `${v.code} cover.jpg`, "image/jpeg", { to: "cover", videoId: v.id }); }
    done++; console.log(`  ${v.code} ${v.title}`);
  } catch (e) { trouble.push(`${v.code} ${v.title}: ${e.message}`); }
}
rmSync(dir, { recursive: true, force: true });
console.log(`${done} films added, ${had} had one already.${trouble.length ? `\nNot done:\n  ${trouble.join("\n  ")}` : ""}`); if (trouble.length) process.exitCode = 1;
