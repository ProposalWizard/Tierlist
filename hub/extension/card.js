/* The small card in the corner after you press Save. It lives in its own closed box, so the page can't read it and it can't upset the page. */
(() => {
  if (globalThis.HubCard) return;

  const LOOK = `
    :host { all: initial; }
    * { box-sizing: border-box; margin: 0; font: 400 15px/1.4 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; letter-spacing: normal; }
    .card { --ink: #14160f; --dim: #5d6258; --bg: #fff; --line: #d9ddd3; --act: #14432a; --on: #fff; --bad: #a3271d; width: 320px; padding: 14px; display: grid; gap: 11px; background: var(--bg); color: var(--ink); border: 1px solid var(--line); border-radius: 12px; box-shadow: 0 10px 34px #0004; }
    @media (prefers-color-scheme: dark) { .card { --ink: #eef0ea; --dim: #a5ab9f; --bg: #1b1e19; --line: #3a3f37; --act: #92dcae; --on: #0c2416; --bad: #ff9d92; } }
    .top { display: grid; grid-template-columns: 20px minmax(0, 1fr) 32px; gap: 9px; align-items: center; margin: -5px -6px -5px 0; }
    .top b { font-weight: 700; font-size: 16px; } .top span { display: grid; } .top svg { width: 20px; height: 20px; color: var(--act); }
    button { appearance: none; border: 0; background: none; color: inherit; cursor: pointer; padding: 0; border-radius: 8px; }
    button:focus-visible, a:focus-visible, textarea:focus-visible { outline: 3px solid var(--act); outline-offset: 1px; }
    .shut { width: 32px; height: 32px; display: grid; place-items: center; } .shut svg { width: 17px; height: 17px; color: var(--dim); }
    .name { font-weight: 600; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere; }
    .says { color: var(--dim); font-size: 14px; } .says.bad { color: var(--bad); }
    .row { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
    .bar { height: 4px; border-radius: 4px; background: var(--line); overflow: hidden; } .bar i { display: block; height: 100%; width: 0; background: var(--act); }
    textarea { width: 100%; min-height: 58px; padding: 8px 10px; resize: none; border: 1px solid var(--dim); border-radius: 8px; background: transparent; color: var(--ink); } textarea::placeholder { color: var(--dim); opacity: 1; }
    .text { min-height: 34px; font-size: 14px; font-weight: 500; text-decoration: underline; text-underline-offset: 3px; color: var(--ink); display: inline-flex; align-items: center; }
    .go { min-height: 36px; padding: 0 14px; background: var(--act); color: var(--on); font-weight: 600; }
    [hidden] { display: none !important; }`;
  const SVG = "http://www.w3.org/2000/svg", icon = (d) => { const s = document.createElementNS(SVG, "svg"), p = document.createElementNS(SVG, "path"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); p.setAttribute("d", d); p.setAttribute("fill", "none"); p.setAttribute("stroke", "currentColor"); p.setAttribute("stroke-width", "2.2"); p.setAttribute("stroke-linecap", "round"); p.setAttribute("stroke-linejoin", "round"); s.append(p); return s; };
  const el = (tag, set = {}, ...inside) => { const e = Object.assign(document.createElement(tag), set); e.append(...inside); return e; };
  const TICK = "M4 12.5l5 5L20 6.500", WARN = "M12 8v5M12 16.500v.1M10.300 3.900L2.500 17.500a2 2 0 0 0 1.700 3h15.600a2 2 0 0 0 1.700-3L13.700 3.900a2 2 0 0 0-3.400 0z", CROSS = "M5 5l14 14M19 5L5 19", MARK = "M6 4h12v16l-6-4-6 4z";
  /** Asks the background part. An old card on a page, after the button was updated, can't: then the page needs a refresh. */
  const ask = async (what) => { let r; try { r = await chrome.runtime.sendMessage(what); } catch { r = null; } if (!r) throw Object.assign(new Error("Refresh this page, then press Save again."), { code: "old" }); if (!r.ok) throw Object.assign(new Error(r.message), { code: r.code }); return r.value; };

  let open = null;
  function show() {
    open?.end(); const host = el("div"), root = host.attachShadow({ mode: "closed" }), css = new CSSStyleSheet(), stop = new AbortController(); css.replaceSync(LOOK); root.adoptedStyleSheets = [css];
    const p = { mark: el("span"), head: el("b"), name: el("p", { className: "name", hidden: true }), says: el("span", { className: "says" }), bar: el("i"), skip: el("button", { className: "text", textContent: "Skip", type: "button" }), note: el("textarea", { placeholder: "What do you like about it?", rows: 2, maxLength: 2000 }), add: el("button", { className: "go", textContent: "Add note", type: "button" }), link: el("a", { className: "text", textContent: "Open it", target: "_blank", rel: "noreferrer" }), fix: el("button", { className: "go", type: "button", hidden: true }) };
    const shut = el("button", { className: "shut", type: "button", title: "Close", ariaLabel: "Close" }, icon(CROSS)), bar = el("div", { className: "bar", hidden: true }, p.bar), work = el("div", { className: "row", hidden: true }, p.says, p.skip), end = el("div", { className: "row", hidden: true }, p.link, p.add);
    const card = el("div", { className: "card", role: "status" }, el("div", { className: "top" }, p.mark, p.head, shut), p.name, work, bar, p.note, end, p.fix); p.note.hidden = true; root.append(card);
    // Above everything, also when a video fills the screen.
    host.popover = "manual"; for (const [k, v] of Object.entries({ all: "initial", position: "fixed", inset: "16px 16px auto auto", margin: "0", padding: "0", border: "0", background: "none", overflow: "visible", "z-index": "2147483647", display: "block" })) host.style.setProperty(k, v, "important");
    (document.body ?? document.documentElement).append(host); try { host.showPopover(); } catch { /* the page took it out again */ }

    let timer = 0, busy = false; const me = { host, stop: stop.signal, done: false };
    const later = () => { clearTimeout(timer); if (me.done && !busy) timer = setTimeout(() => { if (card.matches(":hover") || root.activeElement || p.note.value.trim()) later(); else close(); }, 7000); };
    const away = () => { clearTimeout(timer); for (const t of KEYS) removeEventListener(t, keys, true); host.remove(); if (open === me) open = null; };
    /** Closing it hides it. Work that is under way still finishes. */
    const close = () => { me.shut = true; host.style.setProperty("display", "none", "important"); if (!me.working) away(); };
    // What you type here is for the note, not for the page: YouTube would take "f" for full screen.
    const KEYS = ["keydown", "keyup", "keypress", "focusin", "focusout"], keys = (e) => { if (e.target !== host) return; e.stopImmediatePropagation(); if (e.type !== "keydown") return; if (e.key === "Escape") { e.preventDefault(); close(); } else if (e.key === "Enter" && !e.shiftKey && !e.isComposing && root.activeElement === p.note) { e.preventDefault(); void me.add?.(); } };
    for (const t of KEYS) addEventListener(t, keys, true); card.addEventListener("pointerleave", later);
    // Only a real press counts: a page can't press these for you.
    const on = (b, f) => b.addEventListener("click", (e) => { if (e.isTrusted) f(); }); on(shut, close); on(p.skip, () => stop.abort());

    Object.assign(me, {
      end() { stop.abort(); me.working = false; away(); },
      head(text, good = true) { p.mark.replaceChildren(icon(good === null ? MARK : good ? TICK : WARN)); p.head.textContent = text; },
      name(text) { p.name.textContent = text; p.name.hidden = !text; },
      /** One line about the frames; `part` 0 to 1 shows the bar and Skip. */
      says(text, part = null, bad = false) { work.hidden = !text; p.says.textContent = text; p.says.classList.toggle("bad", bad); bar.hidden = p.skip.hidden = part === null; p.bar.style.width = `${Math.round((part ?? 0) * 100)}%`; },
      saved(r, url) {
        p.link.href = r.open; end.hidden = p.note.hidden = false; p.add.hidden = true; p.note.addEventListener("input", () => { p.add.hidden = !p.note.value.trim(); });
        me.add = async () => { const note = p.note.value.trim(); if (!note || busy) return; busy = true; p.add.textContent = "Adding…"; try { await ask({ do: "note", url, note }); p.note.value = ""; p.note.placeholder = "Note added. Another one?"; p.add.hidden = true; } catch (e) { me.says(e.message, null, true); } p.add.textContent = "Add note"; busy = false; later(); }; on(p.add, () => void me.add());
      },
      /** Something is needed first: a button that does it. */
      fix(label, f) { p.fix.textContent = label; p.fix.hidden = false; p.fix.onclick = (e) => { if (e.isTrusted) f(); }; },
      /** Out of the way for a moment, so it isn't in the pictures. */
      hide(on) { if (!me.shut) host.style.setProperty("visibility", on ? "hidden" : "visible", "important"); },
      covers(b) { const r = host.getBoundingClientRect(); return r.left < b.x + b.w && r.right > b.x && r.top < b.y + b.h && r.bottom > b.y; }, corner(at) { host.style.setProperty("inset", at, "important"); },
      finish() { me.done = true; me.working = false; if (me.shut) away(); else later(); },
    });
    open = me; return me;
  }

  const WHY = { live: "Live or without a length, so no frames.", closed: "For its frames, press the button in your browser's toolbar.", blank: "This site hides its video, so there are no frames.", stopped: "Saved without frames." };
  async function save({ video = null, toolbar = false } = {}) {
    const v = video ?? HubFind.main(), it = HubFind.what(v), c = show(); c.working = true; c.head("Saving…", null); c.name(it.title);
    let r; try { r = await ask({ do: "save", ...it }); } catch (e) {
      c.head(e.code === "net" ? "Kept for later" : "Not saved", e.code === "net"); c.says(e.code === "net" ? "The hub didn't answer. This goes along with your next save." : e.message, null, e.code !== "net");
      if (e.code === "setup" || e.code === "login") c.fix(e.code === "setup" ? "Connect it" : "Open its settings", () => { void ask({ do: "settings" }).catch(() => {}); c.end(); }); c.finish(); return;
    }
    c.head(r.wasAway ? "It's back in the swipe file" : r.already ? "You already had this one" : `Saved to ${r.space}`); c.name(r.title); c.saved(r, it.url);
    if (r.sheet) c.says("Claude can see it already."); else if (v && HubFind.advert()) c.says("An advert is playing. Press Save again after it for the frames.");
    else if (v) await frames(v, r, c, toolbar);
    c.finish();
  }
  async function frames(v, r, c, toolbar) {
    let own = true; const count = (text) => void ask({ do: "count", text }).catch(() => {});
    // A picture of the tab shows whatever is on it, so the card moves off the video, or hides until it is done.
    const shot = async () => { if (document.visibilityState !== "visible") throw new Error("Another tab is in front."); if (own) { own = false; for (const at of ["16px 16px auto auto", "auto 16px 16px auto", "16px auto auto 16px", "auto auto 16px 16px"]) { c.corner(at); if (!c.covers(HubFind.box(v))) break; } if (c.covers(HubFind.box(v))) { c.corner("16px 16px auto auto"); c.hide(true); await new Promise((ok) => setTimeout(ok, 60)); } } return ask({ do: "shot" }); };
    try {
      const got = await HubFrames.take(v, { shot: toolbar ? shot : null, stop: c.stop, tell: (n, of) => { c.says(`Taking frames for Claude, ${n} of ${of}`, n / of); if (!own) count(`${n}/${of}`); } });
      c.hide(false); c.says("Sending the frames…", 1); const now = await ask({ do: "frames", id: r.id, sheet: got.sheet, poster: got.poster }); c.name(now.title); c.says("Claude can see it.");
    } catch (e) { c.hide(false); c.says(WHY[e.message] ?? (e.code === "net" ? "The frames didn't arrive. Press Save again to retry." : `Saved, but without frames. ${e.message}`)); } finally { if (!own) count(""); }
  }
  globalThis.HubCard = { save, ask, icon, el, MARK };
})();
