/* Works out what you are looking at: which video, its own link, and what it is called. Nothing is sent from here. */
(() => {
  if (globalThis.HubFind) return;

  const SITE = /(?:^|\.)(youtube|tiktok|instagram|facebook|x|twitter)\.com$/;
  /** Which links lead to one post. */
  const POST = {
    youtube: (u) => /^\/(?:shorts|live)\/[\w-]{6,}/.test(u.pathname) || (u.pathname === "/watch" && !!u.searchParams.get("v")),
    tiktok: (u) => /^\/@[^/]+\/(?:video|photo)\/\d+/.test(u.pathname),
    instagram: (u) => /^\/(?:[\w.]+\/)?(?:p|reels?|tv)\/[\w-]{5,}/.test(u.pathname),
    facebook: (u) => /^\/reel\/\d+/.test(u.pathname) || /^\/[^/]+\/(?:videos|posts)\/./.test(u.pathname) || (/^\/(?:watch|photo|permalink\.php|story\.php)\/?$/.test(u.pathname) && ["v", "story_fbid", "fbid"].some((k) => u.searchParams.get(k))),
    x: (u) => /^\/[^/]+\/status\/\d+/.test(u.pathname),
  };
  POST.twitter = POST.x;
  const siteOf = (host) => SITE.exec(host)?.[1] ?? null;
  const post = (href) => { try { const u = new URL(href, location.href), s = siteOf(u.hostname); return s && POST[s](u) ? u.href : null; } catch { return null; } };

  /** The part of a video you can see right now. */
  function box(v) {
    const r = v.getBoundingClientRect(), x = Math.max(0, r.left), y = Math.max(0, r.top);
    return { x, y, w: Math.max(0, Math.min(innerWidth, r.right) - x), h: Math.max(0, Math.min(innerHeight, r.bottom) - y), all: r.width * r.height, left: r.left, top: r.top, width: r.width, height: r.height };
  }
  /** Some sites keep their player inside a part of their own. That is only searched when there is no video in plain sight. */
  function videos() {
    const plain = [...document.querySelectorAll("video")]; if (plain.length) return plain;
    const inside = (root) => [...root.querySelectorAll("*")].flatMap((e) => (e.shadowRoot ? [...e.shadowRoot.querySelectorAll("video"), ...inside(e.shadowRoot)] : [])); return inside(document);
  }
  /** The one you are watching: the biggest in view, a playing one first. */
  function main() {
    const seen = videos().map((v) => { const b = box(v); return { v, size: b.w * b.h * (v.paused ? 1 : 1.6), ok: b.w >= 150 && b.h >= 100 && v.videoWidth > 0 }; }).filter((x) => x.ok).sort((a, b) => b.size - a.size);
    return seen[0]?.v ?? null;
  }

  /** The video's own link. In a feed the page's address is not the video's, so its card is searched for it. */
  function linkOf(v) {
    const s = siteOf(location.hostname), here = post(location.href);
    if (here && s !== "x" && s !== "twitter") return here; if (!s || !v) return here ?? location.href;
    for (let e = v.parentElement, i = 0; e && e !== document.body && i < 30; e = e.parentElement, i++) {
      if (e.querySelectorAll("video").length > 1) break; // That holds other posts too.
      const links = [...e.querySelectorAll("a[href]")].slice(0, 200), at = links.map((a) => post(a.href)).find(Boolean); if (at) return at;
      // TikTok's feed has no link to the video, but its player is named after the video's number.
      if (s === "tiktok") { const id = /\d{15,}/.exec(v.closest('[id*="xgwrapper"]')?.id ?? "")?.[0], who = links.map((a) => /^\/@[^/?]+/.exec(new URL(a.href, location.href).pathname)?.[0]).find(Boolean); if (id && who) return `https://www.tiktok.com${who}/video/${id}`; }
    }
    return here ?? location.href;
  }

  /** "(3) The slip - YouTube" → "The slip". `Ana on Instagram: "The slip"` also says who made it. Empty when the page's name says nothing. */
  function named(title) {
    let t = title.replace(/\s+/g, " ").replace(/^\(\d+\+?\)\s*/, "").replace(/\s*(?:[-|•·–]|\/)\s*(?:YouTube|TikTok|Instagram|Facebook|X|Twitter|Instagram photos and videos)$/i, "").trim();
    const m = /^(.{1,80}?)(?: \(@?[\w.]+\))? on (?:Instagram|X|Twitter|TikTok|Facebook): ["“](.+?)["”]?$/.exec(t), author = m ? m[1].trim() : ""; if (m) t = m[2].trim();
    if (/^(?:youtube|tiktok|tiktok - make your day|instagram|facebook|x|twitter|home|reels|explore|watch|for you|shorts|video)$/i.test(t)) t = ""; return { title: t.slice(0, 300), author };
  }

  /** An advert is playing in front of the video, so what is on screen isn't the video. */
  const advert = () => !!document.querySelector(".html5-video-player.ad-showing, .html5-video-player.ad-interrupting");

  /** Everything a save needs. What the page is called only counts when the page is about this one video. */
  function what(v) {
    const url = linkOf(v), own = url === location.href || url === post(location.href), ad = advert(), long = v && !ad && Number.isFinite(v.duration) ? Math.round(v.duration) : 0;
    return { url, ...(own ? named(document.title) : { title: "", author: "" }), ...(long ? { seconds: long, kind: v.videoHeight > v.videoWidth && long <= 180 ? "short" : "long" } : {}) };
  }
  globalThis.HubFind = { videos, main, linkOf, named, box, advert, what, post, siteOf };
})();
