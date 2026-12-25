/**
 * Messages on this phone or computer when the hub needs a person ("Post by hand now", "Post failed").
 * The Settings page uses these; the service worker is web/public/sw.js.
 */
export type PushState = /** they arrive here */ "on" | "off" | /** the person said no in the browser */ "blocked" | /** this browser can't; an iPhone needs the hub on its home screen first */ "cant";
export async function pushState(): Promise<PushState> { return "cant"; }
export async function turnOnPush(): Promise<PushState> { return "cant"; }
export async function turnOffPush(): Promise<PushState> { return "off"; }
