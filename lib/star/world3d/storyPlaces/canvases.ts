/**
 * THE STORY PLACES' PICTURES (job N, 28 Nov 2026): every flat picture in ./build.ts drawn in code (no image
 * files, so no download and nothing on the size budget). Invented words and scenes only: no real people, no
 * real brands (handbook rule).
 */

const FONT = "system-ui, -apple-system, Segoe UI, Roboto, sans-serif";

export function cv(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  return [c, c.getContext("2d")!];
}
/** A small seeded random (the same picture every time). */
export function rnd(seed: number) { let q = (seed * 9301 + 49297) % 233280 || 7; return () => { q = (q * 16807) % 2147483647; return q / 2147483647; }; }
export const inkOn = (hex: string) => { const n = parseInt(hex.replace("#", "").padEnd(6, "0").slice(0, 6), 16); const l = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; return l > 0.6 ? "#111318" : "#ffffff"; };
function fit(g: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, px: number, weight = 900, font = FONT) {
  let s = px;
  do { g.font = `${weight} ${s}px ${font}`; s -= 2; } while (g.measureText(text).width > maxW && s > 10);
  g.fillText(text, x, y);
}

/** Painted wood (a door, a table top): planks along its height. */
export function woodCanvas(base: string, seed = 3): HTMLCanvasElement {
  const [c, g] = cv(256, 512);
  const r = rnd(seed);
  g.fillStyle = base; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 260; i++) { g.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.05)"; g.fillRect(r() * 256, r() * 512, 1 + r() * 2, 20 + r() * 90); }
  for (let x = 0; x < 256; x += 64) { g.fillStyle = "rgba(0,0,0,0.18)"; g.fillRect(x, 0, 2, 512); }
  return c;
}

/**
 * THE CHALK DOOR (the kit room, hundred-balls b4 "the door"): his door, painted green, years of chalk on it:
 * tallies in fives, scores out of a hundred with initials, and (once you did it) your name and a hundred.
 */
export function chalkDoorCanvas(o: { you?: string | null; top?: boolean; seed?: number }): HTMLCanvasElement {
  const [c, g] = cv(512, 1024);
  const r = rnd(o.seed ?? 11);
  g.fillStyle = "#24493a"; g.fillRect(0, 0, 512, 1024);
  // the panels and the scuffs of forty years
  g.strokeStyle = "rgba(0,0,0,0.35)"; g.lineWidth = 8; g.strokeRect(46, 60, 420, 380); g.strokeRect(46, 520, 420, 440);
  for (let i = 0; i < 900; i++) { g.fillStyle = r() < 0.6 ? "rgba(255,255,255,0.025)" : "rgba(0,0,0,0.05)"; g.fillRect(r() * 512, r() * 1024, 2 + r() * 6, 1 + r() * 3); }
  // the chalk: rows of initials and scores, rubbed and re-written
  g.fillStyle = "rgba(240,238,228,0.82)"; g.textAlign = "left"; g.textBaseline = "middle";
  const names = ["T.B. 61", "K.O. 74", "R.M. 58", "J.D. 80", "A.S. 66", "P.W. 77", "D.L. 49", "S.C. 83", "M.H. 70", "G.N. 91", "L.F. 64", "B.R. 88"];
  names.forEach((n, i) => {
    g.save(); g.translate(80 + (i % 2) * 196, 108 + Math.floor(i / 2) * 52); g.rotate((r() - 0.5) * 0.08);
    g.globalAlpha = 0.45 + r() * 0.45; g.font = `700 ${30 + Math.round(r() * 6)}px "Comic Sans MS", "Segoe Print", cursive, ${FONT}`; g.fillText(n, 0, 0); g.restore();
  });
  // the tallies (fives) down the lower panel
  g.strokeStyle = "rgba(240,238,228,0.7)"; g.lineWidth = 4; g.lineCap = "round";
  for (let k = 0; k < 9; k++) {
    const bx = 76 + (k % 3) * 130, by = 560 + Math.floor(k / 3) * 70;
    for (let j = 0; j < 4; j++) { g.beginPath(); g.moveTo(bx + j * 16, by); g.lineTo(bx + j * 16 + (r() - 0.5) * 4, by + 40); g.stroke(); }
    g.beginPath(); g.moveTo(bx - 8, by + 34); g.lineTo(bx + 60, by + 6); g.stroke();
  }
  // a hundred out of a hundred: yours, on top of the others or tucked under them
  if (o.you) {
    g.save(); g.translate(256, o.top ? 470 : 850); g.rotate(-0.05);
    g.fillStyle = "#fbfaf2"; g.textAlign = "center";
    fit(g, o.you.toUpperCase(), 0, -28, 400, 46, 800, `"Comic Sans MS", "Segoe Print", cursive`);
    fit(g, "100 / 100", 0, 30, 400, 60, 900, `"Comic Sans MS", "Segoe Print", cursive`);
    g.strokeStyle = "#fbfaf2"; g.lineWidth = 5; g.beginPath(); g.ellipse(0, 4, 190, 70, 0, 0, Math.PI * 2); g.stroke();
    g.restore();
  } else {
    g.save(); g.translate(256, 860); g.rotate(-0.04); g.fillStyle = "rgba(240,238,228,0.5)"; g.textAlign = "center";
    g.font = `700 34px "Comic Sans MS", "Segoe Print", cursive, ${FONT}`; g.fillText("100 = ON THE DOOR", 0, 0); g.restore();
  }
  // the brass handle's plate
  g.fillStyle = "#b8923e"; g.fillRect(430, 470, 34, 90);
  return c;
}

/** Folded kit on shelves: rows of shirts in the club's colours, tracksuits, a row of towels. */
export function shelvesCanvas(shirt: string, trim: string): HTMLCanvasElement {
  const [c, g] = cv(1024, 512);
  g.fillStyle = "#3d3127"; g.fillRect(0, 0, 1024, 512);
  const rows = 5, rh = 512 / rows;
  for (let rI = 0; rI < rows; rI++) {
    g.fillStyle = "#6e5640"; g.fillRect(0, (rI + 1) * rh - 10, 1024, 10);
    const cols = [shirt, shirt, trim, "#1d2330", "#f2f2ee", shirt][rI % 6];
    for (let x = 12; x < 1000; x += 58) {
      const n = 3 + ((x / 58 + rI) % 3);
      for (let k = 0; k < n; k++) {
        const y = (rI + 1) * rh - 14 - (k + 1) * 14;
        g.fillStyle = k % 2 ? cols : shadeHex(cols, 0.86); g.fillRect(x, y, 50, 13);
        g.fillStyle = "rgba(0,0,0,0.18)"; g.fillRect(x, y + 11, 50, 2);
      }
    }
  }
  return c;
}
function shadeHex(hex: string, k: number) {
  const n = parseInt(hex.replace("#", "").padEnd(6, "0").slice(0, 6), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, "0");
  return `#${f((n >> 16) & 255)}${f((n >> 8) & 255)}${f(n & 255)}`;
}

/** A wall poster or sign: a title, lines, a coloured band. */
export function signCanvasOf(title: string, lines: string[], o: { bg?: string; ink?: string; band?: string; w?: number; h?: number } = {}): HTMLCanvasElement {
  const w = o.w ?? 512, h = o.h ?? 384;
  const [c, g] = cv(w, h);
  g.fillStyle = o.bg ?? "#f4f1ea"; g.fillRect(0, 0, w, h);
  if (o.band) { g.fillStyle = o.band; g.fillRect(0, 0, w, Math.round(h * 0.18)); }
  g.fillStyle = o.band ? inkOn(o.band) : o.ink ?? "#1b1d21"; g.textAlign = "center"; g.textBaseline = "middle";
  fit(g, title, w / 2, Math.round(h * 0.09), w - 40, Math.round(h * 0.12));
  g.fillStyle = o.ink ?? "#1b1d21";
  lines.forEach((l, i) => fit(g, l, w / 2, Math.round(h * (0.34 + i * 0.15)), w - 50, Math.round(h * 0.085), 700));
  return c;
}

/** The physio's poster: the leg's muscles in blocks of colour (invented, plain). */
export function anatomyCanvas(): HTMLCanvasElement {
  const [c, g] = cv(384, 512);
  g.fillStyle = "#f4f1ea"; g.fillRect(0, 0, 384, 512);
  g.fillStyle = "#1b1d21"; g.textAlign = "center"; g.font = `900 30px ${FONT}`; g.fillText("THE HAMSTRING", 192, 40);
  const leg = (x: number) => {
    g.fillStyle = "#e8b9a0"; g.beginPath(); g.moveTo(x - 40, 80); g.lineTo(x + 40, 80); g.lineTo(x + 28, 300); g.lineTo(x + 20, 470); g.lineTo(x - 20, 470); g.lineTo(x - 28, 300); g.closePath(); g.fill();
    g.fillStyle = "#c4473f"; g.beginPath(); g.ellipse(x - 14, 190, 16, 90, 0.05, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#d9645a"; g.beginPath(); g.ellipse(x + 14, 190, 16, 90, -0.05, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#b8372f"; g.beginPath(); g.ellipse(x, 380, 18, 60, 0, 0, Math.PI * 2); g.fill();
  };
  leg(120); leg(264);
  g.fillStyle = "#1b1d21"; g.font = `700 18px ${FONT}`; g.fillText("Stretch before. Ice after. Tell me if it pulls.", 192, 496);
  return c;
}

/** The café's chalkboard menu. */
export function cafeMenuCanvas(name: string): HTMLCanvasElement {
  const [c, g] = cv(1024, 384);
  g.fillStyle = "#1e2420"; g.fillRect(0, 0, 1024, 384);
  g.strokeStyle = "#8a6a48"; g.lineWidth = 16; g.strokeRect(8, 8, 1008, 368);
  g.fillStyle = "#f3efe2"; g.textAlign = "center"; g.textBaseline = "middle";
  fit(g, name.toUpperCase(), 512, 58, 900, 54, 900, `"Segoe Print", cursive, ${FONT}`);
  const items: [string, string][] = [["Tea", "1.20"], ["Coffee", "2.10"], ["Bacon roll", "3.40"], ["Full breakfast", "6.90"], ["Beans on toast", "3.20"], ["Cake of the day", "2.80"]];
  g.font = `700 32px "Segoe Print", cursive, ${FONT}`;
  items.forEach(([a, p], i) => {
    const x = i < 3 ? 70 : 560, y = 140 + (i % 3) * 72;
    g.textAlign = "left"; g.fillStyle = "#f3efe2"; g.fillText(a, x, y);
    g.textAlign = "right"; g.fillStyle = "#f6c453"; g.fillText(p, x + 400, y);
  });
  return c;
}

/** Through a window: a street by day (shopfronts over the road), a city at night (lit windows), a motorway verge. */
export function outsideCanvas(kind: "street" | "city-night" | "verge" | "pitch-night", shirt = "#c8102e"): HTMLCanvasElement {
  const [c, g] = cv(1024, 512);
  const r = rnd(kind.length * 13);
  if (kind === "street") {
    g.fillStyle = "#bcd6ea"; g.fillRect(0, 0, 1024, 200);
    const fronts = ["#7d4b3a", "#3c5a7a", "#6d7d4a", "#8c6c3f", "#58466d", "#7a3d3d"];
    for (let x = 0, i = 0; x < 1024; x += 170, i++) {
      g.fillStyle = shadeHex("#9a5138", 0.8 + r() * 0.3); g.fillRect(x, 60, 170, 330);
      for (let k = 0; k < 2; k++) { g.fillStyle = "#cfe0ea"; g.fillRect(x + 22 + k * 70, 90, 50, 70); g.fillStyle = "#f4f1ea"; g.fillRect(x + 20 + k * 70, 158, 54, 6); }
      g.fillStyle = fronts[i % fronts.length]; g.fillRect(x + 6, 230, 158, 34);
      g.fillStyle = "#2b3a46"; g.fillRect(x + 14, 270, 142, 120);
      g.fillStyle = "rgba(255,240,200,0.35)"; g.fillRect(x + 20, 276, 130, 108);
    }
    g.fillStyle = "#9a9a96"; g.fillRect(0, 390, 1024, 34); g.fillStyle = "#4a4d52"; g.fillRect(0, 424, 1024, 88);
    g.fillStyle = "#f2f2ee"; for (let x = 20; x < 1024; x += 120) g.fillRect(x, 466, 60, 6);
  } else if (kind === "city-night") {
    const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#070b18"); gr.addColorStop(1, "#1c2340");
    g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
    for (let x = 0; x < 1024;) {
      const w = 50 + r() * 90, h = 120 + r() * 300;
      g.fillStyle = "#0c1022"; g.fillRect(x, 512 - h, w, h);
      for (let wy = 512 - h + 10; wy < 500; wy += 16) for (let wx = x + 6; wx < x + w - 8; wx += 12) if (r() < 0.32) { g.fillStyle = r() < 0.8 ? "#f6d58a" : "#9fc4ff"; g.fillRect(wx, wy, 6, 8); }
      x += w + 4;
    }
    g.fillStyle = "rgba(255,150,80,0.25)"; g.fillRect(0, 480, 1024, 32);
  } else if (kind === "verge") {
    g.fillStyle = "#a9cbe6"; g.fillRect(0, 0, 1024, 230);
    for (let k = 0; k < 6; k++) { g.fillStyle = "rgba(255,255,255,0.8)"; g.beginPath(); g.ellipse(r() * 1024, 40 + r() * 120, 60 + r() * 50, 14 + r() * 8, 0, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = "#6f8f58"; g.fillRect(0, 200, 1024, 90);
    for (let x = 0; x < 1024; x += 30 + r() * 50) { g.fillStyle = shadeHex("#3e6a36", 0.8 + r() * 0.4); g.beginPath(); g.ellipse(x, 205, 24 + r() * 26, 30 + r() * 24, 0, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = "#7d9a5e"; g.fillRect(0, 280, 1024, 60);
    g.fillStyle = "#b8bcbf"; g.fillRect(0, 340, 1024, 10); for (let x = 0; x < 1024; x += 40) g.fillRect(x, 330, 4, 20);
    g.fillStyle = "#55595e"; g.fillRect(0, 350, 1024, 162);
    g.fillStyle = "#f2f2ee"; for (let x = 0; x < 1024; x += 110) g.fillRect(x, 420, 60, 6);
  } else {
    // the pitch from the tunnel's mouth: floodlit grass, the far stand full, their colours
    g.fillStyle = "#0b1020"; g.fillRect(0, 0, 1024, 512);
    g.fillStyle = shadeHex(shirt, 0.55); g.fillRect(0, 90, 1024, 210);
    for (let y = 96; y < 296; y += 9) for (let x = (y % 2) * 4; x < 1024; x += 9) { g.fillStyle = r() < 0.5 ? shadeHex(shirt, 0.7 + r() * 0.5) : r() < 0.5 ? "#e9e2d0" : "#2b2f3a"; g.fillRect(x, y, 5, 5); }
    g.fillStyle = "#1a1f2c"; g.fillRect(0, 60, 1024, 30);
    for (let x = 60; x < 1024; x += 230) { g.fillStyle = "rgba(255,255,240,0.95)"; g.fillRect(x, 20, 60, 16); }
    const gr = g.createLinearGradient(0, 300, 0, 512); gr.addColorStop(0, "#3c9a46"); gr.addColorStop(1, "#2c7d36");
    g.fillStyle = gr; g.fillRect(0, 300, 1024, 212);
    for (let x = 0; x < 1024; x += 128) { g.fillStyle = "rgba(255,255,255,0.06)"; g.fillRect(x, 300, 64, 212); }
    g.fillStyle = "rgba(255,255,255,0.85)"; g.fillRect(0, 330, 1024, 4);
  }
  return c;
}

/** The away tunnel's wall: their colour below, white above, a stripe, the words "WELCOME TO …". */
export function tunnelWallCanvas(club: string, shirt: string, trim: string): HTMLCanvasElement {
  const [c, g] = cv(1024, 256);
  g.fillStyle = "#eceae4"; g.fillRect(0, 0, 1024, 256);
  g.fillStyle = shirt; g.fillRect(0, 150, 1024, 106);
  g.fillStyle = trim; g.fillRect(0, 140, 1024, 10);
  g.fillStyle = shirt; g.textAlign = "center"; g.textBaseline = "middle";
  fit(g, club.toUpperCase(), 512, 70, 940, 64);
  return c;
}

/** A dressing-room door sign. */
export function doorWordCanvas(word: string, shirt: string): HTMLCanvasElement {
  const [c, g] = cv(256, 96);
  g.fillStyle = shirt; g.fillRect(0, 0, 256, 96);
  g.fillStyle = inkOn(shirt); g.textAlign = "center"; g.textBaseline = "middle"; fit(g, word, 128, 50, 230, 50);
  return c;
}

/** Artificial turf (the cage), with white lines in a small-sided pitch. */
export function turfCanvas(): HTMLCanvasElement {
  const [c, g] = cv(512, 512);
  const r = rnd(5);
  g.fillStyle = "#2f8a46"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4000; i++) { g.fillStyle = r() < 0.5 ? "rgba(20,70,30,0.25)" : "rgba(120,200,120,0.18)"; g.fillRect(r() * 512, r() * 512, 2, 2); }
  return c;
}

/** The cage's chain-link fence (alpha: see-through). */
export function meshCanvas(): HTMLCanvasElement {
  const [c, g] = cv(128, 128);
  g.clearRect(0, 0, 128, 128);
  g.strokeStyle = "rgba(40,48,58,0.95)"; g.lineWidth = 3;
  for (let k = -128; k < 256; k += 16) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 128, 128); g.stroke(); g.beginPath(); g.moveTo(k + 128, 0); g.lineTo(k, 128); g.stroke(); }
  return c;
}

/** The plaque on the cage's gate: who built it. */
export function plaqueCanvasOf(lines: string[]): HTMLCanvasElement {
  const [c, g] = cv(512, 256);
  g.fillStyle = "#2a2d33"; g.fillRect(0, 0, 512, 256);
  g.strokeStyle = "#c9a24a"; g.lineWidth = 8; g.strokeRect(10, 10, 492, 236);
  g.fillStyle = "#f1e9da"; g.textAlign = "center"; g.textBaseline = "middle";
  lines.forEach((l, i) => fit(g, l, 256, 66 + i * 52, 460, i === 0 ? 40 : 30, i === 0 ? 900 : 700));
  return c;
}

/**
 * YOUR MURAL (the-wall ending the-mural): a painted gable end. You in the kit, arms up, your number on the
 * shirt, the club's colours in bold bands behind, your name along the bottom, the painter's tag. Drawn as a
 * street mural (big flat shapes), not a photo.
 */
export function muralCanvas(o: { name: string; number: number; shirt: string; trim: string; skin?: string; town?: string }): HTMLCanvasElement {
  const [c, g] = cv(1024, 1536);
  const brick = "#9a5138";
  g.fillStyle = brick; g.fillRect(0, 0, 1024, 1536);
  // the painted panel
  const px = 60, py = 90, pw = 904, ph = 1340;
  const bands = [o.shirt, o.trim, "#f6c453", o.shirt];
  bands.forEach((b, i) => { g.fillStyle = b; g.beginPath(); g.moveTo(px, py + i * ph / 4); g.lineTo(px + pw, py + i * ph / 4 - 120); g.lineTo(px + pw, py + (i + 1) * ph / 4 - 120); g.lineTo(px, py + (i + 1) * ph / 4); g.closePath(); g.fill(); });
  g.save(); g.beginPath(); g.rect(px, py, pw, ph); g.clip();
  // rays from behind him
  g.fillStyle = "rgba(255,255,255,0.12)";
  for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2; g.beginPath(); g.moveTo(512, 520); g.lineTo(512 + Math.cos(a) * 1400, 520 + Math.sin(a) * 1400); g.lineTo(512 + Math.cos(a + 0.12) * 1400, 520 + Math.sin(a + 0.12) * 1400); g.closePath(); g.fill(); }
  const skin = o.skin ?? "#b77a53";
  // him: arms up, the shirt, the number
  g.fillStyle = "#16181d";
  const out = (path: () => void) => { g.save(); g.lineWidth = 22; g.strokeStyle = "#16181d"; path(); g.stroke(); g.restore(); };
  const arm = (s: number) => { g.beginPath(); g.moveTo(512 + s * 150, 640); g.quadraticCurveTo(512 + s * 270, 470, 512 + s * 250, 250); g.lineTo(512 + s * 190, 250); g.quadraticCurveTo(512 + s * 200, 450, 512 + s * 100, 600); g.closePath(); };
  for (const s of [-1, 1]) { arm(s); g.fillStyle = skin; g.fill(); out(() => arm(s)); }
  for (const s of [-1, 1]) { g.fillStyle = skin; g.beginPath(); g.arc(512 + s * 220, 230, 46, 0, Math.PI * 2); g.fill(); out(() => { g.beginPath(); g.arc(512 + s * 220, 230, 46, 0, Math.PI * 2); }); }
  const torso = () => { g.beginPath(); g.moveTo(330, 640); g.lineTo(694, 640); g.lineTo(650, 1180); g.lineTo(374, 1180); g.closePath(); };
  torso(); g.fillStyle = o.shirt; g.fill(); out(torso);
  g.fillStyle = o.trim; g.fillRect(470, 640, 84, 40);
  g.fillStyle = inkOn(o.shirt); g.textAlign = "center"; g.textBaseline = "middle"; g.font = `900 300px ${FONT}`; g.fillText(String(o.number), 512, 930);
  // the head: a flat shape, a shadow side, the hair; shouting
  const head = () => { g.beginPath(); g.ellipse(512, 520, 118, 140, 0, 0, Math.PI * 2); };
  head(); g.fillStyle = skin; g.fill();
  g.fillStyle = "rgba(0,0,0,0.18)"; g.beginPath(); g.ellipse(560, 530, 72, 130, 0, -Math.PI / 2, Math.PI / 2); g.fill();
  g.fillStyle = "#1c1410"; g.beginPath(); g.ellipse(512, 420, 124, 62, 0, Math.PI, 0); g.fill();
  out(head);
  g.fillStyle = "#16181d"; g.beginPath(); g.ellipse(468, 505, 16, 10, 0, 0, Math.PI * 2); g.ellipse(556, 505, 16, 10, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#5a1a1a"; g.beginPath(); g.ellipse(512, 590, 44, 34, 0, 0, Math.PI * 2); g.fill();
  g.restore();
  // the name across the foot, the line over it, the painter's tag
  g.fillStyle = "#16181d"; g.fillRect(px, py + ph - 210, pw, 210);
  g.fillStyle = "#f6c453"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, o.name.toUpperCase(), 512, py + ph - 130, pw - 80, 150);
  g.fillStyle = "#f4f1ea"; fit(g, o.town ? `ONE OF OUR OWN · ${o.town.toUpperCase()}` : "ONE OF OUR OWN", 512, py + ph - 40, pw - 80, 48, 800);
  g.fillStyle = "rgba(255,255,255,0.7)"; g.font = `700 28px "Segoe Print", cursive, ${FONT}`; g.textAlign = "right"; g.fillText("~ painted by the lads from the estate", px + pw - 20, py + 40);
  // a frame of bricks showing round the panel
  g.strokeStyle = "rgba(0,0,0,0.25)"; g.lineWidth = 2;
  for (let y = 0; y < 1536; y += 24) { g.beginPath(); g.moveTo(0, y); g.lineTo(px, y); g.moveTo(px + pw, y); g.lineTo(1024, y); g.stroke(); }
  return c;
}

/** Terraced house fronts (a street's far side; the mural's neighbours). */
export function terraceCanvas(seed = 2): HTMLCanvasElement {
  const [c, g] = cv(1024, 512);
  const r = rnd(seed);
  g.fillStyle = "#8f4a35"; g.fillRect(0, 0, 1024, 512);
  for (let y = 0; y < 512; y += 16) { g.fillStyle = "rgba(0,0,0,0.08)"; g.fillRect(0, y, 1024, 2); }
  for (let x = 0; x < 1024; x += 256) {
    for (const wx of [30, 150]) for (const wy of [60, 260]) { g.fillStyle = "#f4f1ea"; g.fillRect(x + wx - 6, wy - 6, 82, 112); g.fillStyle = r() < 0.5 ? "#30404e" : "#425567"; g.fillRect(x + wx, wy, 70, 100); g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(x + wx + 6, wy + 6, 24, 40); }
    g.fillStyle = ["#2c4a6e", "#6e2c2c", "#2c6e45", "#1d1f24"][Math.floor(r() * 4)]; g.fillRect(x + 100, 380, 50, 132);
    g.fillStyle = "#e9e4da"; g.fillRect(x + 0, 0, 4, 512);
  }
  return c;
}

/** Back-garden fences and the backs of houses beyond a park's hedge. */
export function housesBackCanvas(): HTMLCanvasElement {
  const [c, g] = cv(1024, 256);
  const r = rnd(9);
  g.clearRect(0, 0, 1024, 256);
  for (let x = 0; x < 1024; x += 128) {
    const h = 120 + r() * 30;
    g.fillStyle = shadeHex("#9a5138", 0.75 + r() * 0.35); g.fillRect(x, 256 - h, 124, h);
    g.fillStyle = "#4b4f57"; g.beginPath(); g.moveTo(x - 4, 256 - h); g.lineTo(x + 62, 256 - h - 50); g.lineTo(x + 128, 256 - h); g.closePath(); g.fill();
    for (const wx of [18, 74]) { g.fillStyle = "#e9e4da"; g.fillRect(x + wx - 3, 256 - h + 22, 38, 42); g.fillStyle = r() < 0.4 ? "#f3d68a" : "#3a4a58"; g.fillRect(x + wx, 256 - h + 25, 32, 36); }
  }
  return c;
}

export { fit, FONT };
