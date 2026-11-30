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
