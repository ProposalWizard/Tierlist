import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import { kitMasks } from "./clothes";
import charGlb from "./models/char.glb?url";
import walkGlb from "./models/walk.glb?url";
import sitGlb from "./models/sit.glb?url";

const EYE = 1.65, BODY = 0.3, H = 3.4, LEN = 10;
export const ROOM_LIST = [
  { k: "lobby", n: "Lobby" },
  { k: "long", n: "YouTube", sub: "Long videos", col: "#e23b30", side: -1, row: 0 },
  { k: "short", n: "Shorts & Reels", sub: "Short form", col: "#e6397f", side: 1, row: 0 },
  { k: "static", n: "Statics", sub: "Picture posts", col: "#8c52d6", side: -1, row: 1 },
  { k: "research", n: "Research", sub: "Swipe file", col: "#d98e12", side: 1, row: 1 },
  { k: "second", n: "Second accounts", sub: "Promo and auto channels", col: "#1f9d6b", side: -1, row: 2 },
  { k: "review", n: "Review suite", sub: "Edits waiting", col: "#2b7fd9", side: 1, row: 2 },
  { k: "mikey", n: "Mikey", sub: "Mikey's desk", col: "#2b9fb5", side: -1, row: 3 },
  { k: "leo", n: "Leo", sub: "Leo's desk", col: "#6c5ce7", side: 1, row: 3 },
  { k: "boss", n: "Meeting room", sub: "Start a chat", col: "#23304a" },
];
const END = -40, BACK = -50;

export async function makeOffice(el, data, on) {
  const ROOMS = ROOM_LIST.map((r) => (data.names?.[r.k] ? { ...r, n: data.names[r.k], sub: `${data.names[r.k]}'s desk` } : r));
  const loader = new GLTFLoader();
  const parse = (url) => loader.loadAsync(url);
  let people = null;
  try { people = await Promise.all([parse(charGlb), parse(walkGlb), parse(sitGlb)]); } catch (e) { console.warn("people failed", e); }

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  el.appendChild(renderer.domElement);
  const cv = renderer.domElement; cv.style.touchAction = "none"; cv.style.display = "block";
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#bfe0f5");
  scene.fog = new THREE.Fog("#e9eef2", 26, 60);
  const camera = new THREE.PerspectiveCamera(70, 1, 0.08, 90); camera.rotation.order = "YXZ";
  scene.add(new THREE.HemisphereLight("#fffaf0", "#8d8478", 2.1));
  const sun = new THREE.DirectionalLight("#fff4e0", 0.9); sun.position.set(6, 9, 5); scene.add(sun);

  const mats = new Map();
  const mat = (c) => mats.get(c) || mats.set(c, new THREE.MeshLambertMaterial({ color: c })).get(c);
  const walls = [], clickable = [];
  const box = (w, h, d, x, y, z, c, solid, parent) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof c === "string" ? mat(c) : c);
    m.position.set(x, y, z); (parent || scene).add(m);
    if (solid) walls.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 });
    return m;
  };
  const tex = (w, h, draw, repeat) => {
    const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), c);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
    return t;
  };
  const F = "system-ui,-apple-system,Segoe UI,Roboto,sans-serif";
  const flat = (t, w, h, x, y, z, yaw, parent) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false, transparent: true, fog: false }));
    m.position.set(x, y, z); m.rotation.y = yaw || 0; (parent || scene).add(m); return m;
  };
  const sign = (title, sub, col, w = 1024, h = 256) => tex(w, h, (g) => {
    g.fillStyle = "#11141a"; g.fillRect(0, 0, w, h); g.fillStyle = col; g.fillRect(0, h - 14, w, 14);
    g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle";
    let s = h * 0.38; do g.font = `800 ${s}px ${F}`; while (g.measureText(title).width > w - 60 && (s -= 4) > 20);
    g.fillText(title, w / 2, sub ? h * 0.38 : h / 2);
    if (sub) { g.font = `500 ${h * 0.17}px ${F}`; g.fillStyle = "#aab4c2"; g.fillText(sub, w / 2, h * 0.72); }
  });
  const board = (title, rows, col) => tex(768, 640, (g) => {
    g.fillStyle = "#10141b"; g.fillRect(0, 0, 768, 640); g.fillStyle = col; g.fillRect(0, 0, 768, 12);
    g.fillStyle = "#fff"; g.font = `800 46px ${F}`; g.textBaseline = "middle"; g.fillText(title, 34, 66);
    rows.forEach(([a, b, c], i) => {
      const y = 150 + i * 92;
      g.fillStyle = "#222a36"; g.fillRect(24, y - 38, 720, 76);
      g.fillStyle = "#d7dee8"; g.font = `500 32px ${F}`; g.textAlign = "left"; g.fillText(a, 44, y, 480);
      g.fillStyle = c || "#45d483"; g.font = `800 40px ${F}`; g.textAlign = "right"; g.fillText(b, 724, y, 210); g.textAlign = "left";
    });
  });
  const images = new Map();
  const image = (src) => images.get(src) || images.set(src, new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; })).get(src);
  /** A framed screen: picture (or words) with a caption bar. */
  const screen = (item, w, h, x, y, z, yaw, onTap) => {
    const cw = 640, ch = Math.round(cw * h / w);
    const t = tex(cw, ch, (g, c) => {
      const paint = (img) => {
        g.fillStyle = "#151a22"; g.fillRect(0, 0, cw, ch);
        if (img) { const s = Math.max(cw / img.width, ch / img.height); g.drawImage(img, (cw - img.width * s) / 2, (ch - img.height * s) / 2, img.width * s, img.height * s); }
        else { g.fillStyle = "#7f8a9a"; g.font = `600 ${cw * 0.06}px ${F}`; g.textAlign = "center";
          const rows = [""]; for (const w of String(item.empty || "No cover yet").split(" ")) { const r = rows.length - 1, t = rows[r] ? `${rows[r]} ${w}` : w; if (g.measureText(t).width > cw - 40 && rows[r]) rows.push(w); else rows[r] = t; }
          rows.slice(0, 7).forEach((r, i) => g.fillText(r, cw / 2, ch / 2 + (i - (Math.min(rows.length, 7) - 1) / 2) * cw * 0.085, cw - 30)); g.textAlign = "left"; }
        if (item.cap) { g.fillStyle = "rgba(8,10,14,.86)"; g.fillRect(0, ch - 58, cw, 58); g.fillStyle = "#fff"; g.font = `700 30px ${F}`; g.textBaseline = "middle"; g.fillText(item.cap, 16, ch - 29, cw - 32); }
        if (item.tag) { g.font = `800 30px ${F}`; const tw = g.measureText(item.tag).width + 30; g.fillStyle = item.tagCol || "#1c9c57"; g.fillRect(12, 12, tw, 48); g.fillStyle = "#fff"; g.textBaseline = "middle"; g.fillText(item.tag, 27, 37); }
      };
      paint(null);
      if (item.img) image(item.img).then((i) => { if (i) { paint(i); t.needsUpdate = true; } });
    });
    const nx = Math.sin(yaw), nz = Math.cos(yaw);
    const frame = box(w + 0.1, h + 0.1, 0.05, x, y, z, "#0b0d11"); frame.rotation.y = yaw;
    const m = flat(t, w, h, x + nx * 0.035, y, z + nz * 0.035, yaw);
    if (onTap) { m.userData.tap = onTap; clickable.push(m); }
    return m;
  };
  const plant = (x, z) => {
    box(0.42, 0.45, 0.42, x, 0.22, z, "#e8e2d6", true);
    for (let i = 0; i < 7; i++) {
      const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2 + (i % 3) * 0.06, 0), mat(i % 2 ? "#2f8a4c" : "#45a862"));
      leaf.position.set(x + Math.sin(i * 2.4) * 0.17, 0.62 + i * 0.09, z + Math.cos(i * 2.4) * 0.17); scene.add(leaf);
    }
  };
  const disc = (x, z, r, a, b) => {
    [[r, a, 0.012], [r * 0.74, "#f4efe4", 0.014], [r * 0.42, b, 0.016]].forEach(([rr, c, y]) => {
      const m = new THREE.Mesh(new THREE.CircleGeometry(rr, 48), mat(c)); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); scene.add(m);
    });
  };

  // ── Shell ──
  const wood = tex(512, 512, (g) => {
    for (let i = 0; i < 8; i++) for (let j = -1; j < 3; j++) {
      const l = 58 + ((i * 7 + j * 13 + 40) % 9);
      g.fillStyle = `hsl(30,42%,${l}%)`; g.fillRect(i * 64, j * 256 + (i % 3) * 90, 63, 254);
    }
  }, [4, 12]);
  const floorM = new THREE.MeshLambertMaterial({ map: wood });
  box(26, 0.1, 14 - BACK, 0, -0.05, (14 + BACK) / 2, floorM);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(26, 14 - BACK), new THREE.MeshBasicMaterial({ color: "#eef0ee" }));
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, H, (14 + BACK) / 2); scene.add(ceil);
  const lamp = new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false, fog: false });
  for (let z = 12; z > BACK; z -= 3.4) { box(1.5, 0.03, 0.35, 0, H - 0.02, z, lamp); for (const x of [-8, 8]) box(2.4, 0.03, 0.4, x, H - 0.02, z, lamp); }
  const WALL = "#f1ede5";
  for (const s of [-1, 1]) box(0.2, H, 14 - BACK, s * 13.1, H / 2, (14 + BACK) / 2, WALL, true);
  box(26, H, 0.2, 0, H / 2, 14.1, WALL, true); box(26, H, 0.2, 0, H / 2, BACK - 0.1, WALL, true);
  // lobby side walls
  for (const s of [-1, 1]) box(5, H, 0.2, s * 10.5, H / 2, 0, WALL, true);

  // ── Lobby ──
  disc(0, 7, 2.4, "#1c9c57", "#d9443a");
  flat(sign(data.brand.toUpperCase(), "Long videos · Shorts & Reels · pictures", "#1c9c57", 1600, 300), 4.6, 0.86, -6.4, 2.35, 0.12, 0);
  flat(sign("TODAY", data.today, "#d98e12", 1600, 300), 4.6, 0.86, 6.4, 2.35, 0.12, 0);
  screen({ img: data.latest.img, cap: data.latest.cap, tag: "LATEST OUT" }, 3.6, 2.02, -12.94, 1.9, 7, Math.PI / 2, () => on.video(data.latest));
  const lb = flat(board("Last 28 days", data.stats, "#1c9c57"), 2.5, 2.08, 12.96, 1.75, 7, -Math.PI / 2); lb.userData.tap = () => on.jump("numbers"); clickable.push(lb);
  for (const s of [-1, 1]) { plant(s * 3.4, 0.7); plant(s * 12.4, 13.3); plant(s * 12.4, 0.8); }
  box(3, 1.05, 0.7, 6.5, 0.52, 11, "#c8a978", true);

  // ── People ──
  const movers = [];
  const clip = (g, n) => g.animations.find((a) => a.name === n);
  const person = (name, shirt, hair, x, z, yaw, anim) => {
    const root = new THREE.Group(); root.position.set(x, 0, z); root.rotation.y = yaw; scene.add(root);
    if (!people) { box(0.4, 1.2, 0.3, 0, 0.6, 0, shirt, false, root); return { root }; }
    const [charG, walkG, sitG] = people;
    const man = SkeletonUtils.clone(charG.scene); root.add(man);
    man.traverse((o) => {
      if (!o.isMesh) return; o.frustumCulled = false;
      if (o.material?.name === "Hair") { o.material = o.material.clone(); o.material.color.set(hair); }
      if (o.material?.name === "Skin" && o.isSkinnedMesh) {
        const g = o.geometry = o.geometry.clone(), sk = o.skeleton; sk.calculateInverses?.();
        const pos = g.attributes.position, bp = new Float32Array(pos.count * 3), v = new THREE.Vector3();
        for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(o.bindMatrix); bp.set([v.x, v.y, v.z], i * 3); }
        const heads = sk.boneInverses.map((inv) => { const p = new THREE.Vector3().setFromMatrixPosition(inv.clone().invert()); return [p.x, p.y, p.z]; });
        g.setAttribute("aKit", new THREE.BufferAttribute(kitMasks({ positions: bp, skinIndex: g.attributes.skinIndex.array, skinWeight: g.attributes.skinWeight.array, boneNames: sk.bones.map((b) => b.name), boneHeads: heads }), 4));
        const m = o.material = o.material.clone();
        const U = { uShirt: { value: new THREE.Color(shirt) }, uLegs: { value: new THREE.Color("#2b303b") }, uShoe: { value: new THREE.Color("#17181b") } };
        m.customProgramCacheKey = () => "office-clothes";
        m.onBeforeCompile = (s) => {
          Object.assign(s.uniforms, U);
          s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aKit;\nvarying vec4 vKit;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvKit = aKit;");
          s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec4 vKit; uniform vec3 uShirt; uniform vec3 uLegs; uniform vec3 uShoe;")
            .replace("#include <color_fragment>", `#include <color_fragment>
            { vec4 c = clamp(vKit / max(fwidth(vKit), vec4(1e-4)) + 0.5, 0.0, 1.0);
              float shirt = c.x, legs = max(c.y, c.z) * (1.0 - shirt), shoe = c.w;
              diffuseColor.rgb = mix(diffuseColor.rgb, uShirt, shirt);
              diffuseColor.rgb = mix(diffuseColor.rgb, uLegs, legs);
              diffuseColor.rgb = mix(diffuseColor.rgb, uShoe, shoe); }`);
        };
      }
    });
    const mixer = new THREE.AnimationMixer(man);
    const c = clip(anim.startsWith("Walk") || anim === "Idle_Loop" ? walkG : sitG, anim);
    if (c) { const a = mixer.clipAction(c); a.time = Math.random() * c.duration; a.play(); }
    movers.push({ mixer, root });
    return { root };
  };
  const tags = [];
  const tag = (name, role, col) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(512, 150, (g) => {
      g.fillStyle = "rgba(16,20,27,.93)"; g.fillRect(0, 0, 512, 150); g.fillStyle = col; g.fillRect(0, 0, 12, 150);
      g.fillStyle = "#fff"; g.textBaseline = "middle"; g.textAlign = "center"; g.font = `800 58px ${F}`; g.fillText(name, 262, 52, 470);
      g.fillStyle = col === "#23304a" ? "#9fb6e8" : col; g.font = `600 38px ${F}`; g.fillText(role, 262, 110, 470);
    }), toneMapped: false, fog: false }));
    s.scale.set(0.62, 0.182, 1); scene.add(s); tags.push(s); return s;
  };
  const HAIRS = ["#2a1c12", "#6b4220", "#141010", "#a5722f"];
  let seed = 0;
  /** A desk with someone at it. The sitter faces `yaw` (0 = +z). */
  const desk = (x, z, yaw, col, bot, room, seatNo) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = yaw; scene.add(g);
    const b = (w, h, d, px, py, pz, c) => box(w, h, d, px, py, pz, c, false, g);
    b(1.5, 0.05, 0.7, 0, 0.74, 0.68, "#d9b98a");
    for (const s of [-1, 1]) b(0.06, 0.72, 0.64, s * 0.71, 0.36, 0.68, "#2a2f38");
    b(0.48, 0.07, 0.48, 0, 0.44, -0.2, "#262b35"); b(0.46, 0.52, 0.07, 0, 0.8, -0.56, "#262b35"); b(0.1, 0.07, 0.18, 0, 0.44, -0.48, "#262b35"); b(0.07, 0.42, 0.07, 0, 0.22, -0.12, "#262b35");
    b(0.08, 0.2, 0.05, 0, 0.86, 0.94, "#14181f"); b(0.72, 0.42, 0.035, 0, 1.15, 0.92, "#14181f");
    const mon = flat(tex(256, 144, (c) => { c.fillStyle = "#1b2432"; c.fillRect(0, 0, 256, 144); c.fillStyle = col; c.fillRect(0, 0, 256, 20); c.fillStyle = "#5b6b82"; for (let i = 0; i < 6; i++) c.fillRect(16, 38 + i * 17, 90 + ((i * 53) % 130), 7); }), 0.67, 0.37, 0, 1.15, 0.9, Math.PI, g);
    b(0.4, 0.02, 0.14, 0, 0.775, 0.5, "#30353f"); b(0.09, 0.1, 0.09, 0.5, 0.82, 0.6, col);
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    const cx = x + fx * 0.3, cz = z + fz * 0.3, across = Math.abs(fx) > 0.5;
    walls.push({ x0: cx - (across ? 0.75 : 0.8), x1: cx + (across ? 0.75 : 0.8), z0: cz - (across ? 0.8 : 0.75), z1: cz + (across ? 0.8 : 0.75) });
    const hit = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.6, 1.4), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.set(x + fx * 0.15, 0.8, z + fz * 0.15); scene.add(hit);
    if (!bot) {
      const use = () => on.bot({ pc: true, room, seat: seatNo });
      const t = tag("Free computer", "leave Claude a job", "#1c9c57"); t.position.set(x, 1.62, z);
      hit.userData.tap = use; t.userData.tap = use; clickable.push(hit, t); return;
    }
    person(bot.name, col, HAIRS[seed++ % 4], x - fx * 0.05, z - fz * 0.05, yaw, seed % 2 ? "Sitting_Idle_Loop" : "Sitting_Talking_Loop");
    const t = tag(bot.name, "what it's on", col); t.position.set(x, 1.8, z);
    hit.userData.tap = () => on.bot(bot, col); t.userData.tap = hit.userData.tap; clickable.push(hit, t);
  };

  // ── Rooms off the corridor ──
  const glass = new THREE.MeshBasicMaterial({ color: "#bfe4ff", transparent: true, opacity: 0.12, depthWrite: false });
  for (const r of ROOMS.filter((r) => r.side)) {
    const s = r.side, z1 = -r.row * LEN, z0 = z1 - LEN, mid = z1 - LEN / 2, d = data.rooms[r.k];
    const inward = -s * Math.PI / 2; // facing back towards the corridor
    // glass front with a door in the middle
    for (const [a, b] of [[z1, mid + 1.4], [mid - 1.4, z0]]) {
      const len = a - b, c = (a + b) / 2;
      box(0.06, 2.6, len, s * 3, 1.3, c, glass, true);
      for (let q = b; q <= a + 0.01; q += len / 3) box(0.09, 2.6, 0.07, s * 3, 1.3, q, "#1a1e26");
      box(0.1, 0.09, len, s * 3, 0.05, c, "#1a1e26"); box(0.1, 0.06, len, s * 3, 1.05, c, "#1a1e26");
    }
    box(0.16, H - 2.6, LEN, s * 3, 2.6 + (H - 2.6) / 2, mid, "#d9d4ca");
    flat(sign(r.n.toUpperCase(), r.sub, r.col), 2.8, 0.7, s * 2.9, 2.97, mid, inward);
    const blade = (yaw, dz) => flat(sign(r.n, "", r.col, 768, 192), 1.7, 0.42, s * 2.05, 2.72, mid + 1.5 + dz, yaw);
    blade(0, 0.006); blade(Math.PI, -0.006);
    box(0.06, 0.08, 10 * 0.98, s * 2.98, 2.62, mid, r.col);
    // walls between rooms
    box(10, H, 0.16, s * 8, H / 2, z0, WALL, true);
    // coloured back wall and carpet
    box(0.05, H, LEN - 0.16, s * 12.97, H / 2, mid, r.col);
    const carpet = box(9.9, 0.02, LEN - 0.2, s * 8, 0.005, mid, "#6d7480"); carpet.receiveShadow = false;
    disc(s * 6.2, mid, 1.5, r.col, r.col);
    // big screen and two side screens on the back wall
    const bx = s * 12.9;
    const tall = d.tall;
    if (tall) d.screens.slice(0, 5).forEach((it, i) => screen(it, 1.05, 1.86, bx, 1.85, mid + s * (i - 2) * 1.35, inward, () => on.video(it)));
    else {
      screen(d.screens[0], 3.8, 2.14, bx, 1.85, mid, inward, () => on.video(d.screens[0]));
      d.screens.slice(1, 3).forEach((it, i) => screen(it, 2.1, 1.18, bx, 1.75, mid + s * (i ? 3.2 : -3.2), inward, () => on.video(it)));
    }
    // wallboard on the near side wall, second board on the far one
    const b1 = flat(board(d.board[0], d.board[1], r.col), 2.5, 2.08, s * 8.6, 1.75, z0 + 0.1, 0); b1.userData.tap = () => on.room(r.k); clickable.push(b1);
    const b2 = flat(board(d.board2[0], d.board2[1], r.col), 2.5, 2.08, s * 8.6, 1.75, z1 - 0.1, Math.PI); b2.userData.tap = () => on.room(r.k); clickable.push(b2);
    // desks face the back wall
    const yaw = s * Math.PI / 2;
    [mid - 1.8, mid + 1.8].forEach((dz, i) => desk(s * 9.4, dz, yaw, r.col, d.bots[i], r.k, i));
    plant(s * 3.6, z1 - 0.6); plant(s * 12.4, z0 + 0.6);
  }

  // ── Which channel you are walking into ──
  const banner = (z, title, sub, col) => { box(6, 0.62, 0.08, 0, 3.08, z, "#11141a"); flat(sign(title, sub, col, 1600, 170), 5.9, 0.62, 0, 3.08, z + 0.05, 0); };
  banner(0.2, `${data.brand.toUpperCase()} · VIDEOS`, "Long videos on the left · Shorts & Reels on the right", "#e23b30");
  banner(-10.2, `${data.brand.toUpperCase()} · POSTS AND IDEAS`, "Statics on the left · Research on the right", "#8c52d6");
  banner(-30.2, "THE TEAM", `${data.names.mikey} on the left · ${data.names.leo} on the right`, "#2b9fb5");
  banner(-20.2, "SECOND ACCOUNTS · REVIEW", "Second accounts on the left · Review on the right", "#1f9d6b");
  // a standards manager standing in every room
  for (const r of ROOMS.filter((r) => r.side)) {
    const list = data.std[r.k]; if (list && !list.length) continue; const pct = list ? Math.round(100 * list.filter((c) => c[0]).length / list.length) : null;
    const x = r.side * 7.6, z = -r.row * LEN - LEN / 2 - r.side * 1.3, tap = () => on.room(r.k);
    person("Manager", "#eceff3", HAIRS[r.row], x, z, -r.side * Math.PI / 2, "Idle_FoldArms_Loop");
    const t = tag(pct === null ? "Standards" : `Standards ${pct}%`, "room manager", pct === null ? "#7b8494" : pct >= 85 ? "#1c9c57" : pct >= 50 ? "#d98e12" : "#d9443a");
    t.position.set(x, 2.05, z); t.userData.tap = tap; clickable.push(t);
    const hit = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.9, 0.7), new THREE.MeshBasicMaterial({ visible: false })); hit.position.set(x, 0.95, z); hit.userData.tap = tap; scene.add(hit); clickable.push(hit);
    walls.push({ x0: x - 0.25, x1: x + 0.25, z0: z - 0.25, z1: z + 0.25 });
  }

  // ── Manager's office at the far end ──
  for (const s of [-1, 1]) { box(1.4, 2.6, 0.06, s * 2.3, 1.3, END, glass, true); box(0.08, 2.6, 0.08, s * 1.6, 1.3, END, "#1a1e26"); }
  box(6, H - 2.6, 0.18, 0, 2.6 + (H - 2.6) / 2, END, "#d9d4ca");
  flat(sign("MEETING ROOM", "Say it, it becomes jobs", "#5b7fd6"), 2.8, 0.7, 0, 2.97, END + 0.11, 0);
  box(17.8, 0.02, 9.8, 0, 0.006, (END + BACK) / 2, "#3f4a63");
  box(4.4, 0.09, 1.7, 0, 0.75, END - 5.4, "#6b4a2f", true);
  for (const s of [-1, 1]) box(0.14, 0.72, 1.3, s * 1.8, 0.36, END - 5.4, "#23272f");
  for (const x of [-1.4, 0, 1.4]) for (const s of [-1, 1]) { box(0.5, 0.08, 0.5, x, 0.46, END - 5.4 + s * 1.15, "#1f242d"); box(0.5, 0.55, 0.08, x, 0.78, END - 5.4 + s * 1.4, "#1f242d"); }
  const meet = () => on.bot({ meet: true });
  const rp = flat(board("This morning", data.report, "#5b7fd6"), 4.2, 3, 0, 1.75, BACK + 0.03, 0); rp.userData.tap = meet; clickable.push(rp);
  const th = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.6, 1.7), new THREE.MeshBasicMaterial({ visible: false })); th.position.set(0, 0.9, END - 5.4); th.userData.tap = meet; scene.add(th); clickable.push(th);
  const mt = tag("Tap the table", "hold a meeting", "#5b7fd6"); mt.position.set(0, 1.45, END - 5.4); mt.userData.tap = meet; clickable.push(mt);
  desk(-6.5, END - 6, Math.PI / 2, "#23304a", data.manager);
  data.posters.slice(0, 8).forEach((p, i) => screen({ img: p.img }, 0.9, 1.6, (i < 4 ? -1 : 1) * (4.2 + (i % 4) * 1.4), 1.7, BACK + 0.05, 0, () => on.video(p)));
  for (const s of [-1, 1]) plant(s * 12.3, BACK + 0.8);
  // posters along the lobby back wall
  data.posters.slice(0, 7).forEach((p, i) => screen({ img: p.img }, 0.95, 1.69, (i - 3) * 1.5, 1.8, 13.94, Math.PI, () => on.video(p)));

  // two people wandering the corridor
  const walkers = [["Runner", "#eceff3", 8, 0.9], ["Intern", "#30353f", -18, -0.9]].map(([n, c, z, x], i) => ({ m: person(n, c, HAIRS[i + 1], x, z, i ? 0 : Math.PI, "Walk_Loop"), dir: i ? 1 : -1 }));

  // ── You ──
  const me = { x: 0, z: 11.5, yaw: 0, pitch: -0.04 };
  let goal = null, stick = { x: 0, y: 0 };
  const keys = new Set();
  const blocked = (x, z) => walls.some((w) => x > w.x0 - BODY && x < w.x1 + BODY && z > w.z0 - BODY && z < w.z1 + BODY);
  const go = (k) => {
    const r = ROOMS.find((r) => r.k === k); goal = null;
    if (k === "lobby") Object.assign(me, { x: 0, z: 11.5, yaw: 0 });
    else if (k === "boss") Object.assign(me, { x: 0, z: END - 1.3, yaw: 0 });
    else Object.assign(me, { x: r.side * (el.clientWidth < el.clientHeight ? 3.3 : 4.4), z: -r.row * LEN - LEN / 2, yaw: -r.side * Math.PI / 2 });
    me.pitch = -0.03; move(0);
  };
  const move = (dt) => {
    const k = (a, b) => (keys.has(a) || keys.has(b) ? 1 : 0);
    let f = k("KeyW", "ArrowUp") - k("KeyS", "ArrowDown") - stick.y, side = k("KeyD", "KeyD") - k("KeyA", "KeyA") + stick.x;
    me.yaw += (k("ArrowLeft", "KeyQ") - k("ArrowRight", "KeyE")) * dt * 2;
    const sp = 3.6 * dt;
    let dx = (-Math.sin(me.yaw) * f + Math.cos(me.yaw) * side) * sp;
    let dz = (-Math.cos(me.yaw) * f - Math.sin(me.yaw) * side) * sp;
    if (goal && (f || side)) goal = null;
    if (goal) { const gx = goal.x - me.x, gz = goal.z - me.z, d = Math.hypot(gx, gz); if (d < 0.15) goal = null; else { dx = gx / d * sp; dz = gz / d * sp; } }
    const a = !blocked(me.x + dx, me.z); if (a) me.x += dx;
    const b = !blocked(me.x, me.z + dz); if (b) me.z += dz;
    if (goal && !a && !b) goal = null;
    camera.position.set(me.x, EYE, me.z); camera.rotation.set(me.pitch, me.yaw, 0);
  };
  const typing = () => ["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement?.tagName || "");
  const down = (e) => { if (!typing() && !on.busy()) { keys.add(e.code); if (e.code.startsWith("Arrow")) e.preventDefault(); } };
  const up = (e) => keys.delete(e.code);
  addEventListener("keydown", down); addEventListener("keyup", up);
  addEventListener("blur", () => keys.clear());
  let drag = null;
  const ray = new THREE.Raycaster();
  const pick = (e) => {
    const r = cv.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
    const hit = ray.intersectObjects(clickable, false)[0];
    return hit && hit.distance < 14 ? hit.object : null;
  };
  cv.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, y: e.clientY, far: 0, id: e.pointerId }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener("pointermove", (e) => {
    if (!drag || drag.id !== e.pointerId) { if (!drag) cv.style.cursor = pick(e) ? "pointer" : "grab"; return; }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.far += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY;
    me.yaw -= dx * 0.005; me.pitch = Math.max(-0.7, Math.min(0.6, me.pitch - dy * 0.004));
  });
  cv.addEventListener("pointercancel", () => (drag = null));
  cv.addEventListener("pointerup", (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const tap = drag.far < 10; drag = null; if (!tap) return;
    const o = pick(e); if (o) return o.userData.tap();
    const p = new THREE.Vector3(); if (ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), p) && p.distanceTo(camera.position) < 18) goal = { x: p.x, z: p.z };
  });
  const size = () => {
    const w = el.clientWidth || 1, h = el.clientHeight || 1;
    renderer.setSize(w, h); camera.aspect = w / h; camera.fov = w < h ? 82 : 66; camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(size); ro.observe(el); size();
  let last = performance.now(), where = "";
  const frame = (t) => {
    const dt = Math.max(0, Math.min(0.05, (t - last) / 1000)); last = t;
    move(dt);
    for (const m of movers) m.mixer.update(dt);
    for (const w of walkers) { const p = w.m.root.position; p.z += w.dir * dt * 1.1; if (p.z > 12) w.dir = -1; if (p.z < END + 2) w.dir = 1; w.m.root.rotation.y = w.dir > 0 ? 0 : Math.PI; }
    const r = me.z > 0 ? "lobby" : me.z < END ? "boss" : Math.abs(me.x) < 3 ? "" : ROOMS.find((r) => r.side === Math.sign(me.x) && r.row === Math.floor(-me.z / LEN))?.k || "";
    if (r !== where) { where = r; on.where(r); }
    for (const s of tags) s.visible = s.position.distanceTo(camera.position) > 2;
    renderer.render(scene, camera);
  };
  move(0);
  renderer.setAnimationLoop(frame);
  return {
    go,
    dispose() { renderer.setAnimationLoop(null); ro.disconnect(); removeEventListener("keydown", down); removeEventListener("keyup", up); renderer.dispose(); renderer.forceContextLoss(); cv.remove(); },
    stick(x, y) { stick = { x, y }; },
    pause(p) { keys.clear(); stick = { x: 0, y: 0 }; renderer.setAnimationLoop(p ? null : frame); },
    people: !!people,
  };
}
