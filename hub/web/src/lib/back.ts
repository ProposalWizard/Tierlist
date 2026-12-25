/** Remembers how a list looked (its filters are in its address), so Back from one thing in it returns to the same list. */
const at = (list: string) => `hub:list:${location.pathname.split("/")[1] ?? ""}:${list}`;
/** A list page calls this whenever its address changes: keepList("/plan"). */
export const keepList = (list: string) => { try { sessionStorage.setItem(at(list), location.search); } catch { /* private window */ } };
/** Where Back goes: <Top back={{ href: backTo("/plan"), label: "Plan" }} /> */
export const backTo = (list: string): string => { try { return list + (sessionStorage.getItem(at(list)) ?? ""); } catch { return list; } };
