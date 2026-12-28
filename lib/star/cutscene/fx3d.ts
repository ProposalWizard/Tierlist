/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * EFFECTS — confetti, ticker tape, camera flashes, fireworks, sparks, smoke,
 * rain, dust, a sun flare. Every particle's place is a function of t and a
 * seed (no simulation), so a still at t is always the same still.
 */
import type { FxKind } from "./types";
import { glowTexture } from "../style3d/kit";
import { rng } from "./math";
import type { Quality3d } from "../three3d/quality";

export interface FxActive {
  fx: FxKind; t: number; local: number; w: number; around: [number, number, number]; amount: number; colors?: string[];
  /** Turf: how long it is kicked up for, where the contact is `s` seconds in (and which way it faces), and how far apart its two marks are. */
  /** Turf: multiplies the grass (a wet park is duller than a stadium's lawn). */
  color?: string; dur?: number; at?: (s: number) => { p: [number, number, number]; yaw: number }; width?: number;
}

export function createFx(T: any, root: any, tier: Quality3d, seed: number) {
  const low = tier === "low";
  const disp: any[] = [];
  const glow = glowTexture(T); disp.push(glow);
  const R = rng(seed);

  // confetti / ticker tape: instanced paper bits falling and tumbling
  const CN = low ? 120 : 420;
  const confGeo = new T.PlaneGeometry(0.06, 0.04); disp.push(confGeo);
  const confMat = new T.MeshBasicMaterial({ side: T.DoubleSide, fog: false }); disp.push(confMat);
  const conf = new T.InstancedMesh(confGeo, confMat, CN);
  conf.frustumCulled = false; conf.visible = false; root.add(conf);
  const cs = Array.from({ length: CN }, () => [R.next() * 2 - 1, R.next(), R.next() * 2 - 1, R.next() * 6.28, R.next() * 6.28, 0.6 + R.next() * 0.8]);
  let confColours = "";

  // flashes: little bright sprites popping in the crowd / round the photographers
  const FN = 24;
  const flashes = Array.from({ length: FN }, () => { const s = new T.Sprite(new T.SpriteMaterial({ map: glow, blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false, color: "#ffffff" })); s.visible = false; root.add(s); disp.push(s.material); return s; });
  const fl = Array.from({ length: FN }, () => [R.next() * 2 - 1, R.next(), R.next() * 2 - 1, R.next() * 5]);

  // fireworks: bursts of sprites
  const FW = low ? 3 : 6, FP = 36;
  const fwSprites: any[] = [];
  for (let i = 0; i < FW * FP; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: glow, blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); s.visible = false; root.add(s); fwSprites.push(s); disp.push(s.material); }
  const fwSeed = Array.from({ length: FW }, () => [R.next() * 2 - 1, R.next(), R.next() * 2 - 1, R.next() * 3, R.next()]);

  // smoke / dust: soft big sprites
  const SN = low ? 6 : 14;
  const smokes = Array.from({ length: SN }, () => { const s = new T.Sprite(new T.SpriteMaterial({ map: glow, depthWrite: false, transparent: true, color: "#d8cfc4" })); s.visible = false; root.add(s); disp.push(s.material); return s; });
  const sm = Array.from({ length: SN }, () => [R.next() * 2 - 1, R.next(), R.next() * 2 - 1, R.next() * 6]);

  // rain
  const RN = low ? 500 : 1500;
  const rainPos = new Float32Array(RN * 6);
  const rainGeo = new T.BufferGeometry(); rainGeo.setAttribute("position", new T.BufferAttribute(rainPos, 3)); disp.push(rainGeo);
  const rain = new T.LineSegments(rainGeo, new T.LineBasicMaterial({ color: "#b9c9e6", transparent: true, opacity: 0.4, fog: false }));
  rain.frustumCulled = false; rain.visible = false; root.add(rain); disp.push(rain.material);
  const rs = Array.from({ length: RN }, () => [R.next() * 40 - 20, R.next() * 20, R.next() * 40 - 20]);

  // flare: a big soft glow in the sun's way
  const flare = new T.Sprite(new T.SpriteMaterial({ map: glow, blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false, color: "#ffd9a0" }));
  flare.visible = false; root.add(flare); disp.push(flare.material);

  // turf (goal celebrations): blades and crumbs of earth thrown from a knee or a boot, wet spray, and the two marks
  // a slide leaves; made the first time a scene asks for it
  const makeTurf = () => {
    // every burst throws its own share, whatever else goes on: what already lies on the grass stays as it is
    const PER = low ? 90 : 240, N = PER * 2, SPRAY = low ? 6 : 14;
    const g = new T.BufferGeometry(); // one bent blade, 1 unit long
    g.setAttribute("position", new T.Float32BufferAttribute([-0.09, 0, 0, 0.09, 0, 0, 0.07, 0.55, 0.06, -0.07, 0.55, 0.06, 0, 1, 0.2], 3));
    g.setIndex([0, 1, 2, 0, 2, 3, 3, 2, 4]); g.computeVertexNormals();
    // (a little light of their own: a blade turned from the floodlights went black and read as dirt)
    const mat = new T.MeshLambertMaterial({ side: T.DoubleSide, emissive: "#2c4a1c", emissiveIntensity: 0.9 });
    const blades = new T.InstancedMesh(g, mat, N); blades.frustumCulled = false; blades.castShadow = false; blades.userData.cameraPass = true;
    const s = Array.from({ length: PER }, (_, i) => {
      const earth = R.next() < 0.2;
      const col = new T.Color(earth ? "#5d4128" : ["#5ba23b", "#7cc04e", "#48882f", "#98cf66"][i % 4]).offsetHSL(0, 0, (R.next() - 0.5) * 0.08);
      return { col, u: R.next(), side: i % 2 ? 1 : -1, x: R.next() * 2 - 1, f: R.next(), up: R.next(), out: R.next(), spin: [R.next() * 26 - 13, R.next() * 26 - 13, R.next() * 6.28], len: earth ? 0.013 + 0.018 * R.next() : 0.036 + 0.055 * R.next(), w: earth ? 6 : 1.15 };
    });
    for (let i = 0; i < N; i++) blades.setColorAt(i, s[i % PER].col);
    const who = Array.from({ length: N }, (_, i) => i % PER);
    const mist = Array.from({ length: SPRAY * 2 }, () => { const x = new T.Sprite(new T.SpriteMaterial({ map: glow, depthWrite: false, transparent: true, color: "#d3dec9", fog: true })); x.visible = false; root.add(x); disp.push(x.material); return x; });
    // the marks: a soft-edged strip under each knee, drawn as far as he has slid
    const c = document.createElement("canvas"); c.width = 32; c.height = 128;
    const cx = c.getContext("2d")!, im = cx.createImageData(32, 128);
    for (let y = 0; y < 128; y++) for (let x = 0; x < 32; x++) { const e2 = Math.pow(Math.sin((Math.PI * (x + 0.5)) / 32), 0.8), k = 0.62 + 0.38 * R.next(); im.data.set([255, 255, 255, Math.round(255 * e2 * k)], (y * 32 + x) * 4); }
    cx.putImageData(im, 0, 0);
    const mt = new T.CanvasTexture(c); mt.wrapT = T.RepeatWrapping;
    const mm = new T.MeshLambertMaterial({ map: mt, color: "#33451f", transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 });
    root.add(blades); disp.push(g, mat, mt, mm, { dispose: () => blades.dispose() });
    return { N, PER, SPRAY, blades, s, who, mist, mm, marks: new Map<string, any>() };
  };
  let turf: ReturnType<typeof makeTurf> | null = null;
  const drawTurf = (list: FxActive[], camera: any) => {
    if (!list.length) { if (turf) { turf.blades.visible = false; for (const x of turf.mist) x.visible = false; for (const m of Array.from(turf.marks.values())) m.visible = false; } return; }
    turf ??= makeTurf();
    const U = turf;
    U.blades.visible = true;
    { const c = list[0].color, m = U.blades.material as any; m.color.set(c ?? "#ffffff"); m.emissive.set(c ? "#1b210e" : "#2c4a1c"); }
    for (const x of U.mist) x.visible = false;
    for (const m of Array.from(U.marks.values())) m.visible = false;
    let i0 = 0, m0 = 0;
    list.forEach((a, li) => {
      const at = a.at!, dur = a.dur ?? 0.1, half = (a.width ?? 0.26) / 2;
      const n = Math.min(U.N - i0, Math.floor(U.PER * Math.min(1, a.amount)));
      const P0 = at(0).p, P1 = at(dur).p, travels = Math.hypot(P1[0] - P0[0], P1[2] - P0[2]) > 0.8;
      const own = Math.abs(Math.round(P0[0] * 977 + P0[2] * 613));   // its own handful out of the bag
      for (let j = 0; j < n; j++) {
        const i = i0 + j, r = (j + own) % U.PER, s = U.s[r];
        if (U.who[i] !== r) { U.who[i] = r; U.blades.setColorAt(i, s.col); U.blades.instanceColor.needsUpdate = true; }
        // a third in the first touch, the rest along the slide, thinning as he slows
        const te = !travels || s.f < 0.34 ? s.u * 0.07 : dur * (1 - Math.sqrt(1 - s.u * 0.92));
        const age = a.local - te;
        if (age < 0) { m4.makeScale(0, 0, 0); U.blades.setMatrixAt(i, m4); continue; }
        const A = at(te), B = at(te + 0.02);
        const vx = (B.p[0] - A.p[0]) / 0.02, vz = (B.p[2] - A.p[2]) / 0.02, c = Math.cos(A.yaw), sn = Math.sin(A.yaw);
        const hard = te < 0.08 ? 1 : 0.62, sideV = s.side * (0.25 + 1.5 * s.out) * hard;
        const fwd = (te < 0.08 ? 0.62 : 0.35) + 0.6 * s.out;   // (the first touch throws some ahead of him: seen from the front on the beat)
        const up = (0.7 + 2.4 * s.up * s.up) * hard * (0.8 + 0.4 * a.amount);
        const x0 = A.p[0] + s.side * half * c + s.x * 0.05 * c, z0 = A.p[2] - s.side * half * sn - s.x * 0.05 * sn;
        const ux = vx * fwd + sideV * c, uz = vz * fwd - sideV * sn;
        // up, over and down to the grass (a light blade loses its speed to the air)
        const drag = s.w > 2 ? 0.8 : 2.2, k = (1 - Math.exp(-drag * age)) / drag;
        let y = 0.03 + up * k - 4.9 * age * age * (s.w > 2 ? 1 : 0.62);
        let tt = age, kk = k, lie = 0;
        if (y < 0.012) { // landed: it stays where it fell, and lies down
          tt = 2 * up / (9.8 * (s.w > 2 ? 1 : 0.62)); tt = Math.min(tt, age); kk = (1 - Math.exp(-drag * tt)) / drag; y = 0.012; lie = Math.min(1, (age - tt) / 0.09);
        }
        p.set(x0 + ux * kk, y, z0 + uz * kk);
        e.set(s.spin[0] * tt + s.spin[2], s.spin[1] * tt, s.spin[2]); q.setFromEuler(e);
        if (lie > 0) { e.set(1.42, s.spin[2] * 5, 0, "YXZ"); q2.setFromEuler(e); e.order = "XYZ"; q.slerp(q2, lie * (2 - lie)); }
        sc.set(s.len * s.w, s.len, s.len * (s.w > 2 ? 4 : 1)); m4.compose(p, q, sc); U.blades.setMatrixAt(i, m4);
      }
      sc.setScalar(1);
      // wet spray, thrown low to both sides: a splash at the first touch, then a thinner trail while he is quick
      for (let j = 0; j < U.SPRAY && m0 < U.mist.length; j++) {
        const s = U.s[(j * 7 + own) % U.PER], life = 0.42, per = travels ? dur * 0.75 : 0.08;
        const first = !travels || j < U.SPRAY / 2, te = !travels ? (j / U.SPRAY) * per : first ? (j / U.SPRAY) * 0.12 : ((2 * j) / U.SPRAY - 1) * per + 0.08, age = a.local - te;
        if (age < 0 || age > life) continue;
        const A = at(te), B = at(te + 0.02), c = Math.cos(A.yaw), sn = Math.sin(A.yaw), k = age / life;
        const vx = (B.p[0] - A.p[0]) / 0.02, vz = (B.p[2] - A.p[2]) / 0.02, sideV = s.side * (0.6 + 1.1 * s.out);
        const x = U.mist[m0++]; x.visible = true;
        x.position.set(A.p[0] + s.side * half * c + (vx * 0.55 + sideV * c) * age, 0.05 + 0.4 * k * (0.5 + s.up), A.p[2] - s.side * half * sn + (vz * 0.55 - sideV * sn) * age);
        // (a hand's width behind what threw it, or it lies over the boot; and it grows out of nothing, or it starts as a ball)
        p.copy(x.position).sub(camera.position); p.y = 0; x.position.addScaledVector(p.normalize(), 0.14);
        const w = 0.24 + 0.55 * k; x.scale.set(w, w * (0.5 + 0.3 * k), 1);
        x.material.opacity = (travels ? (first ? 0.42 : 0.5) : 0.34) * a.amount * Math.min(1, k / 0.2) * (1 - k) * (1 - 0.6 * te / Math.max(per, 0.01));
      }
      // the two marks on the grass, as far as he has gone
      if (travels) {
        const key = `${li}|${P0.map((v) => v.toFixed(2)).join()}`;
        let m = U.marks.get(key);
        const S = 48;
        if (!m) {
          const pos: number[] = [], uv: number[] = [], idx: number[] = [], w = 0.075;
          for (const sd of [-1, 1]) for (let i = 0; i <= S; i++) {
            const A = at((dur * i) / S), c = Math.cos(A.yaw), sn = Math.sin(A.yaw), b = pos.length / 3;
            for (const e2 of [-1, 1]) { const o2 = sd * half + e2 * w; pos.push(A.p[0] + o2 * c, 0.0045, A.p[2] - o2 * sn); uv.push(e2 < 0 ? 0 : 1, (i / S) * 7); }
            if (i < S) idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
          }
          const g = new T.BufferGeometry();
          g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
          g.setAttribute("normal", new T.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(idx);
          const g2 = g.clone(); disp.push(g, g2);
          const one = new T.Group(); one.userData.cameraPass = true;
          const a1 = new T.Mesh(g, U.mm), a2 = new T.Mesh(g2, U.mm); a1.receiveShadow = a2.receiveShadow = true; a1.frustumCulled = a2.frustumCulled = false; a1.renderOrder = a2.renderOrder = 1;
          one.add(a1, a2); root.add(one); U.marks.set(key, one); m = one;
        }
        m.visible = true;
        const seg = Math.max(0, Math.min(S, Math.floor((a.local / dur) * S)));
        m.children[0].geometry.setDrawRange(0, seg * 6); m.children[1].geometry.setDrawRange(S * 6, seg * 6);
      }
      i0 += n;
    });
    U.blades.count = i0;
    U.blades.instanceMatrix.needsUpdate = true;
  };

  const m4 = new T.Matrix4(), q = new T.Quaternion(), q2 = new T.Quaternion(), e = new T.Euler(), sc = new T.Vector3(1, 1, 1), p = new T.Vector3();

  return {
    /** Draw these effects at t. Returns how much the flashes light the scene (0..1). */
    update(list: FxActive[], camera: any, sunDir: [number, number, number]): { flash: number } {
      conf.visible = false; rain.visible = false; flare.visible = false;
      for (const s of flashes) s.visible = false;
      for (const s of fwSprites) s.visible = false;
      for (const s of smokes) s.visible = false;
      let flash = 0;
      drawTurf(list.filter((a) => a.fx === "turf" && a.at), camera);
      for (const a of list) {
        const [ax, ay, az] = a.around;
        if (a.fx === "confetti" || a.fx === "ticker-tape" || a.fx === "streamers") {
          conf.visible = true;
          const cols = a.colors ?? ["#e63946", "#ffffff", "#f4c542", "#d62828"];
          const key = cols.join();
          if (key !== confColours) { for (let i = 0; i < CN; i++) conf.setColorAt(i, new T.Color(cols[i % cols.length])); conf.instanceColor.needsUpdate = true; confColours = key; }
          const n = Math.floor(CN * Math.min(1, a.amount) * a.w);
          const H = 7, W = a.fx === "ticker-tape" ? 9 : 5;
          for (let i = 0; i < CN; i++) {
            const c = cs[i];
            if (i >= n) { m4.makeScale(0, 0, 0); conf.setMatrixAt(i, m4); continue; }
            const fall = (a.local * 0.85 * c[5] + c[1] * H) % H;
            const y = ay + H - fall;
            p.set(ax + c[0] * W + Math.sin(a.local * 1.3 + c[3]) * 0.35, y, az + c[2] * W + Math.cos(a.local * 1.1 + c[4]) * 0.3);
            e.set(a.local * 3 * c[5] + c[3], a.local * 2 + c[4], 0); q.setFromEuler(e);
            sc.setScalar(a.fx === "ticker-tape" ? 1.6 : 1);
            m4.compose(p, q, sc); conf.setMatrixAt(i, m4);
          }
          sc.setScalar(1);
          conf.instanceMatrix.needsUpdate = true;
        } else if (a.fx === "camera-flashes") {
          // each flash pops for 0.09 s at its own times
          for (let i = 0; i < FN; i++) {
            const f = fl[i];
            const period = 0.9 + f[3] * 0.5;
            const ph = (a.local + f[3] * 1.7) % period;
            if (ph < 0.09 && R && a.w > 0.2) {
              const s = flashes[i];
              s.visible = true;
              s.position.set(ax + f[0] * 2.2, ay + 0.2 + f[1] * 1.2, az + f[2] * 0.6);
              const k = (1 - ph / 0.09) * 0.55 * a.amount;
              s.scale.set(k, k, 1);
              flash = Math.max(flash, (1 - ph / 0.09) * 0.35 * a.w * a.amount);
            }
          }
        } else if (a.fx === "fireworks") {
          for (let b = 0; b < FW; b++) {
            const f = fwSeed[b];
            const life = 1.6, ph = (a.local + f[3]) % 2.4;
            if (ph > life) continue;
            const k = ph / life;
            const cx = ax + f[0] * 30, cy = ay + 22 + f[1] * 10, cz = az + f[2] * 10 - 25;
            const col = new T.Color().setHSL(f[4], 0.9, 0.62);
            for (let j = 0; j < FP; j++) {
              const s = fwSprites[b * FP + j];
              const th = (j / FP) * Math.PI * 2, ph2 = ((j * 7) % FP) / FP * Math.PI - Math.PI / 2;
              const r = 6 * (1 - (1 - k) * (1 - k));
              s.visible = true;
              s.position.set(cx + Math.cos(th) * Math.cos(ph2) * r, cy + Math.sin(ph2) * r - k * k * 3, cz + Math.sin(th) * Math.cos(ph2) * r);
              s.material.color.copy(col); s.material.opacity = (1 - k) * a.w;
              s.scale.setScalar(0.9);
            }
          }
        } else if (a.fx === "smoke" || a.fx === "dust") {
          for (let i = 0; i < SN; i++) {
            const f = sm[i], s = smokes[i];
            s.visible = true;
            const rise = (a.local * 0.25 + f[3]) % 3;
            s.position.set(ax + f[0] * 4 + rise * 0.3, ay + f[1] * 1.5 + rise * 0.5, az + f[2] * 3);
            const k = (a.fx === "dust" ? 1.2 : 3) * (0.6 + rise * 0.3);
            s.scale.set(k, k, 1);
            s.material.color.set(a.fx === "dust" ? "#e8d2b0" : "#cfc6bc");
            s.material.opacity = 0.18 * a.w * a.amount * (1 - rise / 3);
          }
        } else if (a.fx === "rain") {
          rain.visible = true;
          const cx = camera.position.x, cz = camera.position.z;
          for (let i = 0; i < RN; i++) {
            const r = rs[i];
            const y = ((r[1] - a.local * 20) % 20 + 20) % 20;
            const x = cx + r[0], z = cz + r[2];
            rainPos.set([x, y, z, x + 0.1, y + 0.8, z + 0.04], i * 6);
          }
          rainGeo.attributes.position.needsUpdate = true;
        } else if (a.fx === "flare") {
          flare.visible = true;
          const d = new T.Vector3(...sunDir).normalize().multiplyScalar(60);
          flare.position.copy(camera.position).add(d);
          flare.scale.set(30 * a.amount, 30 * a.amount, 1);
          flare.material.opacity = 0.55 * a.w;
        } else if (a.fx === "sparks") {
          for (let i = 0; i < FN; i++) {
            const f = fl[i], s = flashes[i];
            const ph = (a.local * 1.5 + f[3]) % 1;
            s.visible = true;
            s.position.set(ax + f[0] * 0.6 * ph * 3, ay + f[1] * ph * 2 - ph * ph, az + f[2] * 0.6 * ph * 3);
            s.material.color.set(a.colors?.[0] ?? "#ffd27a");
            const k = 0.12 * (1 - ph) * a.w; s.scale.set(k, k, 1);
          }
        }
      }
      return { flash };
    },
    dispose() {
      for (const d of disp) d.dispose?.(); root.remove(conf, rain, flare, ...flashes, ...fwSprites, ...smokes);
      if (turf) root.remove(turf.blades, ...turf.mist, ...Array.from(turf.marks.values()));
    },
  };
}
