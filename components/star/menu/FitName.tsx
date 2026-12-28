"use client";

/**
 * YOUR NAME ON THE CONTINUE CARD (card E2, 28 Dec 2026): never cut off. It sits on one line as always; when both
 * names do not fit there, the surname gets its own line and both are drawn a little smaller, small enough for the
 * longer of the two. Measured from the real letters, before the first paint, and again when the font lands or the
 * card changes width.
 */
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";

/** One line, two lines, and the smallest the letters go. */
export const NAME_PX = { one: 21, two: 18, min: 11 } as const;

/** The size and lines for a name: `first`, `last`, `both` are the widths at one pixel of letter size. Pure (tested). */
export function fitName(space: number, first: number, last: number, both: number): { two: boolean; px: number } {
  if (space <= 0 || both * NAME_PX.one <= space) return { two: false, px: NAME_PX.one };
  const wide = Math.max(first, last);
  return { two: true, px: Math.max(NAME_PX.min, Math.min(NAME_PX.two, Math.floor((space / Math.max(wide, 0.01)) * 10) / 10)) };
}

export default function FitName({ first, last }: { first: string; last: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [fit, setFit] = useState<{ two: boolean; px: number }>({ two: false, px: NAME_PX.one });
  const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;
  useIso(() => {
    const el = ref.current;
    if (!el) return;
    let alive = true;
    const measure = () => {
      if (!alive) return;
      const g = document.createElement("span");
      g.className = "mm-name";
      g.style.cssText = "position:absolute;visibility:hidden;width:auto;overflow:visible;font-size:100px;left:0;top:0";
      el.parentElement!.appendChild(g);
      const w = (t: string) => { g.textContent = t; return g.getBoundingClientRect().width / 100; };
      const next = fitName(el.parentElement!.clientWidth - 1, w(first), w(last), w(`${first} ${last}`));
      g.remove();
      setFit((f) => (f.two === next.two && f.px === next.px ? f : next));
    };
    measure();
    void document.fonts?.ready.then(measure);
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    ro?.observe(el.parentElement!);
    return () => { alive = false; ro?.disconnect(); };
  }, [first, last]);
  const style: CSSProperties | undefined = fit.two ? { fontSize: fit.px, lineHeight: 1.12 } : undefined;
  return (
    <span ref={ref} className="mm-name" style={style} data-mm-name-lines={fit.two ? 2 : 1}>
      {first}{fit.two ? <br /> : " "}{last}
    </span>
  );
}
