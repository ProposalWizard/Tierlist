"use client";

/**
 * BETWEEN THE MATCH AND ITS 3D PICTURE. The real match hands every frame it draws to whoever asked
 * (lib/star/engineFrame.ts); the 3D layer asks. This stands in between and does two things a story needs and the
 * match does not know: it looks (which moment of the kick is it?), and it dresses the picture (these are the pub
 * team's shirts, that one is Marv, there are three trialists watching). It hands on a copy. The match itself never
 * sees any of it, so nothing here can change where a ball goes.
 */
import { useContext, useEffect, useMemo, type MutableRefObject, type ReactNode } from "react";
import { EngineFrameContext, type EngineFrame, type EngineFrameObserver } from "@/lib/star/engineFrame";

export interface Tap {
  /** Every frame, as the match drew it. */
  seen(f: EngineFrame): void;
  /** The frame the 3D gets. */
  dress(f: EngineFrame): EngineFrame;
  /** How fast the ball's flight plays (1 = as it is), or undefined: the 3D layer's own. Read every frame. */
  rate(): number | undefined;
  /** The match's own canvas: the finger's events go there. */
  canvas: HTMLCanvasElement | null;
}
/** loading: the 3D is being built; ready: it is on; flat: this phone cannot, so the match's 2D picture shows. */
export type Picture = "loading" | "ready" | "flat";

export function FrameTap({ tap, onPicture, children }: { tap: MutableRefObject<Tap>; onPicture: (p: Picture) => void; children: ReactNode }) {
  const up = useContext(EngineFrameContext);
  const obs = useMemo<EngineFrameObserver | null>(() => (up ? {
    ...up,
    attach: (wrap, canvas) => {
      tap.current.canvas = canvas;
      const off = up.attach?.(wrap, canvas);
      return () => { tap.current.canvas = null; if (off) off(); };
    },
    onFrame: (f) => { tap.current.seen(f); up.onFrame(tap.current.dress(f)); },
    get flightRate() { return tap.current.rate() ?? up.flightRate; },
  } : null), [up, tap]);
  const picture: Picture = up?.warming ? "loading" : up?.hide2D ? "ready" : "flat";
  useEffect(() => { onPicture(picture); }, [picture, onPicture]);
  return <EngineFrameContext.Provider value={obs}>{children}</EngineFrameContext.Provider>;
}
