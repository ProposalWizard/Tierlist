/**
 * Moving cards between columns by hand. A mouse drags straight away; a finger holds the card for a moment first, so a swipe still
 * scrolls. The card itself stays where it is until the drop: a copy follows the pointer and the column under it lights up.
 */
import { useEffect, useRef, type RefObject } from "react";

export interface DragOpts {
  /** The box that scrolls sideways and holds the columns. Columns carry data-stage, cards data-id. */ box: RefObject<HTMLElement | null>;
  on: boolean; onDrop: (id: string, stage: string) => void;
  /** A finger held a card and let go without moving it. */ onHold: (id: string) => void;
}
interface Going { id: string; card: HTMLElement; ghost: HTMLElement; dx: number; dy: number; x: number; y: number; far: boolean; over: HTMLElement | null; frame: number }
const HOLD = 300, SLIP = 9, EDGE = 64;

export function useDrag({ box, on, onDrop, onHold }: DragOpts) {
  const out = useRef({ onDrop, onHold }); out.current = { onDrop, onHold };
  useEffect(() => {
    const el = box.current; if (!el || !on) return;
    let press: { id: string; card: HTMLElement; x: number; y: number; touch: boolean; pointer: number; t?: ReturnType<typeof setTimeout> } | null = null, go: Going | null = null, eat = false;
    const cols = () => [...el.querySelectorAll<HTMLElement>("[data-stage]")];

    const begin = () => {
      if (!press) return; const { id, card, x, y } = press, r = card.getBoundingClientRect(), ghost = card.cloneNode(true) as HTMLElement; clearTimeout(press.t);
      ghost.removeAttribute("data-id"); ghost.setAttribute("aria-hidden", "true"); ghost.setAttribute("data-ghost", ""); ghost.style.cssText = `position:fixed;left:0;top:0;margin:0;width:${r.width}px;height:${r.height}px;z-index:90;pointer-events:none;will-change:transform`;
      document.body.append(ghost); card.setAttribute("data-lifted", ""); document.documentElement.setAttribute("data-dragging", "");
      go = { id, card, ghost, dx: x - r.left, dy: y - r.top, x, y, far: false, over: null, frame: 0 }; if (press.touch) navigator.vibrate?.(8); tick();
    };
    /**
     * Runs every frame while a card is held: moves the copy, finds the column, and scrolls sideways when the pointer is near a side.
     * Only how far across the pointer is counts. The columns are all as tall as the tallest, so there is never a need to scroll up or down.
     */
    const tick = () => {
      if (!go) return; const g = go, r = el.getBoundingClientRect(), a = Math.max(0, r.left) + EDGE, b = Math.min(innerWidth, r.right) - EDGE;
      g.ghost.style.transform = `translate(${g.x - g.dx}px, ${g.y - g.dy}px) rotate(1.5deg)`;
      if (g.far && (g.x < a || g.x > b)) el.scrollLeft += Math.max(-1, Math.min(1, (g.x < a ? g.x - a : g.x - b) / EDGE)) * 15;
      const over = cols().find((c) => { const q = c.getBoundingClientRect(); return g.x >= q.left - 6 && g.x <= q.right + 6; }) ?? null;
      if (over !== g.over) { g.over?.removeAttribute("data-over"); over?.setAttribute("data-over", ""); g.over = over; }
      g.frame = requestAnimationFrame(tick);
    };
    const end = (drop: boolean) => {
      if (press?.t) clearTimeout(press.t); const touch = press?.touch; press = null; if (!go) return; const g = go; go = null;
      cancelAnimationFrame(g.frame); g.ghost.remove(); g.card.removeAttribute("data-lifted"); g.over?.removeAttribute("data-over"); document.documentElement.removeAttribute("data-dragging"); eat = true; setTimeout(() => { eat = false; }, 350);
      if (!drop) return; const to = g.over?.dataset.stage; if (touch && !g.far) out.current.onHold(g.id); else if (to && to !== g.card.closest<HTMLElement>("[data-stage]")?.dataset.stage) out.current.onDrop(g.id, to);
    };

    const down = (e: PointerEvent) => {
      eat = false; if (press || go || e.button !== 0 || !e.isPrimary) return; const t = e.target as Element, card = t.closest<HTMLElement>("[data-id]"); if (!card || t.closest("button, [popover]")) return;
      const touch = e.pointerType === "touch"; press = { id: card.dataset.id!, card, x: e.clientX, y: e.clientY, touch, pointer: e.pointerId, t: touch ? setTimeout(begin, HOLD) : undefined };
    };
    const move = (e: PointerEvent) => {
      if (!press || e.pointerId !== press.pointer) return; const far = Math.hypot(e.clientX - press.x, e.clientY - press.y);
      if (go) { go.x = e.clientX; go.y = e.clientY; if (far > 6) go.far = true; } else if (press.touch) { if (far > SLIP) end(false); } else if (far > 5) { begin(); if (go) { (go as Going).far = true; (go as Going).x = e.clientX; (go as Going).y = e.clientY; } }
    };
    const up = (e: PointerEvent) => { if (press && e.pointerId === press.pointer) end(true); }, stop = (e: PointerEvent) => { if (press && e.pointerId === press.pointer) end(false); };
    // Without this the browser makes a click of the lifted finger, and that click lands on the window that just opened under it.
    const touch = (e: TouchEvent) => { if ((go || eat) && e.cancelable) e.preventDefault(); }, click = (e: MouseEvent) => { if (eat) { eat = false; e.preventDefault(); e.stopPropagation(); } };
    const key = (e: KeyboardEvent) => { if (go && e.key === "Escape") { e.preventDefault(); e.stopPropagation(); end(false); } }, menu = (e: Event) => { if (press?.touch || go) e.preventDefault(); }, native = (e: Event) => e.preventDefault(), away = () => end(false);
    el.addEventListener("pointerdown", down); addEventListener("pointermove", move); addEventListener("pointerup", up); addEventListener("pointercancel", stop); addEventListener("keydown", key, true); addEventListener("blur", away);
    el.addEventListener("touchmove", touch, { passive: false }); el.addEventListener("touchend", touch, { passive: false }); el.addEventListener("click", click, true); el.addEventListener("contextmenu", menu); el.addEventListener("dragstart", native);
    return () => {
      end(false); el.removeEventListener("pointerdown", down); removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", stop); removeEventListener("keydown", key, true); removeEventListener("blur", away);
      el.removeEventListener("touchmove", touch); el.removeEventListener("touchend", touch); el.removeEventListener("click", click, true); el.removeEventListener("contextmenu", menu); el.removeEventListener("dragstart", native);
    };
  }, [box, on]);
}
