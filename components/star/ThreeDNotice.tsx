"use client";

/**
 * "PLAYING IN LIGHT MODE. WANT FULL 3D?" (card E8). When the browser gives no 3D worth showing, the ready-made pictures
 * stand in (lib/star/still3d) and the game plays on. Harry, 30 Dec 2026: "it's a good warning but it will put people off
 * playing". So: nothing the first time, one friendly line on the main menu the next time the game is opened (it goes with
 * the menu and never comes back), and always one line in Settings, Graphics (LightModeLine). The steps open on a tap.
 * If 3D came back by itself (three3d/webglProbe.ts asks again, gently) nothing is ever said.
 * Mounted from app/star-dev/layout.tsx.
 */
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { lightMode, webglAvailable } from "@/lib/star/three3d/webglProbe";
import { NOTE_KEY, insideApp, noticeDevice, noticeSteps, sayOnMenu } from "@/lib/star/three3d/noticeSteps";
import "./threeDNotice.css";

/** Asked this long after the game opens, and again after AGAIN_MS: one slow first moment never decides it. */
const FIRST_MS = 4000, AGAIN_MS = 5000;

function Line({ onClose }: { onClose?: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div role="status" className="td-box" data-testid="three-d-notice" data-open={open ? "" : undefined}>
      <div className="td-row">
        <div className="td-words">Playing in light mode.</div>
        <button type="button" className="td-fix" data-testid="three-d-notice-fix" aria-expanded={open} onClick={() => setOpen((o) => !o)}>{open ? "Hide" : "Want full 3D?"}</button>
        {onClose && <button type="button" className="td-x" data-testid="three-d-notice-close" aria-label="Close" onClick={onClose}>✕</button>}
      </div>
      {open && (
        <ol data-testid="three-d-notice-steps">
          {noticeSteps(noticeDevice(navigator.userAgent, navigator.maxTouchPoints), !webglAvailable(), insideApp(navigator.userAgent)).map((s) => <li key={s}>{s}</li>)}
        </ol>
      )}
    </div>
  );
}

/** The one line in Settings, Graphics. Nothing where 3D works. */
export function LightModeLine() {
  const [on, setOn] = useState(false);
  useEffect(() => { setOn(lightMode()); }, []);
  return on ? <div className="td-set"><Line /></div> : null;
}

export default function ThreeDNotice() {
  const [say, setSay] = useState(false);
  useEffect(() => {
    let again = 0;
    const t = window.setTimeout(() => {
      if (!lightMode()) return;
      again = window.setTimeout(() => {
        if (!lightMode()) return;
        let n = 1;
        try { n = (Number(localStorage.getItem(NOTE_KEY)) || 0) + 1; localStorage.setItem(NOTE_KEY, String(Math.min(n, 9))); } catch { return; /* private window: it cannot remember, so it never says it */ }
        if (sayOnMenu(n)) setSay(true);
      }, AGAIN_MS);
    }, FIRST_MS);
    return () => { clearTimeout(t); clearTimeout(again); };
  }, []);

  /** The menu it is on: said there once; when that menu goes, so does the line. */
  const [menu, setMenu] = useState<HTMLElement | null>(null);
  const [top, setTop] = useState(0);
  useEffect(() => {
    if (!say) return;
    let had: HTMLElement | null = null;
    const look = () => {
      const m = document.querySelector<HTMLElement>(".mm-root[data-mm-in]");
      if (had && m !== had) { setSay(false); return; }
      if (!m) return;
      had = m;
      setMenu(m);
      const title = m.querySelector(".cm-title, .mm-title")?.getBoundingClientRect();
      setTop(title ? Math.round(title.bottom + 10) : 64);
    };
    look();
    const t = window.setInterval(look, 500);
    return () => window.clearInterval(t);
  }, [say]);

  if (!say || !menu) return null;
  return createPortal(<div className="td-line" style={{ top }}><Line onClose={() => setSay(false)} /></div>, menu);
}
