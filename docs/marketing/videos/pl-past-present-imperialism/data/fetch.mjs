// Pull every FIFA 07 - FC 27 row for the 20 Premier League 2026/27 clubs from sofifa_players (public read, anon key in
// .env.local) into a git-ignored cache. node fetch.mjs  ->  .recordings/pl-past-present/sofifa-rows.json
import fs from "fs";
import { CLUBS } from "./clubs.mjs";
const env = Object.fromEntries(fs.readFileSync("/home/user/Tierlist/.env.local", "utf8").split("\n").filter(l => l.includes("=")).map(l => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]));
const URL0 = env.NEXT_PUBLIC_SUPABASE_URL, KEY = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const names = [...new Set(CLUBS.flatMap(c => c.sofifa))];
const rows = [];
for (const club of names) {
  for (let off = 0; ; off += 1000) {
    const u = `${URL0}/rest/v1/sofifa_players?select=sofifa_id,name,positions,overall,age,nationality,fifa_year,club&club=eq.${encodeURIComponent(club)}&fifa_year=gte.2007&order=fifa_year&limit=1000&offset=${off}`;
    const r = await fetch(u, { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` } });
    if (!r.ok) throw new Error(club + " " + r.status);
    const b = await r.json(); rows.push(...b); if (b.length < 1000) break;
  }
}
fs.mkdirSync("/home/user/Tierlist/.recordings/pl-past-present", { recursive: true });
fs.writeFileSync("/home/user/Tierlist/.recordings/pl-past-present/sofifa-rows.json", JSON.stringify(rows));
console.log("rows", rows.length, "editions", [...new Set(rows.map(r => r.fifa_year))].sort().join(","));
