/**
 * KNOWITBALL'S OWN TROPHIES, THE FLAT PICTURE (Harry, 28 Nov 2026: "Remember to use our trophies and not real
 * life ones"; every screen moved onto it 30 Dec 2026, O49). One drawing for every size and every screen: a vector,
 * so it is as sharp at 14 px as on the share card, and it needs no download.
 *
 * The shapes and numbers are the 3D cabinet's (home3d/trophyGeo.ts), the metal too (home3d/trophies.ts). What this
 * file adds is only what a flat picture needs to tell two silver cups apart: a dark plinth and an enamel band in the
 * competition's own colour (ours, not the real competition's), and a glove, which the cabinet draws as a boot.
 *
 * Text only (no React, no three.js): components/star/menu/OurTrophy.tsx puts it on a page, ourTrophyUrl() gives a
 * picture address for a canvas or an <img>. Test: tests/star/trophyArt.mts.
 */
import { trophyShape, trophyMetal, type TrophyShape } from "./home3d/trophies";
import {
  CUP_BODY, JUG_BODY, BALL_STEM, GLOBE_STEM, CUP_HANDLE, JUG_HANDLE, BALL_HEAD, GLOBE_HEAD, STAR_HEAD, TROPHY_HEIGHT, type Profile,
} from "./home3d/trophyGeo";

export type FlatShape = TrophyShape | "glove";

/** The enamel band and plinth stripe. Two trophies of the same shape and metal never share one. */
const TRIM: Record<string, string> = {
  "Premier League": "#7c3aed", "Championship": "#2563eb", "League One": "#dc2626", "League Two": "#16a34a", "National League": "#ea580c",
  "FA Cup": "#be123c", "League Cup": "#0891b2", "Community Shield": "#ca8a04", "Super Cup": "#334155", "Play-Offs": "#db2777", "Lower League Trophy": "#65a30d",
  "Champions League": "#1d4ed8", "Europa League": "#ea580c", "Conference League": "#16a34a",
  "World Cup": "#15803d", "European Championship": "#1d4ed8",
  "Player of the Season": "#b91c1c", "Young Player of the Season": "#0e7490", "Player of the Month": "#1d4ed8", "Assist King": "#0f766e",
};
export const trophyTrim = (name: string): string => TRIM[name] ?? "#9f1239";
export const flatShape = (name: string): FlatShape => (name === "Golden Glove" ? "glove" : trophyShape(name));

const HALF: Record<FlatShape, number> = { cup: 0.119, jug: 0.154, ball: 0.079, globe: 0.09, boot: 0.108, plaque: 0.088, star: 0.09, glove: 0.082 };
const TALL: Record<FlatShape, number> = { ...TROPHY_HEIGHT, boot: 0.205, glove: 0.25, globe: 0.302, star: 0.33 };

const METAL = {
  gold: { stops: ["#6b4307", "#b57f14", "#fff0b5", "#f4cb5e", "#c89120", "#7a4e08"], ball: ["#fffbe0", "#f8d470", "#b27a12", "#5a3904"], line: "#3a2502", shade: "#5c3a04" },
  silver: { stops: ["#464d55", "#8a929b", "#ffffff", "#dde2e7", "#9ca4ad", "#525a62"], ball: ["#ffffff", "#dde2e7", "#838c95", "#343a41"], line: "#20252a", shade: "#2c3238" },
} as const;

const n = (v: number) => String(Math.round(v * 1e4) / 1e4);

/** A lathe profile seen from the front, both sides, its curves rounded off (the cabinet's own is cut in straight steps). */
function outline(p: Profile, y: (v: number) => number, from = 0): string {
  const pts = p.filter(([r]) => r > 0);
  const side = (s: 1 | -1, list: Profile) => list.map(([r, h], i) => {
    if (i === 0) return `${n(s * r)} ${n(y(h))}`;
    const [r0, h0] = list[i - 1];
    if (i <= from || Math.abs(h - h0) < 0.012) return `L${n(s * r)} ${n(y(h))}`;
    const m = (h0 + h) / 2; // leave and arrive upright: a stem flows into its bowl
    return `C${n(s * r0)} ${n(y(m))} ${n(s * r)} ${n(y(m))} ${n(s * r)} ${n(y(h))}`;
  }).join("");
  const down = [...pts].reverse();
  return `M${side(1, pts)}L${side(-1, down)}Z`;
}

/** Everything inside the <svg>, and its size. `id` keeps two pictures on one page from sharing colours. */
export function trophySvg(name: string, id: string): { body: string; half: number; tall: number; shape: FlatShape } {
  const shape = flatShape(name), half = HALF[shape], tall = TALL[shape] + 0.006;
  const m = METAL[trophyMetal(name)], trim = trophyTrim(name);
  const y = (v: number) => tall - v;
  const M = `url(#${id}m)`, B = `url(#${id}b)`, D = `url(#${id}d)`;
  const edge = `stroke="${m.line}" stroke-opacity=".6" stroke-width=".003" stroke-linejoin="round"`;
  const out: string[] = [];
  const path = (d: string, fill: string, more = edge) => out.push(`<path d="${d}" fill="${fill}" ${more}/>`);
  const rect = (x: number, top: number, w: number, h: number, rx: number, fill: string, more = edge) =>
    out.push(`<rect x="${n(x)}" y="${n(y(top))}" width="${n(w)}" height="${n(h)}" rx="${n(rx)}" fill="${fill}" ${more}/>`);
  /** A band that follows a round body: its ends sit on the outline, its edges sag like a ring seen from above. */
  const band = (r0: number, h0: number, r1: number, h1: number, fill: string, sag = 0.007) =>
    path(`M${n(-r0)} ${n(y(h0))}Q0 ${n(y(h0 - sag * 2))} ${n(r0)} ${n(y(h0))}L${n(r1)} ${n(y(h1))}Q0 ${n(y(h1 - sag * 2))} ${n(-r1)} ${n(y(h1))}Z`, fill, "");
  const plinth = (w: number, h = 0.036) => {
    rect(-w, h, w * 2, h, 0.004, D, `stroke="#000" stroke-opacity=".5" stroke-width=".0025"`);
    rect(-w, h * 0.72, w * 2, h * 0.34, 0, trim, "");
    rect(-w, h, w * 2, 0.0035, 0.0015, "#fff", `opacity=".28"`);
    rect(-w * 0.76, h + 0.013, w * 1.52, 0.014, 0.003, M);
  };
  const shine = (d: string, o = 0.5) => path(d, "#fff", `opacity="${o}"`);

  if (shape === "cup" || shape === "jug") {
    const big = shape === "jug", h = big ? JUG_HANDLE : CUP_HANDLE, p = big ? JUG_BODY : CUP_BODY;
    // the handles: an ear each side, thick enough to read at 14 px
    for (const s of [1, -1]) {
      const x = s * (h.x - 0.012), o = s * (h.x + h.r * 1.02), t = h.y + h.r, b = h.y - h.r * (big ? 1.15 : 0.95);
      const d = `M${n(x)} ${n(y(t - 0.008))}C${n(o)} ${n(y(t + 0.006))} ${n(o * 1.02)} ${n(y(h.y))} ${n(s * (h.x - 0.024))} ${n(y(b))}`;
      out.push(`<path d="${d}" fill="none" stroke="${m.line}" stroke-opacity=".75" stroke-width=".019" stroke-linecap="round"/>`);
      out.push(`<path d="${d}" fill="none" stroke="${s > 0 ? m.stops[4] : m.stops[3]}" stroke-width=".0135" stroke-linecap="round"/>`);
      out.push(`<path d="${d}" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width=".0035" stroke-linecap="round" transform="translate(-.002 -.002)"/>`);
    }
    plinth(0.066);
    path(outline(p, y), M);
    path(outline(p, y), `url(#${id}s)`, ""); // the stem sits in the bowl's shadow
    const rimR = big ? 0.08 : 0.075, rimY = big ? 0.3 : 0.24;
    if (big) band(0.0846, 0.246, 0.0835, 0.268, trim, 0.006); else band(0.069, 0.199, 0.0738, 0.219, trim, 0.006);
    if (big) band(0.0695, 0.189, 0.0725, 0.196, m.shade, 0.006);
    const x = big ? -0.05 : -0.044;
    shine(`M${n(x)} ${n(y(rimY - 0.014))}Q${n(x - 0.004)} ${n(y(rimY - 0.06))} ${n(x + 0.026)} ${n(y(rimY - 0.1))}Q${n(x + 0.01)} ${n(y(rimY - 0.05))} ${n(x + 0.015)} ${n(y(rimY - 0.018))}Z`, 0.55);
    out.push(`<ellipse cx="0" cy="${n(y(rimY + 0.003))}" rx="${n(rimR)}" ry=".0125" fill="${M}" ${edge}/>`);
    out.push(`<ellipse cx="0" cy="${n(y(rimY + 0.002))}" rx="${n(rimR - 0.008)}" ry=".0078" fill="${m.shade}"/>`);
  } else if (shape === "ball" || shape === "globe") {
    const head = shape === "ball" ? BALL_HEAD : GLOBE_HEAD, ball = shape === "ball";
    plinth(0.062);
    path(outline(ball ? BALL_STEM : GLOBE_STEM, y), M);
    if (!ball) out.push(`<ellipse cx="0" cy="${n(y(head.y))}" rx=".083" ry=".02" fill="none" stroke="${m.shade}" stroke-width=".009" transform="rotate(-24 0 ${n(y(head.y))})"/>`);
    const c = y(head.y), r = head.r;
    out.push(`<circle cx="0" cy="${n(c)}" r="${n(r)}" fill="${B}" ${edge}/>`);
    if (ball) {
      // a real ball's panels: the middle one, five seams out of it, five part panels at the edge
      const pt = (a: number, k: number) => [Math.sin(a) * r * k, c - Math.cos(a) * r * k];
      const T = Math.PI * 2 / 5, five = (k: number, off = 0) => Array.from({ length: 5 }, (_, i) => pt(i * T + off, k));
      const pent = five(0.33);
      out.push(`<g fill="${m.shade}" fill-opacity=".62" stroke="${m.shade}" stroke-opacity=".7" stroke-width=".0032" stroke-linejoin="round" stroke-linecap="round"><path d="M${pent.map((q) => q.map(n).join(" ")).join("L")}Z"/>`);
      for (let i = 0; i < 5; i++) {
        const a = i * T, [x0, y0] = pt(a, 0.33), [x1, y1] = pt(a, 0.68), l = pt(a - 0.3, 0.87), e = pt(a + 0.3, 0.87), l2 = pt(a - 0.2, 0.985), e2 = pt(a + 0.2, 0.985), nx = pt(a + T - 0.3, 0.87);
        out.push(`<path d="M${n(x0)} ${n(y0)}L${n(x1)} ${n(y1)}" fill="none"/><path d="M${n(x1)} ${n(y1)}L${n(e[0])} ${n(e[1])}L${n(e2[0])} ${n(e2[1])}A${n(r)} ${n(r)} 0 0 0 ${n(l2[0])} ${n(l2[1])}L${n(l[0])} ${n(l[1])}Z"/><path d="M${n(e[0])} ${n(e[1])}L${n(nx[0])} ${n(nx[1])}" fill="none"/>`);
      }
      out.push("</g>");
    } else {
      out.push(`<g fill="none" stroke="${m.shade}" stroke-opacity=".55" stroke-width=".0034"><path d="M${n(-r)} ${n(c)}H${n(r)}"/><ellipse cx="0" cy="${n(c)}" rx="${n(r * 0.48)}" ry="${n(r)}"/><path d="M${n(-r * 0.86)} ${n(c - r * 0.5)}Q0 ${n(c - r * 0.3)} ${n(r * 0.86)} ${n(c - r * 0.5)}M${n(-r * 0.86)} ${n(c + r * 0.5)}Q0 ${n(c + r * 0.7)} ${n(r * 0.86)} ${n(c + r * 0.5)}"/></g>`);
      // the ring's near half, over the globe
      out.push(`<g transform="rotate(-24 0 ${n(c)})" fill="none" stroke-linecap="round"><path d="M-.083 ${n(c)}A.083 .02 0 0 0 .083 ${n(c)}" stroke="${m.line}" stroke-width=".0125"/><path d="M-.083 ${n(c)}A.083 .02 0 0 0 .083 ${n(c)}" stroke="${m.stops[2]}" stroke-width=".008"/></g>`);
    }
    out.push(`<ellipse cx="${n(-r * 0.36)}" cy="${n(c - r * 0.5)}" rx="${n(r * 0.27)}" ry="${n(r * 0.15)}" fill="#fff" opacity=".7" transform="rotate(-32 ${n(-r * 0.36)} ${n(c - r * 0.5)})"/>`);
  } else if (shape === "boot") {
    // a low-cut football boot, toe to the right and lifted, on a short stem: studs, sole, upper, collar, laces, stripe
    plinth(0.066);
    path(`M-.03 ${n(y(0.049))}H.03C.012 ${n(y(0.062))} .012 ${n(y(0.078))} .024 ${n(y(0.096))}H-.024C-.012 ${n(y(0.078))} -.012 ${n(y(0.062))} -.03 ${n(y(0.049))}Z`, M);
    out.push(`<g transform="rotate(-13 0 ${n(y(0.1))})">`);
    for (const [x, w] of [[-0.083, 0.014], [-0.061, 0.014], [0.012, 0.012], [0.034, 0.012], [0.058, 0.012]]) path(`M${n(x)} ${n(y(0.104))}h${w}l-.003 .0125h${n(-w + 0.006)}Z`, m.stops[4]);
    path(`M-.09 ${n(y(0.166))}C-.094 ${n(y(0.15))} -.1 ${n(y(0.125))} -.094 ${n(y(0.106))}C-.05 ${n(y(0.1))} .04 ${n(y(0.1))} .088 ${n(y(0.108))}C.104 ${n(y(0.112))} .102 ${n(y(0.127))} .084 ${n(y(0.133))}C.056 ${n(y(0.14))} .034 ${n(y(0.146))} .014 ${n(y(0.158))}C.004 ${n(y(0.166))} -.004 ${n(y(0.176))} -.016 ${n(y(0.183))}C-.022 ${n(y(0.186))} -.03 ${n(y(0.184))} -.034 ${n(y(0.178))}C-.044 ${n(y(0.164))} -.062 ${n(y(0.16))} -.074 ${n(y(0.17))}C-.08 ${n(y(0.175))} -.088 ${n(y(0.173))} -.09 ${n(y(0.166))}Z`, B);
    path(`M-.0955 ${n(y(0.112))}C-.05 ${n(y(0.106))} .04 ${n(y(0.106))} .092 ${n(y(0.114))}C.097 ${n(y(0.112))} .092 ${n(y(0.109))} .088 ${n(y(0.108))}C.04 ${n(y(0.1))} -.05 ${n(y(0.1))} -.094 ${n(y(0.106))}Z`, m.shade, `opacity=".85"`);
    path(`M-.034 ${n(y(0.178))}C-.044 ${n(y(0.164))} -.062 ${n(y(0.16))} -.074 ${n(y(0.17))}C-.066 ${n(y(0.155))} -.04 ${n(y(0.155))} -.028 ${n(y(0.17))}Z`, m.shade, `opacity=".6"`);
    path(`M-.058 ${n(y(0.11))}C-.036 ${n(y(0.122))} -.02 ${n(y(0.134))} -.012 ${n(y(0.15))}L.004 ${n(y(0.143))}C-.004 ${n(y(0.128))} -.018 ${n(y(0.117))} -.034 ${n(y(0.109))}Z`, trim, "");
    out.push(`<path d="M-.012 ${n(y(0.171))}l.012 .009M0 ${n(y(0.161))}l.013 .009M.014 ${n(y(0.152))}l.013 .009M.03 ${n(y(0.145))}l.012 .008" stroke="#fff" stroke-opacity=".95" stroke-width=".0052" stroke-linecap="round"/>`);
    shine(`M.03 ${n(y(0.137))}C.05 ${n(y(0.13))} .068 ${n(y(0.127))} .082 ${n(y(0.125))}C.07 ${n(y(0.121))} .045 ${n(y(0.124))} .03 ${n(y(0.137))}Z`, 0.7);
    out.push("</g>");
  } else if (shape === "glove") {
    plinth(0.066);
    // a keeper's glove held up: four fingers, a thumb, a wrist strap
    const finger = (x: number, top: number, bottom: number, w: number, turn = 0) =>
      out.push(`<rect x="${n(x - w / 2)}" y="${n(y(top))}" width="${n(w)}" height="${n(top - bottom)}" rx="${n(w / 2)}" fill="${M}" ${edge}${turn ? ` transform="rotate(${turn} ${n(x)} ${n(y(bottom))})"` : ""}/>`);
    finger(0.034, 0.165, 0.098, 0.027, 44);
    finger(-0.041, 0.214, 0.13, 0.026, -7); finger(-0.0165, 0.235, 0.13, 0.027, -2); finger(0.0095, 0.234, 0.13, 0.027, 3); finger(0.034, 0.215, 0.13, 0.025, 9);
    path(`M-.054 ${n(y(0.158))}C-.03 ${n(y(0.165))} .022 ${n(y(0.165))} .046 ${n(y(0.158))}C.052 ${n(y(0.125))} .046 ${n(y(0.1))} .034 ${n(y(0.088))}H-.04C-.052 ${n(y(0.1))} -.058 ${n(y(0.125))} -.054 ${n(y(0.158))}Z`, B);
    rect(-0.044, 0.09, 0.082, 0.028, 0.006, trim);
    rect(-0.036, 0.063, 0.066, 0.02, 0.004, M);
    shine(`M-.042 ${n(y(0.15))}C-.045 ${n(y(0.13))} -.042 ${n(y(0.115))} -.034 ${n(y(0.104))}C-.034 ${n(y(0.12))} -.032 ${n(y(0.135))} -.028 ${n(y(0.152))}Z`, 0.55);
  } else if (shape === "plaque") {
    plinth(0.08);
    path(`M-.072 ${n(y(0.226))}Q0 ${n(y(0.238))} .072 ${n(y(0.226))}V${n(y(0.12))}C.072 ${n(y(0.08))} .03 ${n(y(0.062))} 0 ${n(y(0.046))}C-.03 ${n(y(0.062))} -.072 ${n(y(0.08))} -.072 ${n(y(0.12))}Z`, M);
    path(`M-.058 ${n(y(0.214))}Q0 ${n(y(0.223))} .058 ${n(y(0.214))}V${n(y(0.123))}C.058 ${n(y(0.092))} .024 ${n(y(0.076))} 0 ${n(y(0.063))}C-.024 ${n(y(0.076))} -.058 ${n(y(0.092))} -.058 ${n(y(0.123))}Z`, trim, `stroke="${m.line}" stroke-opacity=".5" stroke-width=".002"`);
    path(star(0, y(0.147), 0.047, 0.021), B, edge);
    shine(`M-.066 ${n(y(0.22))}L-.03 ${n(y(0.226))}L-.058 ${n(y(0.12))}Q-.066 ${n(y(0.13))} -.066 ${n(y(0.15))}Z`, 0.28);
  } else {
    plinth(0.062);
    path(`M-.028 ${n(y(0.049))}H.028C.012 ${n(y(0.07))} .01 ${n(y(0.12))} .016 ${n(y(0.225))}H-.016C-.01 ${n(y(0.12))} -.012 ${n(y(0.07))} -.028 ${n(y(0.049))}Z`, M);
    rect(-0.017, 0.112, 0.034, 0.016, 0.003, trim);
    const c = y(STAR_HEAD.y + 0.002), R = STAR_HEAD.outer, r = STAR_HEAD.inner + 0.004;
    path(star(0, c, R, r), B);
    // cut like a jewel: the shaded half of every point
    const at = (i: number, k: number) => `${n(Math.sin((i * Math.PI) / 5) * k)} ${n(c - Math.cos((i * Math.PI) / 5) * k)}`;
    path(Array.from({ length: 5 }, (_, i) => `M0 ${n(c)}L${at(i * 2, R)}L${at(i * 2 + 1, r)}Z`).join(""), m.shade, `opacity=".42"`);
  }
  const g = (stops: readonly string[], offs: readonly number[]) => stops.map((s, i) => `<stop offset="${offs[i]}" stop-color="${s}"/>`).join("");
  const defs = `<defs><linearGradient id="${id}s" x1="0" x2="0" y1="0" y2="1"><stop offset=".3" stop-color="${m.shade}" stop-opacity="0"/><stop offset=".62" stop-color="${m.shade}" stop-opacity=".55"/><stop offset="1" stop-color="${m.shade}" stop-opacity=".12"/></linearGradient><linearGradient id="${id}m">${g(m.stops, [0, 0.16, 0.34, 0.52, 0.8, 1])}</linearGradient><radialGradient id="${id}b" cx=".36" cy=".3" r=".78">${g(m.ball, [0, 0.34, 0.76, 1])}</radialGradient><linearGradient id="${id}d">${g(["#1b1210", "#5b4036", "#2c1d18", "#120b09"], [0, 0.32, 0.65, 1])}</linearGradient></defs>`;
  return { body: defs + out.join(""), half, tall, shape };
}

function star(cx: number, cy: number, R: number, r: number): string {
  return `M${Array.from({ length: 10 }, (_, i) => `${n(cx + Math.sin((i * Math.PI) / 5) * (i % 2 ? r : R))} ${n(cy - Math.cos((i * Math.PI) / 5) * (i % 2 ? r : R))}`).join("L")}Z`;
}

const urls = new Map<string, string>();
/** The same picture as an address, for a canvas or an <img> (drawn 512 px tall, so a canvas gets it sharp). */
export function ourTrophyUrl(name: string): string {
  let u = urls.get(name);
  if (!u) {
    const { body, half, tall } = trophySvg(name, "t");
    const h = 512, w = Math.round((h * half * 2) / tall);
    u = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${n(-half)} 0 ${n(half * 2)} ${n(tall)}">${body}</svg>`)}`;
    urls.set(name, u);
  }
  return u;
}
