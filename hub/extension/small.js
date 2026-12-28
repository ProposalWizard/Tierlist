/* A small "Save" on the video under your mouse, on YouTube, TikTok, Instagram, Facebook and X. It can be switched off in the button's settings. */
(() => {
  if (globalThis.HubSmall) return; globalThis.HubSmall = true;
  const { ask, icon, el, MARK, save } = globalThis.HubCard;
  let on = false, host = null, at = null, timer = 0, next = 0;
  const check = () => ask({ do: "small" }).then((v) => { on = v; if (!on) hide(); }, () => { on = false; hide(); });

  function make() {
    host = el("div"); const root = host.attachShadow({ mode: "closed" }), css = new CSSStyleSheet();
    css.replaceSync(`:host { all: initial; } button { all: unset; box-sizing: border-box; display: flex; align-items: center; gap: 6px; height: 34px; padding: 0 11px 0 9px; border-radius: 8px; background: #000c; color: #fff; font: 600 14px/1 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; cursor: pointer; } button:hover { background: #14432a; } button:focus-visible { outline: 3px solid #fff; } svg { width: 17px; height: 17px; }`); root.adoptedStyleSheets = [css];
    const b = el("button", { type: "button", title: "Save to your swipe file" }, icon(MARK), "Save"); root.append(b);
    b.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); const v = at; if (!e.isTrusted || !v) return; hide(); void save({ video: v }); });
    // A press here is not a press on the video: it must not pause it.
    for (const t of ["pointerdown", "mousedown", "pointerup", "mouseup", "dblclick"]) host.addEventListener(t, (e) => e.stopPropagation());
    host.popover = "manual"; for (const [k, v] of Object.entries({ all: "initial", position: "fixed", margin: "0", padding: "0", border: "0", background: "none", overflow: "visible", "z-index": "2147483646", display: "none" })) host.style.setProperty(k, v, "important");
  }
  const hide = () => { clearTimeout(timer); at = null; host?.style.setProperty("display", "none", "important"); };
  /** Is this video really what the mouse is on, and not something lying over it? */
  const under = (v, top) => { for (let e = v, i = 0; e && i < 12; e = e.parentElement, i++) if (e === top || e.contains(top)) return true; return false; };

  addEventListener("pointermove", (e) => {
    if (!on || e.pointerType === "touch" || e.timeStamp < next || e.target === host) { if (e.target === host) clearTimeout(timer); return; } next = e.timeStamp + 120;
    const top = document.elementFromPoint(e.clientX, e.clientY), v = [...document.querySelectorAll("video")].find((x) => { const r = x.getBoundingClientRect(); return r.width >= 220 && r.height >= 160 && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom && top && under(x, top); });
    if (!v) { if (at) hide(); return; } if (!host) make(); if (!host.isConnected) { document.body.append(host); try { host.showPopover(); } catch { return; } }
    // Shorts and TikTok keep their own buttons in that corner, so it sits just below them.
    const b = HubFind.box(v), s = HubFind.siteOf(location.hostname), down = s === "tiktok" || (s === "youtube" && location.pathname.startsWith("/shorts/")) ? 64 : 12; at = v;
    for (const [k, x] of Object.entries({ left: `${Math.round(b.x + 12)}px`, top: `${Math.round(b.y + down)}px`, right: "auto", bottom: "auto", display: "block" })) host.style.setProperty(k, x, "important"); clearTimeout(timer); timer = setTimeout(hide, 2500);
  }, { passive: true, capture: true });
  addEventListener("scroll", hide, { passive: true, capture: true }); document.addEventListener("pointerleave", hide); document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") void check(); }); void check();
})();
