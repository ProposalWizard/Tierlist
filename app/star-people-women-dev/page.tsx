"use client";
/**
 * WOMEN IN 3D — the test page (job M, 28 Nov 2026). The three women's bodies (lib/star/people/women3d.ts)
 * dressed for their roles, drawn by the game's own toon renderer, with the SAME clips as the men.
 *
 *   ?shot=lineup   eight women of different ages and roles at their real heights, a man (1.83 m) for scale
 *   ?shot=cards    the same eight, one card each, big enough to judge clothes and hair
 *   ?shot=faces    the eight faces close up
 *   ?shot=heads    v2: the three bodies' heads, front and three-quarter (?hair=bob to put one style on all)
 *   ?shot=turn     v2: one body (?body=w1|w2|w3) full length: front, three-quarter, side, back
 *   ?shot=hair     v2: every hairstyle on one body (?body=w2, ?hairs=bob,afro to pick)
 *   ?wface=painted her body file's own painted face instead of the drawn one (to compare)
 *   ?shot=walk     the walk: four moments, from the side and the front
 *   ?shot=sit      sitting on a bench (the world kit's sit: sit_down held at 1.55 s)
 *   ?shot=talk     two women talking, one nods
 *   ?shot=pose     one clip on every body (?clip=hug|sit_idle|…, ?bodies=w1,w2,w3,k1,k2), front and three-quarter;
 *                  ?armfix=0 shows the clip before her body's own arm fix (lib/star/people/armFix.ts)
 *   ?shot=kids     the kids (lib/star/people/kids.ts): boys, teens and girls at their heights, a woman and a man for scale
 *                  (?body=k1|k2 with shot=turn or hair: one kid's body; ?hairs=… as for her)
 *   ?shot=kidfaces the kids' faces close up
 *   ?t=<s>         the clip's moment (walk, sit, talk); `window.__women.frame(t)` re-draws at t
 * Nothing here is in the game: stories stay off (lib/star/life/flag.ts).
 */
import { useEffect, useRef, useState } from "react";
import PageGuide from "@/components/admin/PageGuide";
import { BroadcastPage, Panel, Pill, Note } from "@/components/admin/broadcast/BroadcastPage";
import type { WomanRole, WomanLookResult } from "@/lib/star/people/women";

type Shot = "lineup" | "cards" | "faces" | "heads" | "turn" | "hair" | "walk" | "sit" | "talk" | "pose" | "kids" | "kidfaces";
const SHOTS: [Shot, string][] = [["lineup", "Line-up"], ["cards", "Cards"], ["faces", "Faces"], ["heads", "Heads"], ["turn", "Turn"], ["hair", "Hair"], ["walk", "Walk"], ["sit", "Sit"], ["talk", "Talk"], ["pose", "Hug and sit"], ["kids", "Kids"], ["kidfaces", "Kids' faces"]];

/** The eight: a young fan, a sister, a partner, a reporter, a physio, the canteen, a mum, a nan. */
const EIGHT: { id: string; role: WomanRole; age?: number; club?: string; name: string }[] = [
  { id: "fan:kid#ella", role: "kidfan", age: 12, club: "Arsenal", name: "Ella, 12, young fan" },
  { id: "fam:sister#jade", role: "sister", age: 19, name: "Jade, 19, sister" },
  { id: "fam:partner#maya", role: "partner", age: 26, name: "Maya, 26, partner" },
  { id: "hack:local#amy", role: "reporter", age: 29, name: "Amy, 29, reporter" },
  { id: "staff:physio#priya", role: "physio", age: 36, club: "Arsenal", name: "Priya, 36, physio" },
  { id: "staff:canteen#sue", role: "canteen", age: 54, club: "Arsenal", name: "Sue, 54, canteen" },
  { id: "fam:mum#karen", role: "mum", age: 49, name: "Karen, 49, mum" },
  { id: "fam:nan#joan", role: "nan", age: 76, name: "Joan, 76, nan" },
];

interface Win { __women?: { ready: boolean; shot: Shot; frame(t: number): void; looks: unknown[]; stats: Record<string, unknown> } }

async function run(box: HTMLDivElement, shot: Shot, q: URLSearchParams, setStatus: (s: string) => void, dead: () => boolean) {
  const T = await import("three");
  const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
  const SkU = await import("three/examples/jsm/utils/SkeletonUtils.js");
  const { withMeshopt } = await import("@/lib/star/three3d/meshopt");
  const P3 = await import("@/lib/star/people3d");
  const W = await import("@/lib/star/people/women");
  const W3 = await import("@/lib/star/people/women3d");
  const { addClips, loadAnims3d } = await import("@/lib/star/three3d/footballAnims");
  const { groundSpeedOf } = await import("@/lib/star/three3d/stride");
  const { setToonRim } = await import("@/lib/star/style3d/toon/shader");
  const { measureSit } = await import("@/lib/star/world3d/npc");
  const PR = await import("@/lib/star/people/presets");
  const SK = ((SkU as unknown as { default?: unknown }).default ?? SkU) as never;
  const loader = await withMeshopt(new GLTFLoader());
  const [anims, foot] = await Promise.all([P3.loadPeople3d(loader, "anims", "new"), loadAnims3d(loader, "football")]);
  const looks = W.castWomen(EIGHT);
  const cssW = Math.min(box.clientWidth || 390, 900), cssH = Math.round(cssW * (shot === "lineup" ? 0.62 : shot === "cards" ? 2.0 : shot === "faces" ? 1.05 : 1.15));
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setSize(cssW, cssH);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.setClearColor("#d5dbe2");
  renderer.domElement.style.width = "100%"; renderer.domElement.style.height = "auto"; renderer.domElement.id = "women-canvas";
  box.innerHTML = ""; box.appendChild(renderer.domElement);
  P3.setPeople3dOutlineRes(T, cssW * renderer.getPixelRatio(), cssH * renderer.getPixelRatio());
  const scene = new T.Scene();
  scene.add(new T.HemisphereLight("#e4ecf7", "#6b7350", 1.3));
  const sun = new T.DirectionalLight("#fff0dc", 2.1); sun.position.set(1.6, 4, 3.4); scene.add(sun);
  setToonRim(T, { color: "#fff1dd", strength: 0.45, from: [-0.35, 0.55, -1] });
  const floor = new T.Mesh(new T.PlaneGeometry(40, 40), new T.MeshLambertMaterial({ color: "#a9b19a" }));
  floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const grid = new T.GridHelper(40, 400, "#8d957f", "#9aa28c"); (grid.material as import("three").Material).opacity = 0.45; (grid.material as import("three").Material).transparent = true; grid.position.y = 0.001; scene.add(grid);
  const cam = new T.PerspectiveCamera(30, cssW / cssH, 0.05, 60);

  const made: import("@/lib/star/people/women3d").Woman3D[] = [];
  const K = await import("@/lib/star/people/kids");
  const AL = await import("@/lib/star/people/allowedLooks");
  const make = async (L: import("@/lib/star/people/women3d").OwnLook) => {
    const w = await W3.makeWoman3d(T, SK, loader, anims, L, { outlinePx: 2.2, detail: shot === "faces" ? 1 : 0.5 });
    addClips(T, w.person, foot);
    for (const a of Object.values(w.person.actions)) { a.enabled = true; a.play(); a.setEffectiveWeight(0); }
    made.push(w);
    scene.add(w.person.root);
    return w;
  };
  const stats: Record<string, unknown> = {};
  const win = window as unknown as Win;
  const pose = (w: import("@/lib/star/people/women3d").Woman3D, clip: string, t: number) => {
    P3.poseClips(w.person, [[w.person.actions[clip] ? clip : "idle", t, 1]]);
    // ?headturn=0.9: the head turned that far (radians) on the neck, as a person looking round does (the hair test)
    const ht = Number(q.get("headturn") ?? 0); if (ht) { w.person.bones.Head.rotateY(ht); w.person.root.updateMatrixWorld(true); }
    w.update(0); // her arms kept clear of her hips, as in the game (women3d.ts)
    w.hair?.settle?.();
  };
  const drawLabels = (labels: { x: number; y: number; text: string }[]) => {
    if (dead()) return;
    const old = box.querySelector(".women-labels"); old?.remove();
    const d = document.createElement("div"); d.className = "women-labels";
    d.style.cssText = "position:relative;height:0";
    for (const l of labels) {
      const s = document.createElement("div");
      s.textContent = l.text;
      s.style.cssText = `position:absolute;left:${(l.x * 100).toFixed(2)}%;top:${-(1 - l.y) * box.clientHeight}px;transform:translate(-50%,0);font:600 10px system-ui;color:#1d232b;background:rgba(255,255,255,.75);padding:1px 4px;border-radius:4px;white-space:nowrap`;
      d.appendChild(s);
    }
    box.appendChild(d);
  };

  let frame: (t: number) => void = () => {};
  if (shot === "lineup") {
    const ws: import("@/lib/star/people/women3d").Woman3D[] = [];
    for (const L of looks) ws.push(await make(L));
    // a man at the end, for scale (the people presets' own look, the game's usual body)
    const man = PR.personLook("lineup-man", "staff");
    const mm = await P3.loadPeople3d(loader, "player", "new", [man.head]);
    const m = P3.makePerson3d(T, SK, mm, anims, { outlinePx: 2.2, toonHead: man.head, toonBody: man.build, who: "lineup-man" });
    P3.dressPerson3d(T, m, man.dress as never);
    scene.add(m.root);
    const gap = 0.62, n = ws.length + 1;
    frame = (t) => {
      ws.forEach((w, i) => { w.person.root.position.set((i - (n - 1) / 2) * gap, 0, 0); pose(w, "idle", t); });
      m.root.position.set((n - 1 - (n - 1) / 2) * gap, 0, 0);
      P3.poseClips(m, [["idle", t, 1]]);
      cam.fov = 26; cam.aspect = cssW / cssH; cam.updateProjectionMatrix();
      cam.position.set(0, 1.0, 8.2); cam.lookAt(0, 0.78, 0);
      renderer.render(scene, cam);
    };
    frame(Number(q.get("t") ?? 0.6));
    stats.heights = ws.map((w) => ({ id: w.look.id, body: K.isKidLook(w.look) ? w.look.kid : w.look.woman, top: +new T.Box3().setFromObject(w.person.body).max.y.toFixed(3) }));
    const v = new T.Vector3();
    drawLabels([...ws.map((w) => w.person.root), m.root].map((r, i) => { v.set(r.position.x, -0.02, 0).project(cam); return { x: (v.x + 1) / 2, y: (1 - v.y) / 2 + 0.015, text: i < ws.length ? `${looks[i].age}` : "man" }; }));
  } else if (shot === "cards" || shot === "faces") {
    // each woman alone, framed the same, drawn into a grid of cards
    const cols = 2, rows = 4, cw = cssW / cols, ch = cssH / rows;
    renderer.setScissorTest(true);
    const ws: import("@/lib/star/people/women3d").Woman3D[] = [];
    for (const L of looks) { const w = await make(L); w.person.root.visible = false; ws.push(w); }
    frame = (t) => {
      renderer.setScissor(0, 0, cssW, cssH); renderer.setViewport(0, 0, cssW, cssH); renderer.clear();
      ws.forEach((w, i) => {
        ws.forEach((o) => (o.person.root.visible = o === w));
        pose(w, "idle", t);
        w.person.root.rotation.y = -0.35;
        w.person.root.updateMatrixWorld(true);
        const c = i % cols, r = Math.floor(i / cols);
        const x = c * cw, y = cssH - (r + 1) * ch;
        renderer.setViewport(x, y, cw, ch); renderer.setScissor(x, y, cw, ch);
        cam.aspect = cw / ch;
        if (shot === "cards") {
          cam.fov = 24; cam.updateProjectionMatrix();
          cam.position.set(0, 0.9, 4.6); cam.lookAt(0, 0.83, 0);
        } else {
          const hp = new T.Vector3(); w.person.bones.Head.getWorldPosition(hp);
          cam.fov = 22; cam.updateProjectionMatrix();
          cam.position.set(hp.x + 0.14, hp.y + 0.06, hp.z + 1.25); cam.lookAt(hp.x, hp.y + 0.02, hp.z);
        }
        renderer.render(scene, cam);
      });
      ws.forEach((o) => (o.person.root.visible = true));
    };
    frame(Number(q.get("t") ?? 0.6));
    drawLabels(EIGHT.map((e, i) => ({ x: ((i % cols) + 0.5) / cols, y: (Math.floor(i / cols) + 1) / rows - 0.012, text: `${e.name} · ${W.WOMAN_HAIR_INFO[looks[i].womanHair].label}` })));
  } else if (shot === "heads" || shot === "turn" || shot === "hair" || shot === "pose" || shot === "kids" || shot === "kidfaces") {
    // v2 (3 Dec 2026) close looks: heads = the three bodies' heads, front and three-quarter; turn = one body
    // (?body=w1) full length from the front, three-quarter, side and back; hair = every hairstyle on one body
    const body = (q.get("body") ?? "w1") as import("@/lib/star/people/women3d").OwnBody;
    const AGE = { w1: 29, w2: 54, w3: 12 } as const;
    const kidB = body === "k1" || body === "k2";
    const base = (id: string, b: import("@/lib/star/people/women3d").OwnBody, hair?: string): import("@/lib/star/people/women3d").OwnLook => {
      const h0 = hair ?? q.get("hair");
      if (b === "k1" || b === "k2") {
        const l = K.ladLook(id, b === "k1" ? "boy" : "teen", { club: "Arsenal", outfit: "casual" });
        return { ...l, kidHair: h0 && (K.KID_HAIRS as readonly string[]).includes(h0) ? (h0 as typeof l.kidHair) : l.kidHair };
      }
      const l = W.womanLook(id, b === "w3" ? "kidfan" : b === "w2" ? "mum" : "partner", { age: AGE[b], outfit: b === "w3" ? "fan" : "casual", club: "Arsenal" });
      const h = h0 as import("@/lib/star/people/women").WomanHair | null;
      return { ...l, woman: b, womanHair: h && h in W.WOMAN_HAIR_INFO ? h : l.womanHair };
    };
    const hairLabel = (l: import("@/lib/star/people/women3d").OwnLook) => (K.isKidLook(l) ? l.kidHair : W.WOMAN_HAIR_INFO[l.womanHair].label);
    type Cell = { w: import("@/lib/star/people/women3d").Woman3D; view: "front" | "34" | "side" | "back"; close: boolean; label: string; clip?: string };
    const cells: Cell[] = [];
    const bodyLabel = (b: string) => (b === "k1" || b === "k2" ? K.KID_BODY_LABEL[b] : W.WOMAN_BODY_LABEL[b as keyof typeof W.WOMAN_BODY_LABEL]);
    if (shot === "pose") {
      // the arm fix (armFix.ts): every body in one clip at one moment, front and side. ?armfix=0 = before
      const clip = q.get("clip") ?? "hug";
      const bodies = (q.get("bodies") ?? "w1,w2,w3,k1,k2").split(",").filter((b) => /^(w[123]|k[12])$/.test(b)) as import("@/lib/star/people/women3d").OwnBody[];
      for (const b of bodies) {
        const w = await make(base(`pose-${b}`, b));
        for (const view of ["front", "side"] as const) cells.push({ w, view, close: false, clip, label: `${bodyLabel(b)} · ${view}` });
      }
    } else if (shot === "kids") {
      // the seeded mix the game casts (castKids): boy, teen lad, girl
      for (const L of K.castKids(["kid-a", "kid-b", "kid-c", "kid-d", "kid-e", "kid-f"], { club: "Arsenal" })) {
        const w = await make(L);
        cells.push({ w, view: "34", close: false, label: K.isKidLook(L) ? `${K.KID_BODY_LABEL[L.kid]} · ${L.age}` : `Girl · ${L.age}` });
      }
    } else if (shot === "kidfaces") {
      for (const L of K.castKids(["kf-a", "kf-b", "kf-c", "kf-d", "kf-e", "kf-f"], { club: "Arsenal" })) {
        const w = await make(L);
        cells.push({ w, view: "front", close: true, label: K.isKidLook(L) ? `${K.KID_BODY_LABEL[L.kid]} · ${L.kidHair}` : `Girl · ${W.WOMAN_HAIR_INFO[L.womanHair].label}` });
      }
    } else if (shot === "heads") {
      for (const b of W.WOMAN_BODIES) {
        const w = await make(base(`heads-${b}`, b));
        for (const view of ["front", "34"] as const) cells.push({ w, view, close: true, label: `${W.WOMAN_BODY_LABEL[b]} · ${hairLabel(w.look)}` });
      }
    } else if (shot === "turn") {
      const w = await make(base(`turn-${body}`, body));
      for (const view of ["front", "34", "side", "back"] as const) cells.push({ w, view, close: false, label: view === "34" ? "three-quarter" : view });
    } else {
      const all: readonly string[] = kidB ? K.KID_HAIRS : AL.ownBodyRule(body).hair;   // (only what she may wear: the other files are not in the game)
      const want = (q.get("hairs") ?? "").split(",").filter((h) => all.includes(h));
      for (const h of want.length ? want : all) {
        const w = await make(base(`hair-${body}-${h}`, body, h));
        cells.push({ w, view: "34", close: true, label: kidB ? h : W.WOMAN_HAIR_INFO[h as keyof typeof W.WOMAN_HAIR_INFO].label });
      }
    }
    const cols = shot === "hair" || shot === "kids" || shot === "kidfaces" ? 3 : 2, rows = Math.ceil(cells.length / cols);
    const cw = cssW / cols, ch = shot === "hair" || shot === "kidfaces" ? cw * 1.15 : shot === "heads" ? cw * 1.1 : shot === "pose" ? cw * 1.25 : cw * 1.9;
    renderer.setSize(cssW, Math.round(ch * rows)); renderer.domElement.style.width = "100%"; renderer.domElement.style.height = "auto";
    const H = Math.round(ch * rows);
    renderer.setScissorTest(true);
    for (const c of cells) c.w.person.root.visible = false;
    const YAW = { front: 0, "34": -0.62, side: -Math.PI / 2, back: Math.PI };
    frame = (t) => {
      renderer.setScissor(0, 0, cssW, H); renderer.setViewport(0, 0, cssW, H); renderer.clear();
      cells.forEach((c, i) => {
        cells.forEach((o) => (o.w.person.root.visible = o.w === c.w));
        pose(c.w, c.clip ?? "idle", t);
        c.w.person.root.rotation.y = YAW[c.view];
        c.w.person.root.updateMatrixWorld(true);
        const x = (i % cols) * cw, y = H - (Math.floor(i / cols) + 1) * ch;
        renderer.setViewport(x, y, cw, ch); renderer.setScissor(x, y, cw, ch);
        cam.aspect = cw / ch;
        if (c.close) {
          const hp = new T.Vector3(); c.w.person.bones.Head.getWorldPosition(hp);
          cam.fov = 20; cam.updateProjectionMatrix();
          cam.position.set(hp.x, hp.y + 0.1, hp.z + 1.15); cam.lookAt(hp.x, hp.y + 0.07, hp.z);
        } else {
          const top = K.isKidLook(c.w.look) ? K.KID_HEIGHT[c.w.look.kid] : W.WOMAN_HEIGHT[c.w.look.woman];
          cam.fov = 24; cam.updateProjectionMatrix();
          if (c.clip) { cam.position.set(0, top * 0.62, 3.6); cam.lookAt(0, top * 0.55, 0); }
          else cam.position.set(0, top * 0.55, 5.0), cam.lookAt(0, top * 0.5, 0);
        }
        renderer.render(scene, cam);
      });
      cells.forEach((o) => (o.w.person.root.visible = true));
    };
    frame(Number(q.get("t") ?? (shot === "pose" ? 2.4 : 0.6)));
    drawLabels(cells.map((c, i) => ({ x: ((i % cols) + 0.5) / cols, y: (Math.floor(i / cols) + 1) / rows - 0.01, text: c.label })));
  } else if (shot === "walk") {
    // four women walking: the same clip on each body (girl, woman, fuller), from the side and the front
    const picks = [looks[0], looks[2], looks[4], looks[7]];
    const ws: import("@/lib/star/people/women3d").Woman3D[] = [];
    for (const L of picks) ws.push(await make(L));
    const speed = groundSpeedOf(ws[1].person.actions.walk?.getClip());
    stats.walkSpeed = speed;
    frame = (t) => {
      ws.forEach((w, i) => {
        const side = i < 2;
        pose(w, "walk", t + i * 0.27);
        w.person.root.position.set(side ? -0.55 + i * 1.1 : -0.55 + (i - 2) * 1.1, 0, side ? 0 : -1.6);
        w.person.root.rotation.y = side ? Math.PI / 2 : 0.25;
      });
      cam.fov = 30; cam.aspect = cssW / cssH; cam.updateProjectionMatrix();
      cam.position.set(0, 1.0, 5.2); cam.lookAt(0, 0.8, -0.6);
      renderer.render(scene, cam);
    };
    frame(Number(q.get("t") ?? 0.3));
  } else if (shot === "sit") {
    const picks = [looks[7], looks[2], looks[0]];
    const ws: import("@/lib/star/people/women3d").Woman3D[] = [];
    for (const L of picks) ws.push(await make(L));
    // each sits on a bench cut to her own seat (the world kit's rule: her hips 0.2 m behind its front edge)
    const benches: import("three").Mesh[] = [];
    ws.forEach((w, i) => {
      const fit = measureSit(T, w.person);
      const top = fit ? fit.under : 0.45;
      const b = new T.Mesh(new T.BoxGeometry(0.62, top, 0.44), new T.MeshLambertMaterial({ color: ["#7b5a3c", "#5b6b7c", "#7c5b6b"][i] }));
      b.position.set((i - 1) * 0.85, top / 2 - 0.004, (fit?.hz ?? 0) + 0.2 - 0.22);
      scene.add(b); benches.push(b);
      stats[`seat_${K.isKidLook(w.look) ? w.look.kid : w.look.woman}`] = { top: +top.toFixed(3), under: fit?.under };
    });
    frame = (t) => {
      ws.forEach((w, i) => { pose(w, "sit_down", Math.min(1.55, t)); w.person.root.position.set((i - 1) * 0.85, 0, 0); w.person.root.rotation.y = 0; });
      cam.fov = 30; cam.aspect = cssW / cssH; cam.updateProjectionMatrix();
      cam.position.set(1.6, 1.15, 3.4); cam.lookAt(0, 0.6, 0);
      renderer.render(scene, cam);
    };
    frame(Number(q.get("t") ?? 1.55));
  } else {
    // two women talking: the mum talks, the partner nods
    const ws = [await make(looks[6]), await make(looks[2])];
    frame = (t) => {
      pose(ws[0], "talk", t); pose(ws[1], "nod", t);
      ws[0].person.root.position.set(-0.5, 0, 0); ws[0].person.root.rotation.y = Math.PI / 2 - 0.25;
      ws[1].person.root.position.set(0.5, 0, 0); ws[1].person.root.rotation.y = -Math.PI / 2 + 0.25;
      cam.fov = 28; cam.aspect = cssW / cssH; cam.updateProjectionMatrix();
      cam.position.set(0.2, 1.4, 3.6); cam.lookAt(0, 1.2, 0);
      renderer.render(scene, cam);
    };
    frame(Number(q.get("t") ?? 1.0));
  }
  if (dead()) return;
  win.__women = { ready: true, shot, frame, looks: looks.map((l) => ({ id: l.id, role: l.womanRole, body: l.woman, age: l.age, hair: l.womanHair, heritage: l.heritage, cloth: l.cloth, outfit: l.outfitW })), stats };
  setStatus(`${made.length} women · ${shot}`);
  if (q.get("play") === "1") { let t0 = performance.now(); renderer.setAnimationLoop(() => { if (dead()) { renderer.setAnimationLoop(null); return; } frame((performance.now() - t0) / 1000); void t0; }); }
}

export default function WomenPage() {
  const box = useRef<HTMLDivElement>(null);
  const [shot, setShot] = useState<Shot | null>(null);
  const [status, setStatus] = useState("loading…");
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const s = q.get("shot") as Shot | null;
    setShot(s && SHOTS.some(([k]) => k === s) ? s : "lineup");
  }, []);
  useEffect(() => {
    let dead = false;
    const q = new URLSearchParams(window.location.search);
    if (!box.current || !shot) return;
    setStatus("loading…");
    run(box.current, shot, q, setStatus, () => dead).catch((e) => { console.error(e); setStatus(`failed: ${String(e)}`); });
    return () => { dead = true; };
  }, [shot]);
  return (
    <BroadcastPage title="Women in 3D" sub="Three women's bodies on the same skeleton and clips as the men · test page, not in the game">
      <Panel title="Shot" note={status}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {SHOTS.map(([k, l]) => <Pill key={k} on={shot === k} onClick={() => { setShot(k); const u = new URL(window.location.href); u.searchParams.set("shot", k); window.history.replaceState(null, "", u); }}>{l}</Pill>)}
        </div>
        <div ref={box} id="women-box" style={{ marginTop: 10, width: "100%", maxWidth: 900 }} />
        <Note>Nobody here is in the game yet, and stories stay off. Heights: woman 1.67 m, fuller and older 1.63 m, girl 1.51 m; the man is 1.83 m.</Note>
      </Panel>
      <PageGuide page="/star-people-women-dev" corner="top-right" />
    </BroadcastPage>
  );
}
