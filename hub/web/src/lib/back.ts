/** Remembers how a list looked (its filters are in its address), so Back from one thing in it returns to the same list. And which list was looked at last, so Back on a video goes to that one. */
const here = () => location.pathname.split("/")[1] ?? "", at = (list: string) => `hub:list:${here()}:${list}`, last = () => `hub:from:${here()}`;
/** The lists a video can be opened from. */
const LISTS: Record<string, string> = { "/plan": "Plan", "/series": "Series", "/office": "Office", "/edits": "Edits", "/ready": "Ready to upload", "/calendar": "Calendar", "/results": "Results", "/swipe": "Swipe file", "/library": "Library" };
/** A list page calls this whenever its address changes: keepList("/plan"). */
export const keepList = (list: string) => { try { sessionStorage.setItem(at(list), location.search); if (Object.hasOwn(LISTS, list)) sessionStorage.setItem(last(), list); } catch { /* private window */ } };
/** Where Back goes: <Top back={{ href: backTo("/plan"), label: "Plan" }} /> */
export const backTo = (list: string): string => { try { return list + (sessionStorage.getItem(at(list)) ?? ""); } catch { return list; } };
/** The list this tab was on last. A link that was opened straight away came from nowhere, and that is the plan. */
export function cameFrom(): { path: string; href: string; label: string } { let path = "/plan"; try { const l = sessionStorage.getItem(last()); if (l && Object.hasOwn(LISTS, l)) path = l; } catch { /* private window */ } return { path, href: backTo(path), label: LISTS[path]! }; }
