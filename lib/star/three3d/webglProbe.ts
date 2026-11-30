/**
 * Can this browser make a WebGL context right now? (Mikey, 27 Nov 2026.)
 *
 * His computer's Chrome had switched graphics acceleration off (chrome://gpu
 * said "WebGL: Disabled"), so every 3D screen fell back to the flat drawn one
 * with no word of why. This is the plain yes/no that ThreeDNotice shows the
 * reason from. It makes one tiny context, asks it to let go, and keeps the
 * answer for the page's life: fixing the browser means reopening it anyway.
 */
let answer: boolean | undefined;

export function webglAvailable(): boolean {
  if (answer !== undefined) return answer;
  if (typeof document === "undefined") return true; // server render: no answer, claim none
  answer = webglState() !== "none";
  return answer;
}

/**
 * How the browser draws 3D right now: "gpu" (the graphics chip), "software"
 * (Chrome's slow CPU stand-in, SwiftShader) or "none". Not kept: Mikey's
 * Chrome (30 Nov 2026) ran on the chip, then 5-10 minutes later fell back to
 * software and the garden crawled. A fresh tiny context each call, let go at once.
 */
export type WebglState = "gpu" | "software" | "none";

let firstName: string | undefined;
/** The graphics chip's name as first read on this page ("" if none). Lets the first 3D scene of a first visit pick its quality from the real chip instead of guessing High. */
export function webglRendererName(): string {
  if (firstName === undefined) webglState();
  return firstName ?? "";
}

export function webglState(): WebglState {
  if (typeof document === "undefined") return "gpu";
  try {
    const canvas = document.createElement("canvas");
    const gl = (canvas.getContext("webgl2") || canvas.getContext("webgl")) as WebGLRenderingContext | null;
    if (!gl) return "none";
    let name = "";
    try {
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      name = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || "");
    } catch { /* fine */ }
    if (firstName === undefined) firstName = name;
    try { gl.getExtension("WEBGL_lose_context")?.loseContext(); } catch { /* fine */ }
    return isSoftwareRenderer(name) ? "software" : "gpu";
  } catch {
    return "none";
  }
}

export function isSoftwareRenderer(name: string): boolean {
  return /swiftshader|llvmpipe|softpipe|software|microsoft basic render/i.test(name);
}

/**
 * Should the 3D places show their flat versions because the browser is drawing
 * 3D the slow way? (Mikey, 30 Nov 2026: "yes, build 1".) Software drawing ran
 * the garden at about 1 frame a second on every quality, so the garden, the
 * casino, the 3D phone and the 3D player on Home use their drawn versions.
 * Asked again each time (a restart of the browser can bring the chip back).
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
