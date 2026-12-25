// v81 covers, the drawing part: one of the game's own 3D men on a round patch of ground, see-through round it.
// Same body, clips, kit paint, ball and light colours as the game (lib/star). Bundled and opened by cover_men.mjs.
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import { withMeshopt } from "@/lib/star/three3d/meshopt";
import { loadPeople3d, makePerson3d, dressPerson3d, poseClips } from "@/lib/star/people3d";
import { loadMocap, addClips } from "@/lib/star/three3d/footballAnims";
import { solveArm, setBoneWorldQuat } from "@/lib/star/signing3dRig";
import { makeRealBall } from "@/lib/star/three3d/realBall";

const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
function groundPicture(kind) {
  const c = document.createElement("canvas"); c.width = c.height = 1024; const g = c.getContext("2d");
  if (kind === "grass") {
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#2f9a2b" : "#278322"; g.fillRect(i * 128, 0, 128, 1024); }
    for (let i = 0; i < 26000; i++) { g.fillStyle = `rgba(${rnd() < .5 ? "10,50,8" : "150,230,110"},${.05 + rnd() * .1})`; g.fillRect(rnd() * 1024, rnd() * 1024, 2, 5 + rnd() * 6); }
  } else if (kind === "ice") {
    g.fillStyle = "#c3d8e6"; g.fillRect(0, 0, 1024, 1024); g.lineCap = "round";
    for (let i = 0; i < 46; i++) { g.strokeStyle = `rgba(255,255,255,${.25 + rnd() * .4})`; g.lineWidth = 1.5 + rnd() * 3; g.beginPath(); g.arc(rnd() * 1024, rnd() * 1024, 90 + rnd() * 420, rnd() * 6.3, rnd() * 6.3 + .5 + rnd()); g.stroke(); }
  } else { g.fillStyle = "#7a1a20"; g.fillRect(0, 0, 1024, 1024); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}

let kit = null;
window.shot = async (S) => {
  const loader = await withMeshopt(new GLTFLoader());
  kit ??= Promise.all([loadPeople3d(loader, "anims"), loadPeople3d(loader, "player", "new"), loadMocap(loader)]);
  const [anims, body, mocap] = await kit;
  const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(S.w, S.h); r.setClearColor(0, 0);
  r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = S.exposure ?? 1.25; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
  let prize = null; const scene = new T.Scene(), cam = new T.PerspectiveCamera(S.cam.fov, S.w / S.h, .1, 60); cam.position.set(...S.cam.pos); cam.lookAt(...S.cam.look);
  scene.add(new T.HemisphereLight(0xffffff, 0x8090a0, 1.1));
  const key = new T.DirectionalLight(0xfff4e2, 2.6); key.position.set(-3, 6, 5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 1, far: 16 }); key.shadow.bias = -.0005; key.shadow.radius = 5; scene.add(key);
  const rim = new T.DirectionalLight(0xdfeaff, 1.6); rim.position.set(3.5, 4, -4); scene.add(rim);
  if (S.ground) {
    const g = new T.Mesh(new T.CylinderGeometry(S.ground.r, S.ground.r * .985, .09, 128), [new T.MeshStandardMaterial({ color: S.ground.side, roughness: .9 }), new T.MeshStandardMaterial({ map: groundPicture(S.ground.kind), roughness: S.ground.kind === "ice" ? .35 : .95 }), new T.MeshStandardMaterial({ color: S.ground.side })]);
    g.position.y = -.045; g.receiveShadow = true; scene.add(g);
  }
  const M = S.man, p = makePerson3d(T, SkeletonUtils, body, anims, { outline: .0045, castShadow: true, who: M.who, toonHead: M.head });
  dressPerson3d(T, p, { skin: M.skin, hair: M.hair, kit: M.kit, number: null, badge: null, accessories: M.gloves ? [{ slot: "hands", color: M.gloves }, { slot: "arms", color: M.kit.shirt }] : undefined });
  if (mocap) addClips(T, p, mocap);
  p.root.updateMatrixWorld(true); const restHead = p.bones.Head.getWorldQuaternion(new T.Quaternion());   // his head as modelled: facing straight ahead
  for (const a of Object.values(p.actions)) a.play();
  scene.add(p.root); p.root.rotation.y = ((M.turn ?? 0) * Math.PI) / 180; p.root.position.set(...(M.pos ?? [0, 0, 0]));
  const act = p.actions[M.clip]; if (!act) throw new Error("no clip " + M.clip + " in " + Object.keys(p.actions).join(" "));
  poseClips(p, [[M.clip, M.at * act.getClip().duration, 1]]);
  if (M.pin !== false) { p.bones.Hips.position.x = 0; p.bones.Hips.position.z = 0; p.root.updateMatrixWorld(true); }   // the clips travel; he stays on his patch
  if (M.face) {   // [turn, nod, how much]: where he looks, whatever the clip does with his head
    const [yaw, nod, w] = M.face, cur = p.bones.Head.getWorldQuaternion(new T.Quaternion()), want = new T.Quaternion().setFromEuler(new T.Euler((nod * Math.PI) / 180, (yaw * Math.PI) / 180, 0, "YXZ")).multiply(restHead);
    setBoneWorldQuat(T, p.bones.Head, cur.slerp(want, w ?? 1));
  }
  const wpos = (o) => o.getWorldPosition(new T.Vector3()); let hold = null;
  if (M.lift) {   // both hands up over his head, as he lifts a trophy in the awards room (awardsNight3d.ts liftUp)
    const q = p.root.quaternion, fwd = new T.Vector3(0, 0, 1).applyQuaternion(q), left = new T.Vector3(1, 0, 0).applyQuaternion(q); hold = new T.Vector3();
    for (const [s, o] of [["Left", 1], ["Right", -1]]) {
      const up = p.bones[s + "Arm"], lo = p.bones[s + "ForeArm"], ha = p.bones[s + "Hand"], w = wpos(up).add(new T.Vector3(0, M.lift.up ?? .46, 0)).addScaledVector(left, -o * (M.lift.in ?? .06)).addScaledVector(fwd, .08);
      solveArm(T, up, lo, ha, w, left.clone().multiplyScalar(o * .8).addScaledVector(fwd, -.4), 1); p.root.updateMatrixWorld(true); hold.add(wpos(ha));
    }
    hold.multiplyScalar(.5);
  }
  if (S.ball) { const b = makeRealBall(T, S.ball.r ?? .11); b.position.set(...S.ball.pos); b.rotation.set(...(S.ball.rot ?? [0, 0, 0])); b.castShadow = true; scene.add(b); }
  if (S.prize && hold) {
    const t = await new T.TextureLoader().loadAsync(S.prize.src); t.colorSpace = T.SRGBColorSpace; const h = S.prize.h, w = h * t.image.width / t.image.height;
    const m = prize = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false })); m.position.copy(hold).add(new T.Vector3(S.prize.dx ?? 0, h / 2 + (S.prize.dy ?? 0), S.prize.dz ?? -.02));
    scene.add(m);
  }
  r.render(scene, cam); r.render(scene, cam); const png = r.domElement.toDataURL("image/png"); let over = null;
  if (prize) { scene.traverse((o) => { if (o.isMesh && o !== prize) for (const m of [].concat(o.material)) m.colorWrite = false; }); r.render(scene, cam); over = r.domElement.toDataURL("image/png"); }   // the trophy alone, less what his hands cover: the red ring goes behind it
  const at = (v) => { const q = v.clone().project(cam); return [((q.x + 1) / 2) * S.w, ((1 - q.y) / 2) * S.h]; };
  const out = { png, over, head: at(wpos(p.bones.Head)), hips: at(wpos(p.bones.Hips)), feet: at(new T.Vector3(...(M.pos ?? [0, 0, 0]))), hold: hold && at(hold), toonHead: p.toonHead, build: p.toon };
  r.dispose(); r.forceContextLoss(); return out;
};
window.ready81 = true;
