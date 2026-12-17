// Config for the shared island builder (ucl-imperialism/style/build-scene.mjs, run with IMP_CFG=<this file>).
// 40 lands: every club's Past and Present side by side. A Past land wears its club colour aged (mixed with dark
// brown), so the two halves of a club read as one family but never as one land.
import path from "path";
import { ENGINE_CLUBS } from "../data/clubs.mjs";
const here = path.dirname(new URL(import.meta.url).pathname);
const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const age = (h, t = 0.42) => "#" + hx(h).map((v, i) => Math.round(v + (hx("#3a2a16")[i] - v) * t).toString(16).padStart(2, "0")).join("");
export const clubs = ENGINE_CLUBS;
// land colours by hand: Present = club colour (lifted where it is too dark for a map), Past = the same, aged
const base = { "Arsenal": "#e8202a", "Bournemouth": "#c9302c", "Liverpool": "#c8102e", "Leeds": "#f4f1e8", "Palace": "#2f5fbf", "Brentford": "#ff4b3e",
  "Hull": "#f5a12d", "Brighton": "#2f7df0", "Everton": "#1d4bb8", "Newcastle": "#3a3a40", "Forest": "#e0302a", "Ipswich": "#5b86c9",
  "Man City": "#6cabdd", "Spurs": "#d8dbe6", "Villa": "#8e1f4f", "Chelsea": "#1450b8", "Fulham": "#bfc3cc", "Sunderland": "#ff5a5a",
  "Man United": "#b3161b", "Coventry": "#59cbe8" };
export const hand = Object.fromEntries(clubs.map(([key]) => { const club = key.replace(/ (Past|Present)$/, ""), past = key.endsWith(" Past");
  return [key, past ? age(base[club]) : base[club]]; }));
export default { clubs, hand, data: path.join(here, "../data"), seed: 9001, coastSeed: 20261227 };
