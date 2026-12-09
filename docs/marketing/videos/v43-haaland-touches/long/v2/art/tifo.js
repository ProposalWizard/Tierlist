// v43 long v2: Tifo-style paper footballers, drawn in code (Harry, 9 Dec 2026: "get a full body version of Haaland ...
// paper-ish looking versions of these players ... I don't like the white outline on him").
// Flat colour, a second flat shade for depth, NO outline. The paper grain is added in Python (art.py) on every sprite.
// A figure is a nested-transform skeleton: fig(who, pose) -> SVG <g>. pose() helpers below make the animations.
// Facing: every figure faces three-quarters to the RIGHT; the compositor mirrors it to face left.

const PLAYERS = {
  haaland: { skin:'#efc6a6', skinS:'#d9a07c', hair:'#ecc977', hairS:'#c9a052', hairStyle:'bun', beard:'#d8b07a', beardA:0.28,
    shirt:'#8cc6ec', shirtS:'#6aa6d2', trim:'#1c2c5b', shorts:'#f6f6f2', shortsS:'#d9dad6', socks:'#8cc6ec', socksS:'#6aa6d2', sockTop:'#1c2c5b',
    boots:'#f3d33a', bootsS:'#c8a820', num:'9', numCol:'#1c2c5b', tall:1.06, build:1.08, jaw:1.14 },
  benzema: { skin:'#c48c66', skinS:'#a36e4c', hair:'#1d1612', hairS:'#0f0b09', hairStyle:'crop', beard:'#1d1612', beardA:0.92, fullBeard:true,
    shirt:'#f6f5f0', shirtS:'#d8d6cd', trim:'#c9a43a', shorts:'#f6f5f0', shortsS:'#d8d6cd', socks:'#f6f5f0', socksS:'#d8d6cd', sockTop:'#c9a43a',
    boots:'#1f1f22', bootsS:'#0e0e10', num:'9', numCol:'#c9a43a', tall:1.0, build:1.04, jaw:1.0 },
  ronaldo: { skin:'#dca57c', skinS:'#bd8560', hair:'#221811', hairS:'#120d09', hairStyle:'quiff', beard:null,
    shirt:'#f6f5f0', shirtS:'#d8d6cd', trim:'#c9a43a', shorts:'#f6f5f0', shortsS:'#d8d6cd', socks:'#f6f5f0', socksS:'#d8d6cd', sockTop:'#c9a43a',
    boots:'#e8e8ea', bootsS:'#b8b8bc', num:'7', numCol:'#c9a43a', tall:1.02, build:1.0, jaw:1.0 },
  messi: { skin:'#ebbf9d', skinS:'#cf9c78', hair:'#5a3b24', hairS:'#3e2716', hairStyle:'crop', beard:'#5a3b24', beardA:0.9, fullBeard:true,
    shirt:'#ffffff', shirtS:'#dadcde', stripe:'#79b3e2', stripeS:'#5d97c6', trim:'#101820', shorts:'#16181f', shortsS:'#0b0c10', socks:'#ffffff', socksS:'#d6d8da', sockTop:'#79b3e2',
    boots:'#e9e3c8', bootsS:'#bfb894', num:'10', numCol:'#101820', tall:0.9, build:0.98, jaw:0.95 },
  ruud: { skin:'#f2cbab', skinS:'#d6a684', hair:'#4a3423', hairS:'#30210f', hairStyle:'short', beard:'#7a5a40', beardA:0.18,
    shirt:'#d8262e', shirtS:'#b11a22', trim:'#ffffff', shorts:'#f6f6f2', shortsS:'#d9dad6', socks:'#151518', socksS:'#060607', sockTop:'#d8262e',
    boots:'#16161a', bootsS:'#060607', num:'10', numCol:'#ffffff', tall:1.03, build:1.0, jaw:1.05 },
  muller: { skin:'#f4cfb2', skinS:'#d8aa8a', hair:'#8a6a48', hairS:'#664c31', hairStyle:'swept', beard:null,
    shirt:'#dc1f34', shirtS:'#b2132a', trim:'#ffffff', shorts:'#dc1f34', shortsS:'#b2132a', socks:'#dc1f34', socksS:'#b2132a', sockTop:'#ffffff',
    boots:'#f4f4f6', bootsS:'#c8c8cc', num:'25', numCol:'#ffffff', tall:1.03, build:0.9, jaw:0.96 },
  barca: { skin:'#c9946e', skinS:'#a8744f', hair:'#1a1410', hairS:'#0d0a08', hairStyle:'short', beard:'#1a1410', beardA:0.3,
    shirt:'#a50044', shirtS:'#84003a', stripe:'#1d4f9f', stripeS:'#173f80', trim:'#f2c230', shorts:'#1d3f86', shortsS:'#152f66', socks:'#a50044', socksS:'#84003a', sockTop:'#1d3f86',
    boots:'#f2f2f2', bootsS:'#c4c4c4', num:'5', numCol:'#f2c230', tall:1.0, build:1.0, jaw:1.0 },
  barca2: { skin:'#8d5b3f', skinS:'#6e432c', hair:'#141010', hairS:'#080606', hairStyle:'buzz', beard:'#141010', beardA:0.4,
    shirt:'#a50044', shirtS:'#84003a', stripe:'#1d4f9f', stripeS:'#173f80', trim:'#f2c230', shorts:'#1d3f86', shortsS:'#152f66', socks:'#a50044', socksS:'#84003a', sockTop:'#1d3f86',
    boots:'#1c1c1e', bootsS:'#0a0a0b', num:'4', numCol:'#f2c230', tall:1.02, build:1.04, jaw:1.0 },
  keeper: { skin:'#e6b896', skinS:'#c99572', hair:'#3a2a1c', hairS:'#251a10', hairStyle:'short', beard:'#3a2a1c', beardA:0.3,
    shirt:'#38b56a', shirtS:'#25904f', trim:'#10301e', shorts:'#13321f', shortsS:'#0a1f12', socks:'#38b56a', socksS:'#25904f', sockTop:'#10301e',
    boots:'#1c1c1e', bootsS:'#0a0a0b', num:'1', numCol:'#10301e', tall:1.04, build:1.06, jaw:1.0, gloves:'#f4f4f4' },
};

// ---------------------------------------------------------------- helpers
const f1 = v => (+v).toFixed(2);
function limb(x0, y0, x1, y1, w0, w1, col) {           // a tapered limb with round ends, no outline
  const a = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(a), ny = Math.cos(a);
  const p = [[x0 + nx * w0 / 2, y0 + ny * w0 / 2], [x1 + nx * w1 / 2, y1 + ny * w1 / 2], [x1 - nx * w1 / 2, y1 - ny * w1 / 2], [x0 - nx * w0 / 2, y0 - ny * w0 / 2]];
  return `<path d="M${p.map(q => f1(q[0]) + ' ' + f1(q[1])).join(' L')}Z" fill="${col}"/><circle cx="${f1(x0)}" cy="${f1(y0)}" r="${f1(w0 / 2)}" fill="${col}"/><circle cx="${f1(x1)}" cy="${f1(y1)}" r="${f1(w1 / 2)}" fill="${col}"/>`;
}
const rot = (a, x, y) => `rotate(${f1(a)} ${f1(x)} ${f1(y)})`;

// ---------------------------------------------------------------- one leg (thigh rotates at the hip, shin at the knee)
function leg(P, u, hx, hy, hipA, kneeA, footA, far, L) {
  const sk = far ? P.skinS : P.skin, sh = far ? P.shortsS : P.shorts, so = far ? P.socksS : P.socks, bo = far ? P.bootsS : P.boots;
  const th = 1.95 * u * L, sn = 1.9 * u * L, b = P.build;
  let s = `<g transform="${rot(-hipA, hx, hy)}">`;
  s += limb(hx, hy, hx, hy + th, 0.66 * u * b, 0.44 * u * b, sk);
  s += `<g transform="${rot(kneeA, hx, hy + th)}">`;
  const ky = hy + th;
  s += limb(hx, ky, hx, ky + sn * 0.3, 0.44 * u * b, 0.42 * u * b, sk);
  s += limb(hx, ky + sn * 0.22, hx, ky + sn, 0.44 * u * b, 0.29 * u * b, so);                  // sock
  s += `<rect x="${f1(hx - 0.23 * u * b)}" y="${f1(ky + sn * 0.2)}" width="${f1(0.46 * u * b)}" height="${f1(0.1 * u)}" fill="${far ? P.sockTop : P.sockTop}" opacity="${far ? 0.7 : 1}"/>`;
  // boot: a wedge, toe forward (+x), turned by footA
  const ay = ky + sn;
  s += `<g transform="${rot(-footA, hx, ay)}"><path d="M${f1(hx - 0.2 * u)} ${f1(ay - 0.16 * u)} Q${f1(hx - 0.28 * u)} ${f1(ay + 0.2 * u)} ${f1(hx - 0.12 * u)} ${f1(ay + 0.24 * u)} L${f1(hx + 0.62 * u)} ${f1(ay + 0.24 * u)} Q${f1(hx + 0.74 * u)} ${f1(ay + 0.14 * u)} ${f1(hx + 0.56 * u)} ${f1(ay + 0.02 * u)} L${f1(hx + 0.18 * u)} ${f1(ay - 0.14 * u)}Z" fill="${bo}"/>`;
  s += `<path d="M${f1(hx - 0.14 * u)} ${f1(ay + 0.22 * u)} L${f1(hx + 0.6 * u)} ${f1(ay + 0.22 * u)}" stroke="#000" stroke-opacity=".25" stroke-width="${f1(0.06 * u)}"/></g>`;
  s += `</g>`;
  // the shorts leg (over the thigh top)
  s += limb(hx, hy - 0.05 * u, hx, hy + th * 0.5, 0.84 * u * b, 0.74 * u * b, sh);
  s += `</g>`;
  return s;
}
// ---------------------------------------------------------------- one arm (upper arm rotates at the shoulder, forearm at the elbow)
function arm(P, u, sx, sy, shA, elA, far) {
  const sk = far ? P.skinS : P.skin, sl = far ? P.shirtS : P.shirt, ua = 1.45 * u, fa = 1.32 * u, b = P.build;
  let s = `<g transform="${rot(-shA, sx, sy)}">`;
  s += limb(sx, sy, sx, sy + ua, 0.4 * u * b, 0.32 * u * b, sk);
  s += `<g transform="${rot(-elA, sx, sy + ua)}">`;
  s += limb(sx, sy + ua, sx, sy + ua + fa, 0.32 * u * b, 0.25 * u * b, sk);
  const hy = sy + ua + fa;
  s += `<ellipse cx="${f1(sx + 0.03 * u)}" cy="${f1(hy + 0.2 * u)}" rx="${f1(0.17 * u)}" ry="${f1(0.24 * u)}" fill="${P.gloves || sk}"/>`;
  s += `</g>`;
  s += limb(sx, sy - 0.04 * u, sx, sy + ua * 0.5, 0.56 * u * b, 0.46 * u * b, sl);                 // short sleeve
  if (P.trim) s += `<rect x="${f1(sx - 0.23 * u * b)}" y="${f1(sy + ua * 0.5 - 0.02 * u)}" width="${f1(0.46 * u * b)}" height="${f1(0.08 * u)}" fill="${P.trim}" opacity="${far ? 0.7 : 1}"/>`;
  s += `</g>`;
  return s;
}
// ---------------------------------------------------------------- the head (three-quarters right)
function head(P, u, cx, cy, mood) {
  let s = '';
  const jw = P.jaw || 1;
  // neck
  s += `<path d="M${f1(cx - 0.2 * u)} ${f1(cy + 0.25 * u)} L${f1(cx - 0.22 * u)} ${f1(cy + 0.72 * u)} L${f1(cx + 0.24 * u)} ${f1(cy + 0.72 * u)} L${f1(cx + 0.2 * u)} ${f1(cy + 0.25 * u)}Z" fill="${P.skinS}"/>`;
  // back hair (the bun / tie for Haaland)
  if (P.hairStyle === 'bun') {
    s += `<circle cx="${f1(cx - 0.43 * u)}" cy="${f1(cy - 0.5 * u)}" r="${f1(0.2 * u)}" fill="${P.hairS}"/>`;
    s += `<circle cx="${f1(cx - 0.42 * u)}" cy="${f1(cy - 0.52 * u)}" r="${f1(0.15 * u)}" fill="${P.hair}"/>`;
  }
  // skull + face: a rounded box with the jaw to the right (three-quarters)
  const fx = cx + 0.04 * u;
  s += `<path d="M${f1(fx - 0.4 * u)} ${f1(cy - 0.2 * u)} C${f1(fx - 0.44 * u)} ${f1(cy - 0.72 * u)} ${f1(fx + 0.36 * u)} ${f1(cy - 0.8 * u)} ${f1(fx + 0.4 * u)} ${f1(cy - 0.24 * u)}
    C${f1(fx + 0.43 * u)} ${f1(cy + 0.02 * u)} ${f1(fx + 0.36 * u * jw)} ${f1(cy + 0.3 * u)} ${f1(fx + 0.16 * u)} ${f1(cy + 0.42 * u * jw)}
    C${f1(fx + 0.04 * u)} ${f1(cy + 0.48 * u * jw)} ${f1(fx - 0.14 * u)} ${f1(cy + 0.42 * u)} ${f1(fx - 0.26 * u)} ${f1(cy + 0.28 * u)}
    C${f1(fx - 0.38 * u)} ${f1(cy + 0.14 * u)} ${f1(fx - 0.38 * u)} ${f1(cy + 0.0 * u)} ${f1(fx - 0.4 * u)} ${f1(cy - 0.2 * u)}Z" fill="${P.skin}"/>`;
  // the cheek shade on the far side
  s += `<path d="M${f1(fx - 0.4 * u)} ${f1(cy - 0.2 * u)} C${f1(fx - 0.38 * u)} ${f1(cy + 0.0 * u)} ${f1(fx - 0.38 * u)} ${f1(cy + 0.14 * u)} ${f1(fx - 0.26 * u)} ${f1(cy + 0.28 * u)} C${f1(fx - 0.2 * u)} ${f1(cy + 0.1 * u)} ${f1(fx - 0.22 * u)} ${f1(cy - 0.1 * u)} ${f1(fx - 0.3 * u)} ${f1(cy - 0.3 * u)}Z" fill="${P.skinS}" opacity=".8"/>`;
  // ear (back side)
  s += `<ellipse cx="${f1(fx - 0.33 * u)}" cy="${f1(cy - 0.06 * u)}" rx="${f1(0.08 * u)}" ry="${f1(0.13 * u)}" fill="${P.skinS}"/>`;
  // beard / stubble
  if (P.beard) {
    const a = P.beardA || 0.3;
    s += `<path d="M${f1(fx - 0.3 * u)} ${f1(cy + 0.02 * u)} C${f1(fx - 0.2 * u)} ${f1(cy + 0.46 * u)} ${f1(fx + 0.12 * u)} ${f1(cy + 0.5 * u * jw)} ${f1(fx + 0.3 * u)} ${f1(cy + 0.22 * u)}
      C${f1(fx + 0.36 * u)} ${f1(cy + 0.1 * u)} ${f1(fx + 0.3 * u)} ${f1(cy + 0.12 * u)} ${f1(fx + 0.24 * u)} ${f1(cy + 0.16 * u)} C${f1(fx + 0.12 * u)} ${f1(cy + 0.1 * u)} ${f1(fx + 0.02 * u)} ${f1(cy + 0.14 * u)} ${f1(fx - 0.06 * u)} ${f1(cy + 0.12 * u)}
      C${f1(fx - 0.16 * u)} ${f1(cy + 0.08 * u)} ${f1(fx - 0.24 * u)} ${f1(cy - 0.02 * u)} ${f1(fx - 0.3 * u)} ${f1(cy + 0.02 * u)}Z" fill="${P.beard}" opacity="${a}"/>`;
    if (P.fullBeard) s += `<path d="M${f1(fx + 0.02 * u)} ${f1(cy + 0.1 * u)} Q${f1(fx + 0.16 * u)} ${f1(cy + 0.05 * u)} ${f1(fx + 0.3 * u)} ${f1(cy + 0.1 * u)} L${f1(fx + 0.29 * u)} ${f1(cy + 0.14 * u)} Q${f1(fx + 0.16 * u)} ${f1(cy + 0.1 * u)} ${f1(fx + 0.03 * u)} ${f1(cy + 0.14 * u)}Z" fill="${P.beard}" opacity=".95"/>`;
  }
  // features: brows, eyes, nose shade, mouth
  const ey = cy - 0.12 * u, br = mood === 'down' ? 0.03 * u : 0;
  const ink = '#2b1d16';
  s += `<path d="M${f1(fx + 0.01 * u)} ${f1(ey - 0.12 * u + br)} Q${f1(fx + 0.1 * u)} ${f1(ey - 0.17 * u)} ${f1(fx + 0.21 * u)} ${f1(ey - 0.12 * u - br)}" stroke="${P.hairStyle === 'bun' ? '#b8924e' : P.hairS}" stroke-width="${f1(0.055 * u)}" fill="none" stroke-linecap="round"/>`;
  s += `<path d="M${f1(fx + 0.26 * u)} ${f1(ey - 0.13 * u - br)} Q${f1(fx + 0.32 * u)} ${f1(ey - 0.16 * u)} ${f1(fx + 0.37 * u)} ${f1(ey - 0.12 * u)}" stroke="${P.hairStyle === 'bun' ? '#b8924e' : P.hairS}" stroke-width="${f1(0.05 * u)}" fill="none" stroke-linecap="round"/>`;
  if (mood === 'shut') {
    s += `<path d="M${f1(fx + 0.06 * u)} ${f1(ey)} q${f1(0.06 * u)} ${f1(0.04 * u)} ${f1(0.12 * u)} 0 M${f1(fx + 0.28 * u)} ${f1(ey)} q${f1(0.04 * u)} ${f1(0.03 * u)} ${f1(0.08 * u)} 0" stroke="${ink}" stroke-width="${f1(0.035 * u)}" fill="none" stroke-linecap="round"/>`;
  } else {
    s += `<ellipse cx="${f1(fx + 0.12 * u)}" cy="${f1(ey)}" rx="${f1(0.045 * u)}" ry="${f1(0.06 * u)}" fill="${ink}"/>`;
    s += `<ellipse cx="${f1(fx + 0.315 * u)}" cy="${f1(ey)}" rx="${f1(0.033 * u)}" ry="${f1(0.055 * u)}" fill="${ink}"/>`;
  }
  s += `<path d="M${f1(fx + 0.27 * u)} ${f1(ey + 0.02 * u)} L${f1(fx + 0.38 * u)} ${f1(ey + 0.2 * u)} L${f1(fx + 0.27 * u)} ${f1(ey + 0.22 * u)}Z" fill="${P.skinS}"/>`;
  const my = cy + 0.24 * u;
  if (mood === 'shout') s += `<ellipse cx="${f1(fx + 0.21 * u)}" cy="${f1(my + 0.02 * u)}" rx="${f1(0.09 * u)}" ry="${f1(0.08 * u)}" fill="#5b1f1a"/>`;
  else if (mood === 'smile') s += `<path d="M${f1(fx + 0.1 * u)} ${f1(my - 0.02 * u)} Q${f1(fx + 0.21 * u)} ${f1(my + 0.07 * u)} ${f1(fx + 0.32 * u)} ${f1(my - 0.03 * u)}" stroke="${ink}" stroke-width="${f1(0.035 * u)}" fill="none" stroke-linecap="round"/>`;
  else if (mood === 'down') s += `<path d="M${f1(fx + 0.12 * u)} ${f1(my + 0.02 * u)} Q${f1(fx + 0.21 * u)} ${f1(my - 0.03 * u)} ${f1(fx + 0.3 * u)} ${f1(my + 0.02 * u)}" stroke="${ink}" stroke-width="${f1(0.032 * u)}" fill="none" stroke-linecap="round"/>`;
  else s += `<path d="M${f1(fx + 0.12 * u)} ${f1(my)} L${f1(fx + 0.3 * u)} ${f1(my - 0.01 * u)}" stroke="${ink}" stroke-width="${f1(0.03 * u)}" fill="none" stroke-linecap="round"/>`;
  // hair (front)
  const hs = P.hairStyle;
  if (hs === 'bun') {         // Haaland: long blond hair pulled back tight, a tie at the back
    s += `<path d="M${f1(fx - 0.44 * u)} ${f1(cy - 0.12 * u)} C${f1(fx - 0.5 * u)} ${f1(cy - 0.76 * u)} ${f1(fx + 0.3 * u)} ${f1(cy - 0.9 * u)} ${f1(fx + 0.4 * u)} ${f1(cy - 0.36 * u)}
      C${f1(fx + 0.3 * u)} ${f1(cy - 0.48 * u)} ${f1(fx + 0.12 * u)} ${f1(cy - 0.52 * u)} ${f1(fx - 0.02 * u)} ${f1(cy - 0.5 * u)} C${f1(fx - 0.16 * u)} ${f1(cy - 0.44 * u)} ${f1(fx - 0.24 * u)} ${f1(cy - 0.3 * u)} ${f1(fx - 0.28 * u)} ${f1(cy - 0.1 * u)}Z" fill="${P.hair}"/>`;
    s += `<path d="M${f1(fx - 0.38 * u)} ${f1(cy - 0.5 * u)} C${f1(fx - 0.2 * u)} ${f1(cy - 0.7 * u)} ${f1(fx + 0.1 * u)} ${f1(cy - 0.72 * u)} ${f1(fx + 0.3 * u)} ${f1(cy - 0.56 * u)}" stroke="${P.hairS}" stroke-width="${f1(0.035 * u)}" fill="none" opacity=".8"/>`;
    s += `<path d="M${f1(fx - 0.34 * u)} ${f1(cy - 0.36 * u)} C${f1(fx - 0.18 * u)} ${f1(cy - 0.56 * u)} ${f1(fx + 0.06 * u)} ${f1(cy - 0.6 * u)} ${f1(fx + 0.22 * u)} ${f1(cy - 0.52 * u)}" stroke="${P.hairS}" stroke-width="${f1(0.03 * u)}" fill="none" opacity=".7"/>`;
    s += `<rect x="${f1(fx - 0.5 * u)}" y="${f1(cy - 0.6 * u)}" width="${f1(0.1 * u)}" height="${f1(0.18 * u)}" rx="${f1(0.03 * u)}" fill="#1c2c5b" transform="${rot(-30, fx - 0.45 * u, cy - 0.51 * u)}"/>`;
  } else if (hs === 'quiff') {
    s += `<path d="M${f1(fx - 0.42 * u)} ${f1(cy - 0.14 * u)} C${f1(fx - 0.46 * u)} ${f1(cy - 0.7 * u)} ${f1(fx - 0.1 * u)} ${f1(cy - 0.96 * u)} ${f1(fx + 0.26 * u)} ${f1(cy - 0.82 * u)}
      C${f1(fx + 0.46 * u)} ${f1(cy - 0.74 * u)} ${f1(fx + 0.44 * u)} ${f1(cy - 0.52 * u)} ${f1(fx + 0.38 * u)} ${f1(cy - 0.44 * u)} C${f1(fx + 0.2 * u)} ${f1(cy - 0.52 * u)} ${f1(fx - 0.1 * u)} ${f1(cy - 0.5 * u)} ${f1(fx - 0.26 * u)} ${f1(cy - 0.4 * u)} L${f1(fx - 0.3 * u)} ${f1(cy - 0.1 * u)}Z" fill="${P.hair}"/>`;
    s += `<path d="M${f1(fx - 0.1 * u)} ${f1(cy - 0.74 * u)} Q${f1(fx + 0.12 * u)} ${f1(cy - 0.86 * u)} ${f1(fx + 0.3 * u)} ${f1(cy - 0.74 * u)}" stroke="#4a3626" stroke-width="${f1(0.04 * u)}" fill="none"/>`;
  } else if (hs === 'swept') {
    s += `<path d="M${f1(fx - 0.42 * u)} ${f1(cy - 0.1 * u)} C${f1(fx - 0.48 * u)} ${f1(cy - 0.74 * u)} ${f1(fx + 0.2 * u)} ${f1(cy - 0.9 * u)} ${f1(fx + 0.42 * u)} ${f1(cy - 0.5 * u)}
      C${f1(fx + 0.3 * u)} ${f1(cy - 0.5 * u)} ${f1(fx + 0.2 * u)} ${f1(cy - 0.42 * u)} ${f1(fx + 0.1 * u)} ${f1(cy - 0.46 * u)} C${f1(fx - 0.1 * u)} ${f1(cy - 0.5 * u)} ${f1(fx - 0.24 * u)} ${f1(cy - 0.36 * u)} ${f1(fx - 0.28 * u)} ${f1(cy - 0.06 * u)}Z" fill="${P.hair}"/>`;
  } else {                    // crop / short / buzz
    const top = hs === 'buzz' ? 0.72 : 0.8, hl = hs === 'buzz' ? 0.5 : 0.46;
    s += `<path d="M${f1(fx - 0.42 * u)} ${f1(cy - 0.08 * u)} C${f1(fx - 0.46 * u)} ${f1(cy - top * u)} ${f1(fx + 0.3 * u)} ${f1(cy - (top + 0.06) * u)} ${f1(fx + 0.41 * u)} ${f1(cy - 0.4 * u)}
      C${f1(fx + 0.28 * u)} ${f1(cy - hl * u)} ${f1(fx + 0.0 * u)} ${f1(cy - hl * u)} ${f1(fx - 0.2 * u)} ${f1(cy - 0.4 * u)} L${f1(fx - 0.28 * u)} ${f1(cy - 0.06 * u)}Z" fill="${P.hair}" ${hs === 'buzz' ? 'opacity=".92"' : ''}/>`;
  }
  return s;
}
// ---------------------------------------------------------------- the whole figure
// pose: lean, hipN, hipF, kneeN, kneeF, footN, footF, shN, shF, elN, elF, headA, bob (u), mood
function fig(who, p, u = 100) {
  const P = PLAYERS[who]; const L = P.tall || 1; const b = P.build || 1;
  const hipY = -(1.95 + 1.9) * u * L - 0.24 * u + (p.bob || 0) * u;   // feet on y = 0 when the legs are straight
  const hx = 0;
  let s = '';
  const torso = (2.7 * u);
  // far leg + far arm first (darker), then the near leg, the body, the head and the near arm
  const sxF = -0.98 * u * b, sxN = 0.8 * u * b, sy = hipY - torso + 0.32 * u;
  let body = '';
  let legs = leg(P, u, hx - 0.26 * u * b, hipY, p.hipF || 0, p.kneeF || 0, p.footF || 0, true, L);
  legs += leg(P, u, hx + 0.24 * u * b, hipY, p.hipN || 0, p.kneeN || 0, p.footN || 0, false, L);
  // pelvis (shorts)
  legs += `<path d="M${f1(-0.78 * u * b)} ${f1(hipY - 0.35 * u)} L${f1(0.78 * u * b)} ${f1(hipY - 0.35 * u)} L${f1(0.7 * u * b)} ${f1(hipY + 0.36 * u)} L${f1(-0.74 * u * b)} ${f1(hipY + 0.36 * u)}Z" fill="${P.shorts}"/>`;
  legs += `<path d="M${f1(-0.78 * u * b)} ${f1(hipY - 0.35 * u)} L${f1(-0.4 * u * b)} ${f1(hipY - 0.35 * u)} L${f1(-0.42 * u * b)} ${f1(hipY + 0.36 * u)} L${f1(-0.74 * u * b)} ${f1(hipY + 0.36 * u)}Z" fill="${P.shortsS}"/>`;
  // torso (shirt), rotated by lean about the hips
  const tx0 = -0.74 * u * b, tx1 = 0.72 * u * b, ty0 = hipY + 0.12 * u, ty1 = hipY - torso;
  const td = `M${f1(tx0)} ${f1(ty0)} L${f1(tx1)} ${f1(ty0)} C${f1(tx1 + 0.08 * u)} ${f1(ty0 - 1.0 * u)} ${f1(tx1 + 0.3 * u)} ${f1(ty1 + 0.9 * u)} ${f1(tx1 + 0.28 * u)} ${f1(ty1 + 0.4 * u)}
    C${f1(tx1 + 0.24 * u)} ${f1(ty1 + 0.08 * u)} ${f1(tx1 - 0.1 * u)} ${f1(ty1)} ${f1(0.28 * u)} ${f1(ty1 - 0.02 * u)} L${f1(-0.3 * u)} ${f1(ty1 - 0.02 * u)}
    C${f1(tx0 + 0.1 * u)} ${f1(ty1)} ${f1(tx0 - 0.24 * u)} ${f1(ty1 + 0.08 * u)} ${f1(tx0 - 0.28 * u)} ${f1(ty1 + 0.4 * u)} C${f1(tx0 - 0.3 * u)} ${f1(ty1 + 0.9 * u)} ${f1(tx0 - 0.06 * u)} ${f1(ty0 - 1.0 * u)} ${f1(tx0)} ${f1(ty0)}Z`;
  const cid = 'c' + who + Math.floor(Math.random() * 1e9);
  let tor = `<clipPath id="${cid}"><path d="${td}"/></clipPath><path d="${td}" fill="${P.shirt}"/><g clip-path="url(#${cid})">`;
  if (P.stripe) for (let i = -3; i <= 3; i++) tor += `<rect x="${f1(i * 0.5 * u - 0.12 * u)}" y="${f1(ty1 - u)}" width="${f1(0.24 * u)}" height="${f1(torso + 2 * u)}" fill="${P.stripe}"/>`;
  tor += `<path d="M${f1(tx0 - 0.3 * u)} ${f1(ty1 - u)} L${f1(-0.3 * u)} ${f1(ty1 - u)} L${f1(-0.42 * u)} ${f1(ty0 + u)} L${f1(tx0 - 0.3 * u)} ${f1(ty0 + u)}Z" fill="#000" opacity=".14"/>`;
  tor += `<path d="M${f1(-0.5 * u)} ${f1(ty0 - 0.6 * u)} q${f1(0.4 * u)} ${f1(-0.2 * u)} ${f1(0.9 * u)} ${f1(-0.05 * u)}" stroke="#000" stroke-opacity=".08" stroke-width="${f1(0.06 * u)}" fill="none"/>`;
  tor += `</g>`;
  // collar + number + crest
  tor += `<path d="M${f1(-0.34 * u)} ${f1(ty1 - 0.02 * u)} Q${f1(0.0 * u)} ${f1(ty1 + 0.42 * u)} ${f1(0.32 * u)} ${f1(ty1 - 0.02 * u)} L${f1(0.2 * u)} ${f1(ty1 - 0.02 * u)} Q${f1(0.0 * u)} ${f1(ty1 + 0.26 * u)} ${f1(-0.22 * u)} ${f1(ty1 - 0.02 * u)}Z" fill="${P.trim}"/>`;
  tor += `<path d="M${f1(-0.22 * u)} ${f1(ty1 - 0.02 * u)} Q${f1(0.0 * u)} ${f1(ty1 + 0.26 * u)} ${f1(0.2 * u)} ${f1(ty1 - 0.02 * u)}Z" fill="${P.skinS}"/>`;
  tor += `<text x="${f1((P.num.length > 1 ? 0.3 : 0.38) * u)}" y="${f1(ty1 + 1.15 * u)}" font-family="Poppins" font-weight="800" font-size="${f1((P.num.length > 1 ? 0.46 : 0.55) * u)}" fill="${P.numCol}" text-anchor="middle">${P.num}</text>`;
  tor += `<path d="M${f1(-0.6 * u)} ${f1(ty1 + 0.62 * u)} h${f1(0.3 * u)} v${f1(0.26 * u)} q${f1(-0.15 * u)} ${f1(0.18 * u)} ${f1(-0.3 * u)} 0Z" fill="${P.trim}" opacity=".85"/>`;
  // head on the neck
  const ncx = 0.04 * u, ncy = ty1 - 0.62 * u;
  const hd = `<g transform="${rot(-(p.headA || 0), ncx, ty1)}">${head(P, u, ncx, ncy, p.mood)}</g>`;
  const armN = arm(P, u, sxN, sy, p.shN || 0, p.elN || 0, false);
  const front = p.armsFront !== false;
  // the near arm is drawn in front of the torso; arms raised above the head go behind the head
  body = `<g transform="${rot(-(p.lean || 0), 0, hipY)}">` + arm(P, u, sxF, sy, p.shF || 0, p.elF || 0, true) + `</g>`;
  s = body + legs + `<g transform="${rot(-(p.lean || 0), 0, hipY)}">` + tor + hd + (front ? armN : '') + `</g>`;
  if (!front) s = `<g transform="${rot(-(p.lean || 0), 0, hipY)}">` + armN + `</g>` + s;
  return s;
}

// ---------------------------------------------------------------- the animations (t in seconds) -> pose
const S = Math.sin, C = Math.cos, TAU = Math.PI * 2;
const POSES = {
  idle: t => { const w = TAU * t / 3; return { lean: 2 + 1.5 * S(w), hipN: 4 + 2 * S(w), hipF: -5 - 2 * S(w), kneeN: 6 + 4 * Math.max(0, S(w)), kneeF: 4, footN: 4, footF: -6,
    shN: 8 + 4 * S(w + 0.6), elN: 14 + 4 * S(w + 1), shF: -9 - 3 * S(w + 0.6), elF: 14, headA: 2 * S(w * 0.5), bob: 0.03 * S(2 * w) }; },
  ready: t => { const w = TAU * t / 1.6; return { lean: 9, hipN: 18, hipF: -12, kneeN: 26, kneeF: 22, footN: 0, footF: -6, shN: 24 + 6 * S(w), elN: 60, shF: -14 + 6 * S(w), elF: 55, headA: -4, bob: 0.16 + 0.03 * S(2 * w) }; },
  dejected: t => { const w = TAU * t / 4; return { lean: 5, hipN: 3, hipF: -3, kneeN: 4, kneeF: 3, footN: 2, footF: -4, shN: 3 + 1.5 * S(w), elN: 6, shF: -3, elF: 5, headA: -14 + 2 * S(w), bob: 0.02 * S(2 * w), mood: 'down' }; },
  hips: t => { const w = TAU * t / 3; return { lean: 3, hipN: 5, hipF: -6, kneeN: 4, kneeF: 4, footN: 3, footF: -6, shN: 38, elN: -120, shF: -40, elF: 118, headA: -8 + 2 * S(w), bob: 0.02 * S(2 * w), mood: 'down', armsFront: true }; },
  walk: t => { const w = TAU * t / 1.1; const a = S(w); return { lean: 4, hipN: 24 * a, hipF: -24 * a, kneeN: 8 + 28 * Math.max(0, -C(w)) , kneeF: 8 + 28 * Math.max(0, C(w)), footN: 10 * a, footF: -10 * a,
    shN: -18 * a, elN: 18, shF: 18 * a, elF: 18, headA: 1, bob: 0.08 * Math.abs(C(w)) - 0.06 }; },
  run: t => { const w = TAU * t / 0.62; const a = S(w); return { lean: 14, hipN: 46 * a + 8, hipF: -46 * a + 8, kneeN: 20 + 70 * Math.max(0, -C(w)), kneeF: 20 + 70 * Math.max(0, C(w)), footN: 16 * a, footF: -16 * a,
    shN: -42 * a, elN: 85, shF: 42 * a, elF: 85, headA: 3, bob: 0.18 * Math.abs(C(w)) - 0.2, mood: 'shout' }; },
  celebrate: t => { const k = Math.min(1, t / 0.45), e = 1 - Math.pow(1 - k, 3), w = TAU * t / 0.9; return { lean: -4 * e, hipN: 10 * e, hipF: -10 * e, kneeN: 6, kneeF: 6, footN: 6, footF: -6,
    shN: 8 + 150 * e + 6 * S(w) * e, elN: 20 - 30 * e, shF: -8 - 150 * e - 6 * S(w) * e, elF: 20 - 30 * e, headA: 10 * e, bob: 0.02 * S(2 * w), mood: e > 0.5 ? 'shout' : '', armsFront: false }; },
  point: t => { const k = Math.min(1, t / 0.4), e = 1 - Math.pow(1 - k, 3), w = TAU * t / 3; return { lean: 2, hipN: 6, hipF: -6, kneeN: 6, kneeF: 4, footN: 4, footF: -6,
    shN: 8 + 92 * e, elN: 10 - 6 * e, shF: -6 - 3 * S(w), elF: 12, headA: 4 * e, bob: 0.02 * S(2 * w), mood: 'smile' }; },
  swing: t => ({ lean: -8, hipN: 58, hipF: -14, kneeN: 12, kneeF: 22, footN: 20, footF: -8, shN: 55, elN: 30, shF: -65, elF: 25, headA: -10, bob: 0.02, mood: 'shout' }),
  windup: t => ({ lean: 8, hipN: -48, hipF: 8, kneeN: 95, kneeF: 18, footN: -10, footF: -4, shN: 60, elN: 30, shF: -70, elF: 30, headA: -12, bob: 0, mood: 'shout' }),
  stand: t => POSES.idle(0),
};
if (typeof module !== 'undefined') module.exports = { fig, POSES, PLAYERS };
