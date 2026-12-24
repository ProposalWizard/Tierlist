/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * MOVES PAGE — draws one moment track (moves/generate.mts) in look H, the game's own 3D football world
 * (lib/star/play3d/scene.ts people and clips + lib/star/style3d/real/play3dH.ts stadium), frame by frame.
 *
 * The game's scene picks a clip per man from what its World says he is doing. A moment needs more than that
 * (a named clip at a named time: a bicycle kick, a red card, a hug), so this page is the glue: the World is never
 * simulated; before every draw each man's pose is set straight from the track (clip, clip time, an optional
 * blend from the clip before, his root in 3D and his turn). No game file is changed.
 *
 *   window.__track = <track json>   then   await window.__moves.boot()   then   await window.__moves.frame(i)
 *   ?measure=1: no track; window.__moves.measure() returns every clip's joints over time (moves/clipdb.mjs)
 */
import { createPlay3DScene } from "@/lib/star/play3d/scene";
import { play3dH } from "@/lib/star/style3d/real/play3dH";
import { World } from "@/lib/star/play3d/world";
import { makePlayer } from "@/lib/star/play3d/player";
import { addClips } from "@/lib/star/three3d/footballAnims";
import { dressPerson3d } from "@/lib/star/people3d";
import { likenessLook } from "@/lib/star/people/likeness";
import { withMeshopt } from "@/lib/star/three3d/meshopt";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { numberTexture } from "@/lib/star/style3d/gameplay";

const CX = 34;
const W = window as any;
const stage = () => document.getElementById("stage")!;
const yawOf = (facing: number) => Math.PI / 2 - facing;
/** pitch metres (x across, y out from the goal at y = 0, z up) → three (X = x − CX, Y up, Z = y) */
const P3 = (p: number[]) => [p[0] - CX, p[2], p[1]];

/** A point (three coords) on screen (-1..1, y up) through a camera { pos, at, fov } (director.mjs project). */
function projectCam(cam: any, p: number[], aspect: number) {
  const [px, py, pz] = cam.pos, [ax, ay, az] = cam.at;
  let f = [ax - px, ay - py, az - pz]; const fl = Math.hypot(f[0], f[1], f[2]); f = f.map((v) => v / fl);
  let r = [-f[2], 0, f[0]]; const rl = Math.hypot(r[0], r[2]) || 1; r = r.map((v) => v / rl);
  const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  const d = [p[0] - px, p[1] - py, p[2] - pz];
  const z = d[0] * f[0] + d[1] * f[1] + d[2] * f[2];
  if (z < 0.3) return null;
  const th = Math.tan((cam.fov * Math.PI) / 360);
  return { x: (d[0] * r[0] + d[1] * r[1] + d[2] * r[2]) / z / (th * aspect), y: (d[0] * u[0] + d[1] * u[1] + d[2] * u[2]) / z / th };
}

const JOINTS = ["Hips", "Spine02", "Head", "LeftUpLeg", "RightUpLeg", "LeftLeg", "RightLeg", "LeftFoot", "RightFoot", "LeftToeBase", "RightToeBase",
  "LeftArm", "RightArm", "LeftForeArm", "RightForeArm", "LeftHand", "RightHand"];

async function build(track: any) {
  const skills = { overall: 80, pace: 80, power: 80, technique: 80 };
  const men: any[] = track.men;
  const f0 = track.frames[0];
  const at0 = new Map<string, any>(f0.men.map((m: any) => [m.id, m]));
  const players = men.map((m) => {
    const s = at0.get(m.id) ?? { x: 34, y: 50 };
    return makePlayer({ id: m.pid ?? m.id, x: s.x, y: s.y, skills, team: m.team === "ref" || m.team === "staff" ? 2 : m.team === "def" ? 1 : 0, keeper: !!m.keeper, name: m.name });
  });
  const world = new World({ seed: 1, players, rules: { id: "moves", finished: () => false } as any });
  (world as any).advance = () => { /* the track says everything */ };
  const people: Record<string, any> = {};
  // the likeness hook: a man with data/likeness.json words gets the game's own look for them (lib/star/people/likeness.ts:
  // head, modelled hair, beard, skin), worked out in the scene; without them, the plain look lib.mjs gave him
  men.forEach((m, i) => { people[players[i].id] = { skin: m.look.skin, hair: m.look.hair, hairStyle: "short", kit: m.kit, likeness: m.look.likeness ?? undefined }; });
  // the vivid look (Harry, 17 Dec 2026: "colours are dull"): lib/star/style3d/real look.ts `vivid`, on for the video
  const h = await play3dH(world, { tod: track.tod ?? "night", vivid: track.vivid !== false, colours: { home: track.crowd ?? track.kits?.att?.shirt ?? "#ffffff", home2: track.kits?.att?.shorts ?? "#111111", away: track.crowdAway ?? track.kits?.def?.shirt ?? "#1d4ed8" } as any, focus: { x: 0, z: 30 } });
  const loader: any = new GLTFLoader();
  await withMeshopt(loader);
  const extra: any = track.extraClips ? await new Promise((res, rej) => loader.load(track.extraClips, res, undefined, rej)).catch((e) => { console.error("extra clips", e); return null; }) : null;

  for (const fr of track.frames) fr.byId = Object.fromEntries(fr.men.map((m: any) => [m.id, m]));
  let cur: any = f0;
  let built: any = null;
  const byPid = new Map<string, any>();
  // ── the broadcast dressing (Harry's notes, 17 Dec 2026) ──
  let deco: any = null;
  const setupDeco = () => {
    const T = built.THREE;
    // 3: the net, see-through on the cameras behind or inside it (director.mjs NET_SEE: cam.net)
    const nets: any[] = [];
    built.scene.traverse((x: any) => { if (x.name === "h-goal") x.traverse((y: any) => { const m = y.material; if (y.isMesh && m && m.transparent && m.alphaMap && !nets.includes(m)) nets.push(m); }); });
    const netBase = nets.map((m) => ({ m, o: m.opacity, e: m.emissiveIntensity }));
    // 4: the ball brighter (its own pattern lit from inside, never bigger: RUL-3D-006), a soft glow, a trail on strikes
    built.ball?.traverse?.((x: any) => {
      if (!x.isMesh) return;
      for (const m of [x.material].flat()) if (m && m.emissive) { m.emissive.setRGB(1, 1, 1); if (m.map && !m.emissiveMap) m.emissiveMap = m.map; m.emissiveIntensity = track.ballGlow === false ? m.emissiveIntensity : 0.42; m.needsUpdate = true; }
    });
    const c = document.createElement("canvas"); c.width = c.height = 64;
    const g = c.getContext("2d")!, gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,255,240,1)"); gr.addColorStop(0.35, "rgba(255,250,220,0.45)"); gr.addColorStop(1, "rgba(255,250,220,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const tex = new T.CanvasTexture(c);
    const spr = (o: number) => { const sp = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: o })); sp.renderOrder = 5; built.scene.add(sp); return sp; };
    const glow = spr(0.3);
    const trail = Array.from({ length: 9 }, () => spr(0));
    // 7: the VAR screen by the touchline (track.props, kind "monitor")
    for (const pr of track.props ?? []) {
      if (pr.kind !== "monitor") continue;
      const grp = new T.Group();
      const pole = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 1.15, 8), new T.MeshStandardMaterial({ color: "#2b2f36", roughness: 0.6 }));
      pole.position.y = 0.575; grp.add(pole);
      const box = new T.Mesh(new T.BoxGeometry(0.06, 0.52, 0.86), new T.MeshStandardMaterial({ color: "#16181d", roughness: 0.5 }));
      box.position.y = 1.38; grp.add(box);
      const sc = document.createElement("canvas"); sc.width = 256; sc.height = 160;
      const sg = sc.getContext("2d")!;
      sg.fillStyle = "#0b3d1f"; sg.fillRect(0, 0, 256, 160); sg.strokeStyle = "rgba(255,255,255,0.7)"; sg.lineWidth = 2; sg.strokeRect(14, 14, 228, 132); sg.beginPath(); sg.moveTo(128, 14); sg.lineTo(128, 146); sg.stroke();
      sg.fillStyle = "#38bdf8"; sg.font = "bold 30px sans-serif"; sg.fillText("VAR", 98, 92);
      const scr = new T.Mesh(new T.PlaneGeometry(0.8, 0.46), new T.MeshBasicMaterial({ map: new T.CanvasTexture(sc) }));
      scr.position.set(0.035, 1.38, 0); scr.rotation.y = Math.PI / 2; grp.add(scr);
      grp.position.set(pr.x - CX, 0, pr.y);
      built.scene.add(grp);
    }
    // 8: the name tag over the man on the ball (DOM, above his head, never over it)
    const tag = document.createElement("div");
    tag.style.cssText = "position:absolute;left:0;top:0;transform:translate(-50%,-100%);display:none;pointer-events:none;font:700 15px/1 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#fff;white-space:nowrap;z-index:5";
    tag.innerHTML = '<div style="display:flex;align-items:stretch;background:rgba(10,14,22,0.78);border-radius:3px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,0.4)"><span data-k="bar" style="width:5px"></span><span data-k="num" style="padding:4px 5px 4px 6px;color:#e5e7eb;font-weight:800"></span><span data-k="name" style="padding:4px 7px 4px 2px;letter-spacing:0.4px"></span></div><div style="width:0;height:0;margin:0 auto;border-left:5px solid transparent;border-right:5px solid transparent;border-top:5px solid rgba(10,14,22,0.78)"></div>';
    stage().style.position = "relative";
    stage().appendChild(tag);
    // 7: the VAR caption (top left) and the decision (a banner)
    const varBox = document.createElement("div");
    varBox.style.cssText = "position:absolute;left:24px;top:64px;display:none;pointer-events:none;font:800 18px/1.15 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#fff;z-index:6";
    stage().appendChild(varBox);
    const meta = new Map<string, any>(men.map((m: any) => [m.id, m]));
    deco = { nets: netBase, glow, trail, tag, varBox, meta, lastTag: null as any, lastTagT: -9 };
  };
  const decorate = (fr: any, camera: any) => {
    if (!deco) { if (!h.ready()) return; setupDeco(); }
    const net = fr.cam3?.net;
    for (const n of deco.nets) { n.m.opacity = net != null ? net : n.o; n.m.emissiveIntensity = net != null ? n.e * net : n.e; }
    const b = fr.ball, sp = Math.hypot(b.vx ?? 0, b.vy ?? 0, b.vz ?? 0), strike = Math.min(1, Math.max(0, (sp - 10) / 14));
    const on = track.ballGlow !== false;
    deco.glow.visible = on;
    deco.glow.position.set(b.x - CX, b.z, b.y);
    deco.glow.scale.setScalar(0.62 + 0.25 * strike);
    deco.glow.material.opacity = 0.28 + 0.3 * strike;
    const tr: number[][] = fr.trail ?? [];
    deco.trail.forEach((s: any, k: number) => {
      const p = tr[k];
      s.visible = on && !!p && strike > 0.05;
      if (!s.visible) return;
      s.position.set(p[0] - CX, p[2], p[1]);
      s.scale.setScalar(0.42 * (1 - k / 11));
      s.material.opacity = 0.32 * strike * (1 - k / 10);
    });
    // the name tag
    const tg = fr.tag && track.nameTag !== false && !/[?&]tag=0/.test(location.search) ? deco.meta.get(fr.tag) : null;
    const st = tg && fr.byId[tg.id];
    if (st && fr.cam3) {
      // projected with the director's own camera (pos, at, fov), as its caption check does
      const W = stage().clientWidth, H = stage().clientHeight;
      const v = projectCam(fr.cam3, [st.x - CX, 2.2, st.y], W / H);
      if (v && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1) {
        // anchored 2.2 m up (his head tops out ~1.9 m), plus 6 px: the tag sits above him, never on his head
        deco.tag.style.left = `${((v.x + 1) / 2) * W}px`;
        deco.tag.style.top = `${((1 - v.y) / 2) * H - 6}px`;
        (deco.tag.querySelector("[data-k=bar]") as HTMLElement).style.background = `linear-gradient(${tg.kit?.shirt ?? "#fff"} 60%, ${tg.kit?.trim ?? "#000"} 60%)`;
        (deco.tag.querySelector("[data-k=num]") as HTMLElement).textContent = tg.number != null ? String(tg.number) : "";
        (deco.tag.querySelector("[data-k=name]") as HTMLElement).textContent = (tg.shirtName ?? tg.name ?? "").toUpperCase();
        deco.tag.style.display = "block";
      } else deco.tag.style.display = "none";
    } else deco.tag.style.display = "none";
    // the VAR caption
    const V = track.meta?.var, seg = String(fr.label ?? "").split(" ")[0];
    if (V && seg.startsWith("var") && fr.t >= V.check - 0.3) {
      const decided = fr.t >= V.decision;
      const res = V.result === "no_goal" ? "NO GOAL" : "GOAL STANDS";
      deco.varBox.style.display = "block";
      deco.varBox.innerHTML = decided
        ? `<div style="display:inline-block;background:${V.result === "no_goal" ? "#dc2626" : "#16a34a"};padding:10px 16px;border-radius:4px;font-size:26px;letter-spacing:1px">VAR DECISION: ${res}</div>`
        : `<div style="display:inline-flex;align-items:center;gap:10px;background:rgba(10,14,22,0.85);padding:9px 14px;border-radius:4px;border-left:5px solid #38bdf8"><span style="color:#38bdf8">VAR</span><span>${fr.t >= V.review ? "ON-FIELD REVIEW" : "CHECKING: GOAL"}</span><span style="font-weight:600;color:#cbd5e1;font-size:15px">${V.reason ?? ""}</span></div>`;
    } else deco.varBox.style.display = "none";
  };
  // ── the lens guard (fix round, 17 Dec 2026): on every camera, every frame, nothing blocks the lens ──
  // A man (not the shot's subject, cam.who) whose body comes within 1.2 m of the lens, or stands in front of
  // what the camera looks at and covers more than 15% of the frame (or covers that much within 2 m), is hidden for that frame; the subject only
  // when closer than 0.45 m; the man who is the camera (cam.hide: the referee on the ref cam) always. A goal
  // post or bar within 1 m of the lens is hidden for that frame (the GoPro in the top corner).
  const GUARD = ["Head", "Spine02", "Hips", "LeftHand", "RightHand", "LeftForeArm", "RightForeArm", "LeftArm", "RightArm", "LeftFoot", "RightFoot", "LeftLeg", "RightLeg", "LeftUpLeg", "RightUpLeg"];
  let goalParts: any[] | null = null;
  const W2 = W as any;
  W2.__guardStats = W2.__guardStats ?? [];
  const guard = (fr: any) => {
    const cam = fr.cam3;
    if (!cam || !built) return;
    const T = built.THREE, v = new T.Vector3(), cp = new T.Vector3(cam.pos[0], cam.pos[1], cam.pos[2]);
    const aspect = stage().clientWidth / Math.max(1, stage().clientHeight);
    const subj: string[] = cam.who == null ? [] : [cam.who].flat();
    const atD = Math.hypot(cam.at[0] - cam.pos[0], cam.at[1] - cam.pos[1], cam.at[2] - cam.pos[2]);
    const st: any = { i: fr.i, label: fr.label, hidden: [], posts: 0, worst: 0, subjH: null };
    for (const b of built.bodies) {
      const m = byPid.get(b.who.id), p = b.p;
      if (!m || !p.root.visible) continue;
      if (cam.hide === m.id) { p.root.visible = false; st.hidden.push(`${m.id}:camera`); continue; }
      p.root.updateMatrixWorld(true);
      let near = 1e9, x0 = 9, x1 = -9, y0 = 9, y1 = -9, n = 0, hipD = 1e9;
      for (const name of GUARD) {
        const bn = p.bones?.[name]; if (!bn) continue;
        bn.getWorldPosition(v);
        const d = v.distanceTo(cp); near = Math.min(near, d); if (name === "Hips") hipD = d;
        const q = projectCam(cam, [v.x, v.y, v.z], aspect);
        if (q) { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); n++; }
      }
      const cl = (a: number) => Math.max(-1, Math.min(1, a));
      // (padded by its own on-screen size, then cut to the screen: a man off to the side covers nothing)
      const pw = (cl(x1) - cl(x0)) * 0.15, ph = (cl(y1) - cl(y0)) * 0.12;
      const area = n && x1 > -1 && x0 < 1 && y1 > -1 && y0 < 1 ? (Math.max(0, cl(x1 + pw) - cl(x0 - pw)) * Math.max(0, cl(y1 + ph) - cl(y0 - ph))) / 4 : 0;
      const isSubj = subj.includes(m.id);
      if (isSubj) st.subjH = +((Math.max(0, cl(y1) - cl(y0))) / 2).toFixed(3);
      const block = isSubj ? near < 0.45 : near < 1.2 || (area > 0.15 && (hipD < atD - 0.5 || near < 2.0));
      if (block) { p.root.visible = false; st.hidden.push(`${m.id}:${near < 1.2 ? "near" : "cover"}`); }
      else if (!isSubj && area > st.worst) { st.worst = area; st.worstId = `${m.id} near ${near.toFixed(1)} hip ${hipD.toFixed(1)} at ${atD.toFixed(1)} n ${n} box ${x0.toFixed(1)},${x1.toFixed(1)},${y0.toFixed(1)},${y1.toFixed(1)}`; }
    }
    if (!goalParts) {
      goalParts = [];
      built.scene.traverse((x: any) => { if (x.name === "h-goal") { x.updateMatrixWorld(true); x.traverse((y: any) => { if (y.isMesh && !(y.material?.transparent)) goalParts!.push({ mesh: y, box: new T.Box3().setFromObject(y) }); }); } });
    }
    for (const g of goalParts) { const hide = g.box.distanceToPoint(cp) < 1.0; g.mesh.visible = !hide; if (hide) st.posts++; }
    st.worst = +st.worst.toFixed(3);
    st.goalParts = goalParts.length; st.goalNear = +Math.min(99, ...goalParts.map((g) => g.box.distanceToPoint(cp))).toFixed(2);
    W2.__guardStats.push(st);
  };
  /** Put every man exactly where the track says, playing exactly what it says. */
  const pose = (camera?: any) => {
    if (!built) return;
    const fr = cur;
    decorate(fr, camera);
    for (const b of built.bodies) {
      const m = byPid.get(b.who.id);
      if (!m) continue;
      const s = fr.byId[m.id];
      const p = b.p;
      if (!s) { p.root.visible = false; continue; }
      p.root.visible = true;
      for (const k in p.actions) { const a = p.actions[k]; a.stopFading(); a.stopWarping(); a.setEffectiveWeight(0); }
      const put = (clip: string, t: number, w: number) => {
        const a = p.actions[clip] ?? p.actions.idle;
        if (!a) return;
        a.enabled = true; a.paused = false; a.setEffectiveTimeScale(1); a.setEffectiveWeight(w);
        const d = a.getClip().duration;
        a.time = Math.max(0, Math.min(d - 1e-4, t));
      };
      const bw = s.blend ? Math.max(0, Math.min(1, s.blend.w)) : 0;
      put(s.clip, s.clipT, 1 - bw);
      if (s.blend && bw > 0) put(s.blend.clip, s.blend.clipT, bw);
      p.mixer.update(0);
      const r = P3([s.rx ?? s.x, s.ry ?? s.y, s.rz ?? 0]);
      p.root.position.set(r[0], r[1], r[2]);
      p.root.rotation.set(0, yawOf(s.facing), 0);
      const sx = Math.abs(p.root.scale.x) || 1;
      p.root.scale.x = s.mirror ? -sx : sx;
      shirtReads(p, !!s.mirror);
      // the referee's card, in his raised hand while the track says so
      if (s.card || p.__card) {
        if (!p.__card) {
          const T = built.THREE;
          const hand = p.root.getObjectByName("RightHand") ?? p.root.getObjectByName("mixamorigRightHand");
          const mesh = new T.Mesh(new T.BoxGeometry(0.075, 0.105, 0.004), new T.MeshBasicMaterial({ color: 0xe11d2a }));
          const ws = new T.Vector3(); hand?.getWorldScale(ws);
          mesh.scale.setScalar(1 / Math.max(1e-3, ws.y || 1));
          mesh.position.set(0, 0.11 / Math.max(1e-3, ws.y || 1), 0.02 / Math.max(1e-3, ws.y || 1));
          (hand ?? p.root).add(mesh);
          p.__card = mesh;
        }
        p.__card.visible = !!s.card;
        if (s.card === "yellow") p.__card.material.color.set(0xf5d90a); else p.__card.material.color.set(0xe11d2a);
      }
    }
    guard(fr);
  };
  // the back of the shirt (Harry, 17 Dec 2026: "name + number on back of kits"): his number and surname, in the
  // kit's trim (people3d's own Style A name-over-number; the numbers are the game's, style3d/gameplay.ts)
  // A mirrored clip (a left-footed finish is the right-footed clip with root scale.x = -1) mirrors the shader's
  // rest-space lettering too: "PIRES 11" read backwards (17 Dec 2026). While a body is mirrored it wears
  // left-right flipped copies of its number and name, so they read the right way round, back and front.
  const flipped = new Map<any, any>(), flips = new Set<any>();
  const flipOf = (t: any) => {
    const img = t?.image;
    if (!built || !(img instanceof HTMLCanvasElement || img instanceof HTMLImageElement || img instanceof ImageBitmap)) return t; // a blank DataTexture: nothing to flip
    if (!flipped.has(t)) {
      const c = document.createElement("canvas");
      c.width = img.width; c.height = img.height;
      const g = c.getContext("2d")!; g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(img, 0, 0);
      const f = new built.THREE.CanvasTexture(c);
      f.colorSpace = t.colorSpace; f.anisotropy = t.anisotropy; f.flipY = t.flipY;
      flipped.set(t, f); flips.add(f);
    }
    return flipped.get(t);
  };
  const shirtReads = (p: any, mirror: boolean) => {
    const u = p.u;
    if (!u) return;
    for (const [k, on] of [["uNum", "uNumOn"], ["uName", "uNameOn"]]) {
      if (!u[k] || !(u[on]?.value > 0.5)) continue;                // not worn: leave it
      const v = u[k].value;
      if (!flips.has(v)) (p.__plain ??= {})[k] = v;          // a fresh dress (look H re-dresses) is the plain one
      const plain = p.__plain?.[k] ?? v;
      const want = mirror ? flipOf(plain) : plain;
      if (u[k].value !== want) u[k].value = want;
    }
  };
  const numTex = new Map<number, any>();
  const backOf = (m: any) => {
    if (m.number == null || track.shirtNames === false || !built) return { number: null, name: null };
    if (!numTex.has(m.number)) numTex.set(m.number, numberTexture(built.THREE, m.number));
    return { number: numTex.get(m.number), name: m.shirtName ?? null };
  };
  const lookOf = (m: any) => {
    if (m.look.likeness) {
      const l = likenessLook(m.look.likeness, m.pid ?? m.id, { meshes: true, shapes: true });
      return { skin: l.skin, hair: l.hair, kit: m.kit, ...backOf(m), hairCut: l.hairCut, browDark: l.browDark, hairMesh: l.hairMesh };
    }
    return { skin: m.look.skin, hair: m.look.hair, kit: m.kit, ...backOf(m), hairCut: m.look.hairCut, grey: m.look.grey };
  };
  const ownLook = (m: any) => !!(m.look.hairCut || m.look.grey || m.look.likeness || m.number != null);
  const ctrl = await createPlay3DScene(stage(), world, { kit: track.kits?.att, oppKit: track.kits?.def, keeperKit: track.kits?.gk, people } as any, {
    camera: "chase", bare: true, sharp: true, quality: track.tier ?? "high",
    rig: () => {
      // cam3: three coords (the director's shots); cam: pitch coords; else a plain broadcast view of the ball
      const b = cur.ball ?? { x: 34, y: 30, z: 0 };
      const c = cur.cam3 ?? cur.cam ?? { pos: [b.x * 0.5 + 17 - 52, b.y + 10, 24], at: [b.x, b.y - 4, 0], fov: 34 };
      const pos = cur.cam3 ? c.pos : P3(c.pos), look = cur.cam3 ? c.at : P3(c.at);
      return { pos: pos as any, look: look as any, heading: Math.atan2(look[2] - pos[2], look[0] - pos[0]), fov: c.fov, own: true };
    },
    draw: (r: any, s: any, c: any) => {
      // a shot's own near clip (the GoPro: the frame it is strapped to is cut out), else the scene's
      if (c?.isCamera) { if (c.__near0 == null) c.__near0 = c.near; const nn = cur.cam3?.near ?? c.__near0; if (c.near !== nn) { c.near = nn; c.updateProjectionMatrix(); } }
      pose(c); h.opts.draw(r, s, c);
    },
    onBuilt: (ctx: any) => {
      built = ctx;
      h.opts.onBuilt(ctx);
      ctx.bodies.forEach((b: any, i: number) => {
        const m = men[players.indexOf(b.who)];
        if (!m) return;
        byPid.set(b.who.id, m);
        if (extra) addClips(ctx.THREE, b.p, extra);
        if (ownLook(m)) dressPerson3d(ctx.THREE, b.p, lookOf(m) as any);
        void i;
      });
    },
    onFrame: (dt: number) => h.frame(dt),
  } as any);
  for (let i = 0; i < 900 && !h.ready(); i++) await new Promise((r) => setTimeout(r, 100));
  W.__play3d?.stepper?.freeze?.();
  // look H dresses everyone again when it lands (dressPeople): our own cut goes back on after it
  for (const b of built.bodies) { const m = byPid.get(b.who.id); if (m && ownLook(m)) dressPerson3d(built.THREE, b.p, lookOf(m) as any); }
  const missing = new Set<string>();
  for (const fr of track.frames) for (const s of fr.men) if (!built.bodies[0].p.actions[s.clip]) missing.add(s.clip);
  return {
    built, ctrl, missing: Array.from(missing),
    /** Draw frame i of the track. */
    async frame(i: number) {
      const fr = track.frames[i];
      fr.i = i;
      cur = fr;
      const b = fr.ball;
      Object.assign(world.ball, { x: b.x, y: b.y, z: b.z, vx: b.vx ?? 0, vy: b.vy ?? 0, vz: b.vz ?? 0, inNet: !!b.inNet });
      for (const pl of players) { const m = byPid.get(pl.id); const s = m && fr.byId[m.id]; if (s) { pl.x = s.x; pl.y = s.y; pl.facing = s.facing; pl.vx = 0; pl.vy = 0; } }
      W.__play3d.stepper.step(1 / (track.fps ?? 15), true);
    },
  };
}

/** Every clip on one body: joints (pitch frame, root at 0, facing +y) sampled at 30 Hz. */
async function measure(extraUrl?: string) {
  const track = {
    fps: 30, extraClips: extraUrl, kits: {}, tod: "night", tier: "low",
    men: [{ id: "m", pid: "m", team: "att", name: "m", kit: { shirt: "#ffffff", trim: "#111111" }, look: { skin: "#c68642", hair: "#111111" } }],
    frames: [{ t: 0, men: [{ id: "m", x: 34, y: 50, facing: Math.PI / 2, clip: "idle", clipT: 0 }], ball: { x: 0, y: 0, z: 0 } }],
  };
  const s = await build(track);
  const T = s.built.THREE;
  const b = s.built.bodies[0];
  const p = b.p;
  p.root.position.set(0, 0, 0); p.root.rotation.set(0, 0, 0);
  const out: any = { bones: Object.keys(p.bones), clips: {} };
  const v = new T.Vector3();
  for (const name of Object.keys(p.actions)) {
    const a = p.actions[name];
    const d = a.getClip().duration;
    const n = Math.max(2, Math.round(d * 30) + 1);
    const rows: number[][][] = [];
    for (let i = 0; i < n; i++) {
      for (const k in p.actions) p.actions[k].setEffectiveWeight(0);
      a.enabled = true; a.setEffectiveWeight(1); a.time = Math.min(d - 1e-4, i / 30);
      p.mixer.update(0);
      p.root.updateMatrixWorld(true);
      rows.push(JOINTS.map((j) => { const bn = p.bones[j]; if (!bn) return [0, 0, 0]; bn.getWorldPosition(v); return [+(v.x).toFixed(3), +(v.z).toFixed(3), +(v.y).toFixed(3)]; }));
    }
    out.clips[name] = { d: +d.toFixed(3), joints: rows };
  }
  out.joints = JOINTS;
  return out;
}

W.__moves = {
  async boot() { const s = await build(W.__track); W.__movesScene = s; W.__movesReady = true; return { missing: s.missing }; },
  frame: (i: number) => W.__movesScene.frame(i),
  measure,
};
