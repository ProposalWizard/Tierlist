"use client";

/**
 * PRO CAREER: THE STAGE. The 3D behind the talking (lib/star/live/stage.ts) and the
 * short films (signing, lifting a cup), played by the game's cut-scene director.
 * If the 3D can't run, the words still do: `onOff` and a plain backdrop.
 */
import { useEffect, useRef, useState } from "react";
import { sfxOn, sfxUrl } from "@/lib/star/sfx";
import type { Director } from "@/lib/star/cutscene/director";
import type { CutsceneMusic } from "@/lib/star/cutscene/music";
import type { Look } from "@/lib/star/live/story";
import type { CareerContext, CutsceneScript } from "@/lib/star/cutscene/types";

interface Props { script: CutsceneScript; career: CareerContext; look: Look; each?: number; line?: number; onReady?: () => void; onEnd?: () => void; onOff?: () => void }
/** `line`: hold on that line of a talk. Left out: a film, played once from start to end. */
export default function Stage({ script, career, look, each = 0, line, onReady, onEnd, onOff }: Props) {
  const box = useRef<HTMLDivElement>(null), at = useRef(line ?? 0), cb = useRef({ onReady, onEnd, onOff }), old = useRef<{ id: string; end: () => void } | null>(null), [on, setOn] = useState(false), [bars, setBars] = useState(0), [fade, setFade] = useState(0); cb.current = { onReady, onEnd, onOff }; if (line !== undefined) at.current = line;
  useEffect(() => () => { old.current?.end(); old.current = null; }, []);
  useEffect(() => {
    // the same scene with a new face: the old picture stays up until the new one is ready
    let dead = false, raf = 0, d: Director | null = null, mus: CutsceneMusic | null = null; const el = document.createElement("div"), end = () => { dead = true; cancelAnimationFrame(raf); mus?.dispose(); d?.dispose(); el.remove(); }; box.current!.append(el); if (old.current && old.current.id !== script.id) { old.current.end(); old.current = null; setOn(false); }
    void (async () => {
      try {
        const film = line === undefined, [{ createDirector }, { resolveStyle }, { setToonYou }] = await Promise.all([import("@/lib/star/cutscene/director"), import("@/lib/star/style3d/styles"), import("@/lib/star/style3d/toon/bodies")]), def = structuredClone(resolveStyle("golden", "cut")); if (dead) return;
        def.post.bloom *= 0.3; def.post.bloomThresh = Math.max(def.post.bloomThresh, 0.96); def.post.contrast = 1 + (def.post.contrast - 1) * 0.45;
        setToonYou({ body: "c1", head: look.head, skin: look.skin, hair: look.hair, hairLook: undefined });
        const made = await createDirector(el, script, { career, def, camera: film ? undefined : "old", ...(film ? { onOverlay: (o) => { setBars(o.letterbox); setFade(o.fade); } } : {}) });
        if (dead) { made.dispose(); return; } d = made; made.setEdit({ exposure: film ? script.set.location === "awards-stage" ? 0.6 : 0.8 : script.set.location === "pitch" || script.set.location === "training-ground" ? 0.94 : script.set.location === "office" ? 0.7 : 0.8, keyLight: 0.8 });
        if (film) { const m = await import("@/lib/star/cutscene/music"); if (dead) return; mus = m.createCutsceneMusic(script, sfxUrl(m.musicCue(m.musicBedFor(script))), sfxOn); }
        let was = -1, t = 0, last = performance.now(), first = true;
        const tick = (now: number) => {
          if (dead) return; const dt = Math.min(0.05, (now - last) / 1000); last = now;
          if (film) { t += dt; made.frameSeek(Math.min(t, script.duration - 0.02)); mus?.update(t, t < script.duration && !document.hidden); if (t >= script.duration) { cb.current.onEnd?.(); return; } }
          else { if (at.current !== was) { was = at.current; t = 0.05; } else t = t + dt > each - 1 ? each - 9 : t + dt; made.frameSeek(was * each + t); }
          if (first) { first = false; old.current?.end(); old.current = { id: script.id, end }; setOn(true); cb.current.onReady?.(); }
          raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      } catch (e) { console.warn("[pro career] scene without its 3D:", (e as Error)?.message ?? e); if (!dead) cb.current.onOff?.(); }
    })();
    return () => { if (old.current?.end !== end) end(); };
  }, [script, look.head, look.skin, look.hair]); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="lmg-stage" data-on={on}><div ref={box} />{fade > 0 && <i style={{ opacity: fade }} />}{bars > 0 && <><u style={{ height: `${bars * 9}%` }} /><u style={{ height: `${bars * 9}%`, top: "auto", bottom: 0 }} /></>}</div>;
}
