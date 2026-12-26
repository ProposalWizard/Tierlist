/** lib/mb/controls.ts — keyboard, controllers and thumbs, all turned into the same Input. */
import type { Input } from "./sim";
const ONE = { l: ["KeyA"], r: ["KeyD"], j: ["KeyW", "Space"], d: ["KeyS"], f: ["ShiftLeft"], p: ["KeyQ"], g: ["KeyE", "KeyF"], s: ["KeyR", "KeyC"] }, TWO = { l: ["ArrowLeft"], r: ["ArrowRight"], j: ["ArrowUp"], d: ["ArrowDown"], f: ["ShiftRight"], p: ["Backspace", "ControlRight"], g: ["Period", "Slash"], s: ["Comma", "Enter"] };
type Keys = typeof ONE; const USED = new Set([...Object.values(ONE), ...Object.values(TWO)].flat());
export class Controls {
  private down = new Set<string>(); touch = { x: 0, run: false, jump: false, down: false, act: false, puff: false, spin: false }; onPause: () => void = () => {}; /** false while a menu is up, so typing and buttons work */ live = false; private start = false; /** the left mouse button throws, the same as E */ private mouse = false;
  private md = (e: MouseEvent) => { if (this.live && e.button === 0 && !(e.target as Element | null)?.closest?.("button, a, input, .mb-act, .mb-pad, .mb-page")) this.mouse = true; }; private mu = () => { this.mouse = false; };
  private kd = (e: KeyboardEvent) => { if (e.code === "Escape" || e.code === "KeyP") { if (this.live && !e.repeat) this.onPause(); return; } if (!this.live || (e.ctrlKey && e.code !== "ControlRight") || e.metaKey) return; if (USED.has(e.code)) { this.down.add(e.code); e.preventDefault(); } };
  private ku = (e: KeyboardEvent) => { this.down.delete(e.code); }; private clear = () => { this.down.clear(); this.mouse = false; this.touch = { x: 0, run: false, jump: false, down: false, act: false, puff: false, spin: false }; };
  constructor() { window.addEventListener("keydown", this.kd); window.addEventListener("keyup", this.ku); window.addEventListener("blur", this.clear); if (matchMedia("(pointer: fine)").matches) { window.addEventListener("mousedown", this.md); window.addEventListener("mouseup", this.mu); } }
  release() { this.clear(); }
  dispose() { window.removeEventListener("keydown", this.kd); window.removeEventListener("keyup", this.ku); window.removeEventListener("blur", this.clear); window.removeEventListener("mousedown", this.md); window.removeEventListener("mouseup", this.mu); }
  private keys(k: Keys): Input { const d = (l: string[]) => l.some((c) => this.down.has(c)); return { x: (d(k.r) ? 1 : 0) - (d(k.l) ? 1 : 0), jump: d(k.j), run: d(k.f), down: d(k.d), puff: d(k.p), act: d(k.g), spin: d(k.s) }; }
  private pads(): Input[] { let l: (Gamepad | null)[] = []; try { l = Array.from(navigator.getGamepads?.() ?? []); } catch { /* not allowed here */ } const on = l.filter((p): p is Gamepad => !!p && p.connected); const st = on.some((p) => p.buttons[9]?.pressed); if (st && !this.start && this.live) this.onPause(); this.start = st; return on.map((p) => { const b = (i: number) => !!p.buttons[i]?.pressed, ax = p.axes[0] ?? 0; return { x: b(14) ? -1 : b(15) ? 1 : Math.abs(ax) > 0.25 ? ax : 0, jump: b(0), run: b(2) || b(7), act: b(3), spin: b(1) || b(5), down: b(13) || (p.axes[1] ?? 0) > 0.6, puff: b(4) || b(6) }; }); }
  /** One answer per player. `two`: two people on this device. */
  read(two: boolean): [Input, Input] {
    const or = (...l: Input[]): Input => ({ x: l.reduce((a, b) => (Math.abs(b.x) > Math.abs(a) ? b.x : a), 0), jump: l.some((i) => i.jump), run: l.some((i) => i.run), down: l.some((i) => i.down), puff: l.some((i) => i.puff), act: l.some((i) => i.act), spin: l.some((i) => i.spin) }), a = this.keys(ONE), b = this.keys(TWO), p = this.pads();
    if (two) return p.length >= 2 ? [or(a, p[0]), or(b, p[1])] : [a, or(b, ...p)];
    const all = or(a, b, ...p); if (this.mouse) all.act = true; const t = this.touch; if (t.x || t.jump || t.down || t.act || t.puff || t.spin) return [{ x: t.x || all.x, jump: t.jump || all.jump, run: t.run || all.run, down: t.down || all.down, act: t.act || all.act, puff: t.puff || all.puff, spin: t.spin || all.spin }, all]; return [all, all];
  }
}
