/**
 * ONE PARSE PER MODEL FILE PER SESSION (lib/star/three3d/modelCache.ts, lag plan item D, 28 Nov 2026).
 * A second load of the same file is not parsed again; every caller gets its own copy that it can
 * change or dispose without touching the next one; pictures are shared, not decoded twice; the cap
 * drops the oldest; ?modelcache=0 turns it off.
 *   npx tsx tests/star/modelCache.mts
 */
import * as T from "three";

const g = globalThis as any;
g.window = { location: { search: "?modelcache=1" }, addEventListener() {}, removeEventListener() {} };
const M = await import("../../lib/star/three3d/modelCache");
const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };

let parses = 0;
const makeFile = (px = 64) => async () => {
  parses++;
  const tex = new T.DataTexture(new Uint8Array(px * px * 4), px, px);
  const mat = new T.MeshStandardMaterial({ color: "#ff0000", map: tex });
  const geo = new T.BoxGeometry(1, 1, 1);
  const root = new T.Group(); root.name = "root";
  const a = new T.Mesh(geo, mat); a.name = "a";
  const b = new T.Mesh(geo, mat); b.name = "b"; // shares geometry and material, as a glTF can
  root.add(a, b);
  const clip = new T.AnimationClip("idle", 1, [new T.NumberKeyframeTrack("a.position[x]", [0, 1], [0, 1])]);
  return { scene: root, scenes: [root], animations: [clip], asset: { version: "2.0" } };
};

// off by default (the measure in modelCache.ts): a page that says nothing parses as before
g.window.location = { search: "" };
check(M.modelCacheOn() === false, "the shared model cache is off unless the page asks (?modelcache=1)");
g.window.location = { search: "?modelcache=1" };
const t0 = performance.now();
const one: any = await M.sharedParse("/star/x.glb", makeFile());
const two: any = await M.sharedParse("/star/x.glb", makeFile());
check(parses === 1, `the file is parsed once (parsed ${parses} times)`);
check(M.modelCacheStats.hits === 1 && M.modelCacheStats.misses === 1, `one miss, one hit (${M.modelCacheStats.misses}/${M.modelCacheStats.hits})`);
check(one.scene !== two.scene && one.scene.children[0] !== two.scene.children[0], "each caller gets its own objects");
check(one.scene.children.length === 2 && two.scene.getObjectByName("b"), "the copy has the same parts, same names");
const [a1, b1] = one.scene.children, [a2] = two.scene.children;
check(a1.geometry !== a2.geometry && a1.material !== a2.material, "own geometry and material per copy");
check(a1.geometry === b1.geometry && a1.material === b1.material, "what the file shares stays shared inside one copy");
check(a1.material.map !== a2.material.map && a1.material.map.source === a2.material.map.source, "own texture, the same decoded picture (not decoded twice)");
// a place changes and disposes its copy: the next copy is as the file was
a1.material.color.set("#00ff00");
a1.geometry.translate(5, 0, 0);
one.animations[0].name = "renamed";
one.scene.children[0].removeFromParent();
a1.geometry.dispose(); a1.material.dispose();
const three: any = await M.sharedParse("/star/x.glb", makeFile());
check(three.scene.children.length === 2, "a part moved out of one copy is still in the next");
check(three.scene.children[0].material.color.getHexString() === "ff0000", `a recolour does not leak (${three.scene.children[0].material.color.getHexString()})`);
three.scene.children[0].geometry.computeBoundingBox();
check(Math.abs(three.scene.children[0].geometry.boundingBox.min.x + 0.5) < 1e-6, "a moved geometry does not leak");
check(three.animations[0].name === "idle" && three.animations[0] !== two.animations[0], "own clips, names as in the file");
check(parses === 1, "still one parse");
// two callers at once share one parse
parses = 0;
await Promise.all([M.sharedParse("/star/y.glb", makeFile()), M.sharedParse("/star/y.glb", makeFile())]);
check(parses === 1, `two loads at the same time parse once (${parses})`);
// the cap: a phone keeps at most MODEL_CACHE_MB, oldest first
M.clearModelCache();
M.setModelCacheCapForTest(M.MODEL_CACHE_MB.phone);
const big = 1024; // 1024 x 1024 x 4 = 4 MB a picture
for (let i = 0; i < 20; i++) await M.sharedParse(`/star/big${i}.glb`, makeFile(big));
check(M.modelCacheStats.bytes <= M.MODEL_CACHE_MB.phone * 1024 * 1024, `kept parses stay under the phone cap (${(M.modelCacheStats.bytes / 1048576).toFixed(1)} MB of ${M.MODEL_CACHE_MB.phone})`);
check(!M.modelKept("/star/big0.glb") && M.modelKept("/star/big19.glb"), "the oldest went first, the newest stayed");
M.setModelCacheCapForTest(null);
// off switch
g.window.location = { search: "?modelcache=0" };
parses = 0;
await M.sharedParse("/star/big19.glb", makeFile());
check(parses === 1, "?modelcache=0: parsed as before");
const ms = performance.now() - t0;

if (problems.length) { console.log("FAIL\n - " + problems.join("\n - ")); process.exit(1); }
console.log(`modelCache: all checks passed (${ms.toFixed(0)} ms)`);
