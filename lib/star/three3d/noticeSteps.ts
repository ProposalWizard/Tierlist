/**
 * WHAT TO DO WHEN 3D IS OFF OR SLOW (card E8, 28 Dec 2026): the steps behind "How to fix", worded for the thing in
 * your hand. A computer's steps are the two that worked for Mikey (27 Nov 2026). Pure (tests/star/perf3d.mts).
 */
export type NoticeDevice = "iphone" | "android" | "computer";

export function noticeDevice(ua: string, touchPoints = 0): NoticeDevice {
  if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && touchPoints > 1)) return "iphone"; // an iPad says Macintosh
  return /Android/i.test(ua) ? "android" : "computer";
}

export function noticeSteps(d: NoticeDevice, slow: boolean): string[] {
  const still = `Still ${slow ? "slow" : "flat"}?`;
  if (d === "iphone") return [
    "Close the app or browser completely: swipe up, then swipe it off the screen. Open it again.",
    `${still} Turn off Low Power Mode in Settings, Battery.`,
    `${still} Update your iPhone or iPad in Settings, General, Software Update.`,
  ];
  if (d === "android") return [
    "Close the browser completely: open your recent apps and swipe it away. Open it again.",
    `${still} Turn off battery saver, then restart your phone.`,
    `${still} Update your browser in the Play Store.`,
  ];
  return [
    "Close the browser completely (every window, not just this tab) and open it again.",
    `${still} Turn on graphics acceleration. In Chrome: Settings, System, \u201CUse graphics acceleration when available\u201D, then Relaunch.`,
    `${still} Update your browser and your graphics driver.`,
  ];
}
