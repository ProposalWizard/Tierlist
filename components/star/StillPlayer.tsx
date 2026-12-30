"use client";
/**
 * THE 3D PLAYER WITHOUT 3D, ready to put on a screen (Harry, 30 Dec 2026, card E8): the ready-made picture of him, in his own
 * skin, hair, kit and number (lib/star/still3d).
 *     <StillPlayer ask={stillOf(career, "home")} fallback={…} />
 * It fills the box it is in, feet on the box's bottom edge (`fit="cover"` for a round chip). `fallback` shows only when his
 * pictures cannot be fetched at all; while they come (a moment, about 50 KB) the space is clear.
 */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { still, stillFromMemory, stillKey, type StillAsk } from "@/lib/star/still3d/still";

export default function StillPlayer({ ask, fallback = null, fit = "contain", className, style, label }: { ask: StillAsk | null; fallback?: ReactNode; fit?: "contain" | "cover"; className?: string; style?: CSSProperties; label?: string }) {
  const ref = useRef<HTMLCanvasElement>(null), key = ask ? stillKey(ask) : "";
  const [state, setState] = useState<{ key: string; got: "yes" | "no" } | null>(null);
  useEffect(() => {
    if (!ask) return;
    let live = true;
    const put = (c: HTMLCanvasElement | null) => {
      const el = ref.current;
      if (!live) return;
      if (c && el) { el.width = c.width; el.height = c.height; el.getContext("2d")?.drawImage(c, 0, 0); }
      setState({ key, got: c ? "yes" : "no" });
    };
    const had = stillFromMemory(ask);
    if (had) put(had); else void still(ask).then(put);
    return () => { live = false; };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!ask || (state?.key === key && state.got === "no")) return <>{fallback}</>;
  return <canvas ref={ref} data-still={ask.pose} data-still-ready={state?.key === key ? "" : undefined} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} className={className}
    style={{ display: "block", width: "100%", height: "100%", objectFit: fit, objectPosition: fit === "cover" ? "50% 20%" : "50% 100%", ...style }} />;
}
