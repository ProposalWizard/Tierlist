/**
 * LIVE MATCH: a game controller. Reads the one you are using, every frame.
 * Laid out like the football games people already know. On a PS5 pad: ✕ pass,
 * ○ shoot, △ through, □ skill, R2 sprint, R1 curl it, L1 chip it. Hold L2 with
 * the ball and the sticks are your feet (sticks.ts); leave them still to shield it.
 * Without the ball: ✕ press, ○ tackle, □ slide.
 */
import type { Btn } from "./session";

export type PadKind = "xbox" | "ps";
export interface PadCall { stick(x: number, y: number, sprint: boolean): void; turn(x: number, y: number): void; button(k: Btn, down: boolean): void; ok(): boolean; menu(step: number): boolean; back?(): void; pause(): void; camera(): void; chosen(kind: PadKind): void; defending(): boolean; shield?(on: boolean): void; /** L2 held with the ball: each stick is a foot. Null: back to running. True: taken. */ feet?(t: { L: [number, number]; R: [number, number] } | null): boolean; bend?(how: "curl" | "chip" | null): void; again?(): void }

export const PAD_NAME: Record<PadKind, Record<string, string>> = { xbox: { a: "A", b: "B", x: "X", y: "Y", rt: "RT", lt: "LT", rb: "RB", lb: "LB", start: "Menu", view: "View" }, ps: { a: "✕", b: "○", x: "□", y: "△", rt: "R2", lt: "L2", rb: "R1", lb: "L1", start: "Options", view: "Create" } };
export const padKind = (id: string): PadKind => (!/xbox|xinput|045e/i.test(id) && /054c|dualsense|dualshock|playstation|wireless controller/i.test(id) ? "ps" : "xbox");
const dead = (x: number, y: number) => { const m = Math.hypot(x, y); if (m < 0.18) return { x: 0, y: 0 }; const k = Math.min(1, (m - 0.18) / 0.74) / m; return { x: x * k, y: y * k }; };
/** Which job each face button does (0 A, 1 B, 2 X, 3 Y). */
const job = (i: number, defend: boolean): Btn => (i === 0 ? "pass" : i === 3 ? "through" : i === 1 ? (defend ? "skill" : "shoot") : defend ? "shoot" : "skill");

interface Read { b: number[]; lx: number; ly: number; rx: number; ry: number }
/** Some browsers (Firefox) hand a PlayStation pad over raw, with everything in Sony's own order. Put it back in the usual one. */
export function readPad(p: Pick<Gamepad, "id" | "mapping" | "axes"> & { buttons: readonly { value: number; pressed: boolean }[] }): Read {
  const v = p.buttons.map((q) => Math.max(q.value ?? 0, q.pressed ? 1 : 0)), a = p.axes, n = (i: number) => a[i] ?? 0;
  if (p.mapping === "standard" || padKind(p.id) !== "ps") return { b: v, lx: n(0), ly: n(1), rx: n(2), ry: n(3) };
  const b = [v[1], v[2], v[0], v[3], v[4], v[5], v[6], v[7], v[8], v[9], v[10], v[11], 0, 0, 0, 0, v[12]].map((x) => x ?? 0);
  if (a.length > 9 && Math.abs(n(9)) <= 1.01) { const h = Math.round((n(9) + 1) * 3.5); b[12] = h === 7 || h === 0 || h === 1 ? 1 : 0; b[15] = h >= 1 && h <= 3 ? 1 : 0; b[13] = h >= 3 && h <= 5 ? 1 : 0; b[14] = h >= 5 && h <= 7 ? 1 : 0; } // the cross is one dial there
  return { b, lx: n(0), ly: n(1), rx: n(2), ry: n(5) };
}

const pads = (): Gamepad[] => { try { return Array.from(navigator.getGamepads?.() ?? []).filter((g): g is Gamepad => !!g && g.connected && g.buttons.length >= 10); } catch { return []; } };
let using = -1;
export function watchPad(c: PadCall): () => void {
  let raf = 0, on = false, moved = false, turned = false, nav = 0, guard = false, two = false, bent = ""; const was: boolean[] = [], held = new Map<number, Btn>();
  const free = () => { held.forEach((k) => c.button(k, false)); held.clear(); if (moved) c.stick(0, 0, false); if (turned) c.turn(0, 0); if (guard) c.shield?.(false); if (two) c.feet?.(null); two = false; if (bent) c.bend?.(null); moved = turned = guard = false; bent = ""; };
  const letGo = () => { free(); on = false; was.length = 0; };
  const tick = () => {
    raf = requestAnimationFrame(tick); const all = pads(), busy = all.find((g) => g.buttons.some((b) => b.pressed)); let p = all.find((g) => g.index === using) ?? null; if (busy && (!p || !p.buttons.some((b) => b.pressed) && busy !== p)) { if (p) free(); p = busy; } p = p ?? all[0] ?? null;
    if (!p) { if (on || moved || held.size) letGo(); return; }
    using = p.index; const r = readPad(p), down = (i: number) => (r.b[i] ?? 0) > 0.35, L = dead(r.lx, r.ly), R = dead(r.rx, r.ry), any = L.x || L.y || R.x || R.y || r.b.some((x) => x > 0.35);
    if (any) { on = true; c.chosen(padKind(p.id)); }
    const hit = (i: number) => down(i) && !was[i];
    // menus first: up and down to choose, A to press it
    const step = hit(12) || hit(14) ? -1 : hit(13) || hit(15) ? 1 : Math.abs(L.y) > 0.6 && !nav ? Math.sign(L.y) : 0; nav = Math.abs(L.y) > 0.4 ? 1 : 0; const inMenu = c.menu(step);
    if (hit(9)) c.pause(); else if (hit(8) && !inMenu) c.camera();
    if (inMenu) { free(); if (hit(0)) c.ok(); else if (hit(1)) c.back?.(); }
    else {
      const feet = down(6) && !!c.feet?.({ L: [r.lx, r.ly], R: [r.rx, r.ry] }); if (!feet && two) c.feet?.(null); two = feet;
      if (feet) { c.stick(0, 0, down(7)); moved = true; if (turned) { c.turn(0, 0); turned = false; } }
      else if (L.x || L.y || moved) { c.stick(L.x * 0.9, L.y * 0.9, down(7)); moved = !!(L.x || L.y); }
      if (!feet && (R.x || R.y || turned)) { c.turn(R.x, R.y); turned = !!(R.x || R.y); }
      if ((down(6) && !feet) !== guard) { guard = !guard; c.shield?.(guard); }
      const bend = down(4) ? "chip" : down(5) ? "curl" : ""; if (bend !== bent) { bent = bend; c.bend?.(bend || null); }
      if (hit(12)) c.again?.();
      for (let i = 0; i < 4; i++) { if (hit(i)) { const k = job(i, c.defending()); held.set(i, k); c.button(k, true); } else if (!down(i) && held.has(i)) { c.button(held.get(i)!, false); held.delete(i); } }
    }
    for (let i = 0; i < 17; i++) was[i] = down(i);
  };
  raf = requestAnimationFrame(tick); return () => { cancelAnimationFrame(raf); letGo(); };
}
/** A shake in the hands: the controller's, or the phone's own. */
export function buzz(on: "pad" | "phone", hard: number, ms: number) {
  try {
    if (on === "phone") { navigator.vibrate?.(Math.round(ms * 0.4)); return; }
    const p = pads().find((g) => g.index === using) as (Gamepad & { vibrationActuator?: { playEffect?(k: string, o: object): Promise<unknown> } }) | undefined; void p?.vibrationActuator?.playEffect?.("dual-rumble", { duration: ms, strongMagnitude: hard, weakMagnitude: Math.min(1, hard * 0.8) })?.catch?.(() => {});
  } catch { /* it doesn't shake */ }
}
/** Up and down through the buttons on a menu. */
export function moveFocus(root: ParentNode | null, step: number) {
  const all = Array.from(root?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)") ?? []).filter((b) => b.offsetParent !== null || b.getClientRects().length); if (!all.length) return; const i = all.indexOf(document.activeElement as HTMLButtonElement);
  const n = i < 0 ? all[0] : all[Math.max(0, Math.min(all.length - 1, i + step))]; n.focus(); n.scrollIntoView({ block: "nearest" });
}
export function pressFocus(root: ParentNode | null) { const a = document.activeElement as HTMLElement | null; if (a && root?.contains(a) && a.tagName === "BUTTON") a.click(); else (root?.querySelector<HTMLButtonElement>("button.lms-go, .lm-act button, button:not(:disabled)"))?.click(); }
