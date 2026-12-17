// Kits for the 3D moments, per club (Past and Present wear the same kit; when the two meet, or any two shirts
// clash, the visitor changes to its away kit). Colours are the clubs' well-known home and away colours, chosen by
// hand (REASONED, not read from a sheet). Pattern kinds are the two the 3D shirt can draw: "stripes" and "band".
// Used by video/batch3d.mjs, and by the shared match3d/kits.mjs through IMP_KITS=<this file>.
import { ENGINE_CLUBS } from "./clubs.mjs";
const W = "#f2f4f7", K = "#17181a";
const k = (shirt, trim, o = {}) => ({ shirt, trim, shorts: o.shorts ?? shirt, socks: o.socks ?? shirt, pattern: o.stripes ? { kind: "stripes", colour: o.stripes } : o.band ? { kind: "band", colour: o.band } : null });
const CLUB = {
  Arsenal: [k("#ef0107", W, { shorts: W }), k("#f2c230", "#1b2a4a", { shorts: "#1b2a4a" })],
  Bournemouth: [k("#da291c", K, { stripes: K, shorts: K }), k(W, K)],
  Brentford: [k("#e30613", W, { stripes: W, shorts: K }), k("#0b1f3a", W)],
  Brighton: [k("#0057b8", W, { stripes: W, shorts: "#0057b8" }), k("#ffd100", "#0057b8")],
  Chelsea: [k("#034694", W), k(W, "#034694")],
  Coventry: [k("#59cbe8", W), k(K, "#59cbe8")],
  Palace: [k("#1b458f", "#c4122e", { stripes: "#c4122e", shorts: "#1b458f" }), k(W, "#c4122e")],
  Everton: [k("#003399", W, { shorts: W }), k("#f7b500", "#003399")],
  Fulham: [k(W, K, { shorts: K }), k(K, W)],
  Hull: [k("#f5a12d", K, { stripes: K, shorts: K }), k(W, "#f5a12d")],
  Ipswich: [k("#0044a9", W, { shorts: W }), k("#e30613", W)],
  Leeds: [k(W, "#1d428a"), k("#ffcd00", "#1d428a")],
  Liverpool: [k("#c8102e", W), k(W, "#c8102e")],
  "Man City": [k("#6cabdd", W, { shorts: W }), k(K, "#6cabdd")],
  "Man United": [k("#da291c", W, { shorts: W }), k(W, "#da291c")],
  Newcastle: [k(K, W, { stripes: W, shorts: K }), k("#3e7cb1", W)],
  Forest: [k("#dd0000", W, { shorts: W }), k(W, "#dd0000")],
  Sunderland: [k("#eb172b", W, { stripes: W, shorts: K }), k(K, "#eb172b")],
  Spurs: [k(W, "#132257", { shorts: "#132257" }), k("#132257", W)],
  Villa: [k("#670e36", "#95bfe5", { shorts: W }), k("#95bfe5", "#670e36")],
};
export const clubs = ENGINE_CLUBS;
export const kits = Object.fromEntries(ENGINE_CLUBS.map(([key]) => { const c = CLUB[key.replace(/ (Past|Present)$/, "")];
  if (!c) throw new Error("no kit for " + key);
  return [key, { home: c[0], away: c[1], gk: { shirt: "#ffe81a", shorts: "#ffe81a" } }]; }));
