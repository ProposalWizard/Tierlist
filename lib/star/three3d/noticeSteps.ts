/**
 * "WANT FULL 3D?" (card E8; Harry, 30 Dec 2026: "it's a good warning but it will put people off playing"). The steps
 * behind the line, worded for the thing in your hand; never "broken" or "slow". Pure (tests/star/lightMode.mts).
 */
export type NoticeDevice = "iphone" | "android" | "computer";

export function noticeDevice(ua: string, touchPoints = 0): NoticeDevice {
  if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && touchPoints > 1)) return "iphone"; // an iPad says Macintosh
  return /Android/i.test(ua) ? "android" : "computer";
}

/** The game opened inside another app (its own small browser), and the app's name. */
export function insideApp(ua: string): string | null {
  if (/Instagram/i.test(ua)) return "Instagram";
  if (/musical_ly|BytedanceWebview|TikTok/i.test(ua)) return "TikTok";
  if (/FBAN|FBAV|FB_IAB/i.test(ua)) return "Facebook";
  if (/Snapchat/i.test(ua)) return "Snapchat";
  return /Discord/i.test(ua) ? "Discord" : null;
}

/** Three steps, the likeliest first. `off`: the browser gives no 3D at all (not the slower kind). */
export function noticeSteps(d: NoticeDevice, off: boolean, app: string | null = null): string[] {
  const own = d === "iphone" ? "Safari" : "Chrome";
  if (app && d !== "computer") return [
    `Open the game in ${own}, not inside ${app}: tap the three dots at the top, then \u201COpen in browser\u201D.`,
    "Still in light mode? Close the browser completely and open it again.",
    `Still? Turn off ${d === "iphone" ? "Low Power Mode in Settings, Battery" : "battery saver, then restart your phone"}.`,
  ];
  if (d === "iphone") return [
    "Close the app or browser completely: swipe up, then swipe it off the screen. Open it again.",
    "Still in light mode? Turn off Low Power Mode in Settings, Battery.",
    off ? "Still? In Settings, Privacy & Security, check that Lockdown Mode is off. Then update your iPhone or iPad." : "Still? Update your iPhone or iPad in Settings, General, Software Update.",
  ];
  if (d === "android") return [
    "Close the browser completely: open your recent apps and swipe it away. Open it again.",
    "Still in light mode? Turn off battery saver, then restart your phone.",
    "Still? Update your browser in the Play Store.",
  ];
  return [
    "Close the browser completely (every window, not just this tab) and open it again.",
    "Still in light mode? Turn on graphics acceleration. In Chrome: Settings, System, \u201CUse graphics acceleration when available\u201D, then Relaunch.",
    "Still? Update your browser and your graphics driver.",
  ];
}

/**
 * WHEN THE MENU SAYS IT: never the first time the game opens in light mode, once the next time, then never again (it stays
 * in Settings, Graphics). `n` = how many times the game has been opened in light mode, this one included.
 */
export const NOTE_KEY = "star-light-mode-opens";
export const sayOnMenu = (n: number): boolean => n === 2;
