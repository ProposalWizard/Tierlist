/**
 * HOW THIS BROWSER DRAWS 3D: "gpu" (the graphics chip), "software" (the browser's slow stand-in) or "none".
 *
 * Mikey, 27 Nov 2026: his computer's Chrome had graphics acceleration off, so every 3D screen fell back to a flat one
 * with no word of why. Harry, 30 Dec 2026 (card E8): "there has to be a fix on our side". What was wrong on our side, all fixed here:
 *
 *   - ONE NO WAS FOR EVER. One refused context (too many open, a graphics driver still restarting) turned 3D off until
 *     the page was opened again. Now a no is asked again, with gentler wishes, after the spare 3D pictures are given back
 *     (gentleContext.ts), and never kept longer than NO_FOR_MS.
 *   - ASKING COST A 3D PICTURE. Every question opened a new one, and some screens asked on every redraw. A phone holds
 *     about 8 open at once and throws the oldest away: the question itself could take the 3D off the screen. Now one
 *     answer is kept, a scene that has just opened its own hands its chip's name in (noteWebgl), and a new one is opened
 *     only when a 3D picture was lost or the answer is old.
 *   - OLD BROWSERS WERE TOLD YES. three.js draws with WebGL 2 only; a browser with just the first WebGL was called able,
 *     and its 3D screens then failed one by one. It is "none" now, and gets the ready-made pictures (lib/star/still3d).
 */
import { freeSpareContexts } from "./gentleContext";

export type WebglState = "gpu" | "software" | "none";

/** A yes is good this long (a lost 3D picture ends it at once): Chrome can fall back to software drawing part way through a visit. */
export const YES_FOR_MS = 120_000;
/** A no is asked again after this long. */
export const NO_FOR_MS = 4_000;

let seen: { state: WebglState; at: number } | null = null;
let firstName: string | undefined;
let listening = false;
/** Questions that opened a 3D picture of their own (the tests and the measuring script read it). */
export const probeStats = { opened: 0 };
if (typeof window !== "undefined") (window as unknown as { __webglProbe?: unknown }).__webglProbe = probeStats;

const now = () => Date.now();
function listen() {
  if (listening || typeof document === "undefined" || !document.addEventListener) return;
  listening = true;
  // (it does not bubble, but it is heard on the way down)
  document.addEventListener("webglcontextlost", () => { seen = null; }, true);
}

export function isSoftwareRenderer(name: string): boolean {
  return /swiftshader|llvmpipe|softpipe|software|microsoft basic render/i.test(name);
}

function nameOf(gl: WebGLRenderingContext | WebGL2RenderingContext): string {
  try {
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    return String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || "");
  } catch { return ""; }
}

function keep(name: string): WebglState {
  if (firstName === undefined) firstName = name;
  seen = { state: isSoftwareRenderer(name) ? "software" : "gpu", at: now() };
  return seen.state;
}

/** A scene has just opened its own 3D picture and read the chip's name: no need to open another to ask. */
export function noteWebgl(name: string): void {
  if (name) { listen(); keep(name); }
}

/** What we ask for, the plainest last: a browser that refuses one can still say yes to the next. */
const WISHES: (WebGLContextAttributes | undefined)[] = [undefined, { antialias: false, depth: false, stencil: false, powerPreference: "low-power", failIfMajorPerformanceCaveat: false }];

function ask(): WebglState {
  for (const wish of WISHES) {
    try {
      const gl = document.createElement("canvas").getContext("webgl2", wish) as WebGL2RenderingContext | null;
      if (!gl || gl.isContextLost()) continue;
      probeStats.opened++;
      const state = keep(nameOf(gl));
      try { gl.getExtension("WEBGL_lose_context")?.loseContext(); } catch { /* fine */ }
      return state;
    } catch { /* the next wish */ }
  }
  return "none";
}

/** How the browser draws 3D right now. Cheap: the kept answer unless it is old or a 3D picture was lost since. */
export function webglState(): WebglState {
  if (typeof document === "undefined") return "gpu"; // server render: no answer, claim nothing
  listen();
  if (seen && now() - seen.at < (seen.state === "none" ? NO_FOR_MS : YES_FOR_MS)) return seen.state;
  let state = ask();
  if (state === "none" && freeSpareContexts()) state = ask();
  if (state === "none") seen = { state, at: now() };
  return state;
}

/** Can this browser draw 3D at all right now? */
export function webglAvailable(): boolean {
  return webglState() !== "none";
}

/** The graphics chip's name as first read on this page ("" if none). Lets the first 3D scene of a first visit pick its quality from the real chip instead of guessing High. */
export function webglRendererName(): string {
  if (firstName === undefined) webglState();
  return firstName ?? "";
}

/**
 * Should the 3D places show their flat versions because the browser is drawing
 * 3D the slow way? (Mikey, 30 Nov 2026: "yes, build 1".) Software drawing ran
 * the garden at about 1 frame a second on every quality, so the garden, the
 * casino, the 3D phone and the 3D player on Home use their still versions.
 *
 * Not for automated browsers (navigator.webdriver): the playtest, bench and
 * filming tools all run on software drawing and must keep their 3D.
 * ?soft3d=flat forces the flat versions there (to test this); ?soft3d=3d
 * keeps 3D on a real slow browser.
 */
export function softwareDrawing(): boolean {
  if (typeof window === "undefined") return false;
  let q: string | null = null;
  try { q = new URLSearchParams(window.location.search).get("soft3d"); } catch { /* fine */ }
  if (q === "3d") return false;
  if (q !== "flat" && navigator.webdriver) return false;
  return webglState() === "software";
}

/** No 3D worth showing here (none, or the slow kind): the ready-made pictures stand in (lib/star/still3d). */
export const lightMode = (): boolean => typeof window !== "undefined" && (!webglAvailable() || softwareDrawing());
