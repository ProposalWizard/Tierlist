/**
 * THE FOOT BETWEEN YOUR THUMB AND THE MATCH (lib/star/storyMode/match/foot.ts says what each foot does).
 *
 * The match listens to its canvas: a press on the ball, the pull, the lift; then one tap on the big ball. This sits
 * on the box round the match, hears those first, and hands on the same touch as that foot would have made it: the
 * pull turned and stretched a little, the tap a little lower. While your thumb is still, the aim keeps swinging, so
 * it is dealt again every frame. What the match gets is an ordinary touch: nothing in the match is changed.
 */
import { meetAt, swingAt, type Foot } from "@/lib/star/storyMode/match/foot";

export interface FingerSource {
  /** The foot this kick is taken with. null: straight through. */
  foot(): Foot | null;
  phase(): string;
  /** Extra turn for the best kick in the game, degrees (clockwise on the glass). */
  lean?(): number;
  /** Extra pull: the share of yours the match gets. */
  gain?(): number;
  /** The thumb is on the ball / has let go. */
  onHold?(held: boolean): void;
  /** The strike: where the boot really met the ball. */
  onStrike?(at: { cx: number; cy: number }): void;
}
export interface Finger { tick(): void; held(): boolean; detach(): void }

/** Nothing swings until the pull is long enough to mean something, CSS px. */
const DEAD_PX = 9;
/** The strike screen's own reach (ContactBall STRIKE_ZONE_R). */
const REACH = 1.18;

export function attachFinger(box: HTMLElement, canvas: () => HTMLCanvasElement | null, s: FingerSource): Finger {
  const mine = new WeakSet<Event>();
  let down: { id: number; x: number; y: number; t: number; phase: number } | null = null;
  let last: PointerEvent | null = null;

  const copy = (e: PointerEvent, type: string, x: number, y: number, to: EventTarget) => {
    const c = new PointerEvent(type, {
      clientX: x, clientY: y, screenX: e.screenX, screenY: e.screenY, pointerId: e.pointerId, pointerType: e.pointerType, isPrimary: e.isPrimary,
      button: e.button, buttons: e.buttons, bubbles: true, cancelable: true, composed: true,
    });
    mine.add(c);
    to.dispatchEvent(c);
  };

  /** The pull as this foot makes it. */
  const dressed = (e: PointerEvent): { x: number; y: number } => {
    const f = s.foot();
    if (!down || !f) return { x: e.clientX, y: e.clientY };
    const vx = e.clientX - down.x, vy = e.clientY - down.y, len = Math.hypot(vx, vy);
    if (len < DEAD_PX) return { x: e.clientX, y: e.clientY };
    const sw = swingAt(f, (performance.now() - down.t) / 1000, down.phase);
    const a = ((sw.deg + (s.lean?.() ?? 0)) * Math.PI) / 180, c = Math.cos(a), n = Math.sin(a), k = sw.pow * (s.gain?.() ?? 1);
    return { x: down.x + (vx * c - vy * n) * k, y: down.y + (vx * n + vy * c) * k };
  };

  const onMove = (e: PointerEvent) => {
    if (mine.has(e) || !down || e.pointerId !== down.id || e.target !== canvas()) return;
    last = e;
    if (!s.foot()) return;
    e.stopImmediatePropagation();
    const p = dressed(e);
    copy(e, "pointermove", p.x, p.y, e.target!);
  };

  const strike = (e: PointerEvent) => {
    const layer = (e.target as Element | null)?.closest?.("[data-story-match] .z-30.overflow-hidden") as HTMLElement | null;
    const pic = layer?.querySelector('img[src*="ball.webp"]') as HTMLElement | null, ball = pic?.closest(".cursor-pointer") as HTMLElement | null ?? pic?.parentElement;
    const f = s.foot();
    if (!layer || !ball || !f) return;
    const r = ball.getBoundingClientRect(), R = r.width / 2;
    if (!(R > 0)) return;
    let cx = (e.clientX - r.left - R) / R, cy = (e.clientY - r.top - R) / R;
    const d = Math.hypot(cx, cy);
    if (d > REACH) return;
    if (d > 1) { cx /= d; cy /= d; }
    const hit = meetAt(f, { cx, cy }, Math.random());
    s.onStrike?.(hit);
    if (Math.abs(hit.cx - cx) + Math.abs(hit.cy - cy) < 0.01) return;
    e.stopImmediatePropagation(); e.preventDefault();
    copy(e, "pointerdown", r.left + R + hit.cx * R, r.top + R + hit.cy * R, e.target!);
  };

  const onDown = (e: PointerEvent) => {
    if (mine.has(e)) return;
    if (s.phase() === "contact") { strike(e); return; }
    if (e.target !== canvas()) return;
    down = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), phase: Math.random() * Math.PI * 2 };
    last = null;
    s.onHold?.(true);
  };
  const onUp = (e: PointerEvent) => {
    if (mine.has(e) || !down || e.pointerId !== down.id) return;
    down = null; last = null;
    s.onHold?.(false);
  };
  const cap = { capture: true } as const;
  box.addEventListener("pointerdown", onDown, cap);
  box.addEventListener("pointermove", onMove, cap);
  box.addEventListener("pointerup", onUp, cap);
  box.addEventListener("pointercancel", onUp, cap);
  return {
    tick() {
      const c = canvas();
      if (!down || !last || !c || !s.foot()) return;
      const ph = s.phase();
      if (ph !== "aim" && ph !== "runup") return;
      const p = dressed(last);
      copy(last, "pointermove", p.x, p.y, c);
    },
    held: () => !!down,
    detach() {
      box.removeEventListener("pointerdown", onDown, cap);
      box.removeEventListener("pointermove", onMove, cap);
      box.removeEventListener("pointerup", onUp, cap);
      box.removeEventListener("pointercancel", onUp, cap);
    },
  };
}

/** A made-up touch, start to finish, on the match's canvas: pull and let go back on the ball. The match calls that a lost chance and moves on; "Carry on" uses it when the picture is already up again. */
export function letItGo(canvas: HTMLCanvasElement, ballAt: { x: number; y: number }): void {
  const send = (type: string, x: number, y: number) => canvas.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, pointerId: 77, pointerType: "touch", isPrimary: true, button: 0, buttons: type === "pointerup" ? 0 : 1, bubbles: true, cancelable: true, composed: true }));
  send("pointerdown", ballAt.x, ballAt.y);
  send("pointermove", ballAt.x, ballAt.y + 60);
  send("pointermove", ballAt.x, ballAt.y);
  send("pointerup", ballAt.x, ballAt.y);
}
