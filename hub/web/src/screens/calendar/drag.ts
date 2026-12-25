/**
 * Carrying a card to another day. A mouse drags straight away; a finger holds the card for a moment first, so a swipe still scrolls.
 * The card stays where it is until the drop: a small copy hangs under the pointer, so the day and its times stay readable.
 * Days carry data-day, times inside a day carry data-clock (the one a card keeps anywhere else in that day also data-keep), cards data-item.
 */
import { useEffect, useRef, type RefObject } from "react";

export interface DragOpts {
  box: RefObject<HTMLElement | null>; on: boolean;
  /** Which card is over which day, as it moves. Null when it is let go. */ onOver: (at: { key: string; day: string } | null) => void;
  /** Let go over a day, on one of its times or anywhere else in it. */ onDrop: (key: string, day: string, clock: string | null) => void;
}
interface Press { key: string; card: HTMLElement; x: number; y: number; touch: boolean; pointer: number; t?: ReturnType<typeof setTimeout> }
interface Going { key: string; card: HTMLElement; ghost: HTMLElement; size: number; wide: number; x: number; y: number; day: string | null; spot: HTMLElement | null; frame: number }
const HOLD = 300, SLIP = 9, EDGE = 60, HANG = 14;

export function useDrag({ box, on, onOver, onDrop }: DragOpts) {
  const out = useRef({ onOver, onDrop }); out.current = { onOver, onDrop };
  useEffect(() => {
    const el = box.current; if (!el || !on) return; let press: Press | null = null, go: Going | null = null, eat = false;
    const begin = () => {
      if (!press) return; const { key, card, x, y } = press, r = card.getBoundingClientRect(), wide = Math.min(r.width, 250), size = r.width > wide || r.height <= 60 ? 1 : 0.66, ghost = card.cloneNode(true) as HTMLElement; clearTimeout(press.t);
      ghost.removeAttribute("data-item"); ghost.setAttribute("aria-hidden", "true"); ghost.setAttribute("data-ghost", ""); ghost.style.cssText = `position:fixed;left:0;top:0;margin:0;width:${wide}px;${wide < r.width ? "" : `height:${r.height}px;`}z-index:90;pointer-events:none;will-change:transform;transform-origin:0 0`;
      document.body.append(ghost); card.setAttribute("data-lifted", ""); document.documentElement.setAttribute("data-dragging", "");
      go = { key, card, ghost, size, wide: wide * size, x, y, day: null, spot: null, frame: 0 }; if (press.touch) navigator.vibrate?.(8); tick();
    };
    /** Every frame while a card is held: moves the copy, finds the day and the time under it, and scrolls the page near its top and bottom. */
    const tick = () => {
      if (!go) return; const g = go, left = g.x + HANG + g.wide > innerWidth - 6 ? g.x - HANG - g.wide : g.x + HANG; g.ghost.style.transform = `translate(${left}px, ${g.y + HANG}px) scale(${g.size})`;
      const pull = g.y < EDGE ? g.y - EDGE : g.y > innerHeight - EDGE ? g.y - innerHeight + EDGE : 0; if (pull) scrollBy(0, Math.max(-1, Math.min(1, pull / EDGE)) * 14);
      const under = document.elementFromPoint(g.x, g.y), at = under?.closest<HTMLElement>("[data-day]") ?? null, day = at?.dataset.day ?? null, spot = under?.closest<HTMLElement>("[data-clock]") ?? at?.querySelector<HTMLElement>("[data-keep]") ?? null;
      if (spot !== g.spot) { g.spot?.removeAttribute("data-over"); spot?.setAttribute("data-over", ""); g.spot = spot; }
      if (day !== g.day) { g.day = day; out.current.onOver(day ? { key: g.key, day } : null); }
      g.frame = requestAnimationFrame(tick);
    };
    const end = (drop: boolean) => {
      if (press?.t) clearTimeout(press.t); press = null; if (!go) return; const g = go; go = null; cancelAnimationFrame(g.frame); g.ghost.remove(); g.card.removeAttribute("data-lifted"); g.spot?.removeAttribute("data-over"); document.documentElement.removeAttribute("data-dragging");
      eat = true; setTimeout(() => { eat = false; }, 350); out.current.onOver(null); if (drop && g.day) out.current.onDrop(g.key, g.day, g.spot?.dataset.clock ?? null);
    };
    const down = (e: PointerEvent) => {
      eat = false; if (press || go || e.button !== 0 || !e.isPrimary) return; const t = e.target as Element, card = t.closest<HTMLElement>("[data-item]"); if (!card || !card.hasAttribute("data-move") || t.closest("button, [popover]")) return;
      const touch = e.pointerType === "touch"; press = { key: card.dataset.item!, card, x: e.clientX, y: e.clientY, touch, pointer: e.pointerId, t: touch ? setTimeout(begin, HOLD) : undefined };
    };
    const move = (e: PointerEvent) => {
      if (!press || e.pointerId !== press.pointer) return; const far = Math.hypot(e.clientX - press.x, e.clientY - press.y);
      if (go) { go.x = e.clientX; go.y = e.clientY; } else if (press.touch) { if (far > SLIP) end(false); } else if (far > 5) { begin(); if (go) { (go as Going).x = e.clientX; (go as Going).y = e.clientY; } }
    };
    const up = (e: PointerEvent) => { if (press && e.pointerId === press.pointer) end(true); }, stop = (e: PointerEvent) => { if (press && e.pointerId === press.pointer) end(false); };
    const touch = (e: TouchEvent) => { if (go && e.cancelable) e.preventDefault(); }, click = (e: MouseEvent) => { if (eat) { eat = false; e.preventDefault(); e.stopPropagation(); } };
    const key = (e: KeyboardEvent) => { if (go && e.key === "Escape") { e.preventDefault(); e.stopPropagation(); end(false); } }, menu = (e: Event) => { if (press?.touch || go) e.preventDefault(); }, native = (e: Event) => e.preventDefault(), away = () => end(false);
    el.addEventListener("pointerdown", down); addEventListener("pointermove", move); addEventListener("pointerup", up); addEventListener("pointercancel", stop); addEventListener("keydown", key, true); addEventListener("blur", away);
    el.addEventListener("touchmove", touch, { passive: false }); el.addEventListener("click", click, true); el.addEventListener("contextmenu", menu); el.addEventListener("dragstart", native);
    return () => {
      end(false); el.removeEventListener("pointerdown", down); removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", stop); removeEventListener("keydown", key, true); removeEventListener("blur", away);
      el.removeEventListener("touchmove", touch); el.removeEventListener("click", click, true); el.removeEventListener("contextmenu", menu); el.removeEventListener("dragstart", native);
    };
  }, [box, on]);
}
