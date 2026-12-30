"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { softwareDrawing, webglState, type WebglState } from "@/lib/star/three3d/webglProbe";
import { noticeDevice, noticeSteps } from "@/lib/star/three3d/noticeSteps";
import { uiVersion } from "@/lib/star/uiLook";
import "./threeDNotice.css";

const SEEN_KEY = "star-3d-notice-seen";
/** The line's height on Home, for finding a gap it fits in. */
const LINE_H = 56;

/**
 * "3D is slow in this browser" — Mikey, 27 Nov 2026.
 *
 * When the browser will not give the page any WebGL, the 3D garden, shop and
 * house quietly become their flat drawn versions and the player cannot tell
 * why. This says so once per visit, in plain words. Nothing is blocked: the
 * flat screens still play.
 *
 * Checked a moment after the game opens, so it never competes with loading,
 * then again every 2 minutes: Mikey's Chrome (30 Nov 2026) started on the
 * graphics chip and fell back to slow software drawing 5-10 minutes later
 * (the garden crawled, then 3D stopped). "software" gets its own words.
 *
 * ONE SMALL LINE (card E8, 28 Dec 2026): it used to fill the bottom third of
 * the phone, over Continue and every other menu button. Now it is a line under
 * the main menu's title, or in the empty sky on Home when 3D stops mid-visit;
 * on any other screen it waits. The steps open on "How to fix", worded for the
 * phone or computer (lib/star/three3d/noticeSteps.ts).
 * Mounted from app/star-dev/layout.tsx.
 */
export default function ThreeDNotice() {
  const [show, setShow] = useState<WebglState | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let seen = false;
    try { seen = sessionStorage.getItem(SEEN_KEY) === "1"; } catch { /* private window */ }
    if (seen) return;
    let every = 0;
    const check = () => {
      const s = webglState();
      if (s !== "gpu") { setShow(s); window.clearInterval(every); }
    };
    const t = window.setTimeout(() => { check(); every = window.setInterval(check, 120_000); }, 2500);
    return () => { window.clearTimeout(t); window.clearInterval(every); };
  }, []);

  const [place, setPlace] = useState<Place | null>(null);
  useEffect(() => {
    if (!show) return;
    const look = () => setPlace((was) => {
      const now = findPlace();
      return was && now && was.menu === now.menu && was.top === now.top && was.room === now.room ? was : now;
    });
    look();
    const t = window.setInterval(look, 500);
    return () => window.clearInterval(t);
  }, [show]);

  // the menu's club banners move down under the line, and back when it goes
  const menu = show ? place?.menu ?? null : null;
  const top = place?.top ?? 0;
  useEffect(() => {
    if (!menu) return;
    menu.setAttribute("data-mm-notice", "");
    menu.style.setProperty("--td-foot", `${top + LINE_H}px`);
    return () => { menu.removeAttribute("data-mm-notice"); menu.style.removeProperty("--td-foot"); };
  }, [menu, top]);

  if (!show || !place) return null;
  const slow = show === "software";
  const close = () => {
    setShow(null);
    try { sessionStorage.setItem(SEEN_KEY, "1"); } catch { /* fine */ }
  };
  const line = (
    <div role="status" data-testid="three-d-notice" data-open={open ? "" : undefined} className={`td-line${place.menu ? "" : " td-home"}`} style={{ top: place.top, maxHeight: open ? Math.max(LINE_H, place.room) : undefined }}>
      <div className="td-box">
        <div className="td-row">
          <div className="td-words">
            {slow ? "3D is slow in this browser." : "3D is off in this browser."}
            <small>{!slow || softwareDrawing() ? "Some screens are drawn flat." : "The game still works."}</small>
          </div>
          <button type="button" className="td-fix" data-testid="three-d-notice-fix" aria-expanded={open} onClick={() => setOpen((o) => !o)}>{open ? "Hide" : "How to fix"}</button>
          <button type="button" className="td-x" data-testid="three-d-notice-close" aria-label="Close" onClick={close}>✕</button>
        </div>
        {open && (
          <ol data-testid="three-d-notice-steps">
            {noticeSteps(noticeDevice(navigator.userAgent, navigator.maxTouchPoints), slow).map((s) => <li key={s}>{s}</li>)}
          </ol>
        )}
      </div>
    </div>
  );
  return place.menu ? createPortal(line, place.menu) : line;
}

interface Place { menu: HTMLElement | null; top: number; /** how far down the open steps may reach, in px */ room: number }

/** Under the main menu's title, or in the gap on Home between the league strip and the player; null = wait. */
function findPlace(): Place | null {
  const menu = document.querySelector<HTMLElement>(".mm-root[data-mm-in]");
  if (menu) {
    const title = menu.querySelector(".cm-title, .mm-title")?.getBoundingClientRect();
    const buttons = menu.querySelector(".cm-menu, .mm-menu")?.getBoundingClientRect();
    if (!title || !buttons) return null;
    const top = Math.round(title.bottom + 12);
    return { menu, top, room: Math.max(230, Math.round(buttons.top - top - 8)) }; // a very short phone: the open steps may reach over the card
  }
  if (uiVersion() === "old") return { menu: null, top: 8, room: Math.round(window.innerHeight * 0.6) }; // the frozen Old screens have no marked gap
  // a pop-up, the pointing hand's turn, or "+N energy" (EnergyBackToast.tsx, the same gap): it waits for them
  if (document.querySelector('[aria-modal="true"], [data-energy-toast], [data-tour-overlay]')) return null;
  const league = document.querySelector("[data-home-league]")?.getBoundingClientRect();
  if (!league) return null;
  const goal = document.querySelector("[data-home-goal]")?.getBoundingClientRect();
  const player = document.querySelector('[data-tour="player"]')?.getBoundingClientRect();
  // the two small cards beside your player ("Score your first goal", Today's goal: DailyGoalTile.tsx) are never covered either
  const cards = Array.from(document.querySelectorAll("[data-next-big], [data-daily-tile]")).map((e) => e.getBoundingClientRect().top);
  const limit = Math.min(goal?.top ?? Infinity, player?.top ?? Infinity, ...cards);
  if (!Number.isFinite(limit) || limit - league.bottom < LINE_H + 8) return null; // no gap here: it waits for the main menu
  const top = Math.round(league.bottom + 4);
  return { menu: null, top, room: Math.round(window.innerHeight * 0.55) };
}
