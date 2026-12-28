/** Which phone or computer this is, and how an app gets onto it from this browser. */
export interface Device {
  on: "iphone" | "android" | "computer";
  /** "ask": the browser has a window for it. "hand": it goes by hand here. "other": not from this browser, so it says which one. */
  way: "ask" | "hand" | "other";
  browser: "safari" | "chrome" | "edge" | "other"; system: "iPhone" | "iPad" | "Android" | "Windows" | "Mac" | "other";
}
/** `touch`: how many fingers the screen takes. An iPad says it is a Mac; only this gives it away. */
export function deviceOf(ua: string, touch: number): Device {
  const pad = /iPad/.test(ua) || (/Macintosh/.test(ua) && touch > 1);
  // On an iPhone and iPad every real browser says Safari somewhere, and can do it since iOS 16.4. A page opened inside another app can't.
  if (/iPhone|iPod/.test(ua) || pad) { const real = /Safari\//.test(ua) && !/(FBAN|FBAV|Instagram|TikTok|musical_ly|Line)\b/i.test(ua); return { on: "iphone", way: real ? "hand" : "other", browser: real ? "safari" : "other", system: pad ? "iPad" : "iPhone" }; }
  const chrome = /Chrome\/\d/.test(ua) && !/OPR\/|SamsungBrowser\/|; wv\)|(FBAN|FBAV|Instagram|TikTok|musical_ly|Line)\b/i.test(ua), edge = chrome && /Edg(A|)\/\d/.test(ua);
  if (/Android/.test(ua)) return { on: "android", way: chrome ? "ask" : "other", browser: edge ? "edge" : chrome ? "chrome" : "other", system: "Android" };
  const system = /Windows/.test(ua) ? "Windows" : /Macintosh/.test(ua) ? "Mac" : "other", safari = system === "Mac" && /Version\/\d+.*Safari\//.test(ua) && !/Chrome\//.test(ua);
  return { on: "computer", way: chrome ? "ask" : safari ? "hand" : "other", browser: edge ? "edge" : chrome ? "chrome" : safari ? "safari" : "other", system };
}
export const deviceNow = () => deviceOf(navigator.userAgent, navigator.maxTouchPoints ?? 0);
