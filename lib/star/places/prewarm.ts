/**
 * WARM THE NEXT PLACE DURING THE WAIT (lag plan item H, 28 Nov 2026).
 *
 * Harry, 28 Nov: "we have to get really smart about how we are gonna stop lag."
 *
 * `prewarm(place)` gets a place ready before you walk in: its files downloaded (preloadScene, one at
 * a time, low priority), and, when the shared model cache is on (?modelcache=1; off by default, see
 * three3d/modelCache.ts for the measure), its models PARSED into it, so the place gets a copy at once.
 *
 * For the transition clips between places (components/star/loading, cutscene): call
 * `prewarm("shop")` the moment a clip towards the shop starts. It is free when already done, never
 * throws, and resolves when the work is in (callers may ignore it).
 *
 * Rules (from the plan, so a phone's battery is not spent on places nobody enters):
 *   - only ONE place parses at a time: a new prewarm stops the last one's parsing (its files, already
 *     queued one at a time behind the page's own, still arrive: preloadScene has no cancel);
 *   - nothing on Save-Data or 2G (preloadAllowed);
 *   - models only, one at a time, each when the page is idle; never the packed KTX2 twins (their
 *     loader needs the place's own renderer) and never the shaders (they need the place's own lights
 *     and materials: the place's own warmUp still builds them behind its loading cover).
 * Measured: tests/star/modelCache.mts (a parsed file is not parsed again); times in modelCache.ts.
 */
import { preloadScene, preloadAllowed, placeFiles, loadGltfCached, type Scene3dName } from "../three3d/perf";
import { modelKept, modelCacheOn } from "../three3d/modelCache";

export type PrewarmPlace = Scene3dName;

let current: { place: PrewarmPlace; stop: boolean } | null = null;
const done = new Set<PrewarmPlace>();

const idle = () => new Promise<void>((res) => {
  const ric = (globalThis as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
  if (ric) ric(() => res(), { timeout: 2000 }); else setTimeout(res, 200);
});

let loaderP: Promise<{ loadAsync(url: string): Promise<unknown>; parseAsync(data: ArrayBuffer, path: string): Promise<unknown> }> | null = null;
function prewarmLoader() {
  loaderP ??= (async () => {
    const [{ GLTFLoader }, { DRACOLoader }, { withMeshopt }] = await Promise.all([
      import("three/examples/jsm/loaders/GLTFLoader.js"), import("three/examples/jsm/loaders/DRACOLoader.js"), import("../three3d/meshopt"),
    ]);
    const draco = new DRACOLoader();
    draco.setDecoderPath("/star/shop3d/draco/");
    draco.setDecoderConfig({ type: "wasm" });
    const loader = new GLTFLoader();
    loader.setDRACOLoader(draco);
    return withMeshopt(loader);
  })();
  return loaderP;
}

/** Get `place` ready before you enter it: files downloaded, models parsed. Free if done; never throws. */
export async function prewarm(place: PrewarmPlace): Promise<void> {
  if (typeof window === "undefined" || !preloadAllowed()) return;
  if (done.has(place)) return;
  if (current && current.place !== place) current.stop = true;
  const me = { place, stop: false };
  current = me;
  try {
    await preloadScene(place);
    if (!modelCacheOn()) { done.add(place); return; } // parsing ahead only pays with the cache on
    const models = placeFiles(place).filter((u) => u.endsWith(".glb") && !u.endsWith(".ktx2.glb"));
    const loader = await prewarmLoader();
    for (const url of models) {
      if (me.stop) return;
      if (modelKept(url)) continue;
      await idle();
      if (me.stop) return;
      await loadGltfCached(loader, url).catch(() => null);
    }
    done.add(place);
  } catch { /* a warm-up that fails just leaves the place to load as before */ }
  finally { if (current === me) current = null; }
}

/** Which place is warming now (the Test Area, tests). */
export const prewarming = () => current?.place ?? null;
