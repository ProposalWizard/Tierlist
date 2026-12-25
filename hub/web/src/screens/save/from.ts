/** Reads what a phone or the browser button hands over in the address: /save?title=&text=&url= . Pure, so it can be tested. */
import { linkIn } from "../../../../shared/link";

/** Names of apps, which some of them send as the title. */
const APP = /^(tiktok|youtube|youtube shorts|instagram|facebook|x|twitter|chrome|safari)$/i;
export interface Handed { link: string | null; /** What the other app called it. Only a guess: the real title replaces it when we find it. */ title: string | null }
export function handedOver(search: string): Handed {
  const p = new URLSearchParams(search), text = p.get("text") ?? "", title = p.get("title") ?? "";
  // An iPhone shortcut puts the link in as it is, so everything after "url=" belongs to it, its own ? and & too.
  const raw = /[?&]url=(https?:\/\/.*)$/i.exec(search)?.[1]?.replace(/&(?:title|text)=.*$/i, "").split(/%0[ad]|%20|\+?\s/i)[0];
  const link = linkIn(raw ?? p.get("url") ?? "") ?? linkIn(text) ?? linkIn(title);
  const words = [title, text].map((s) => s.replace(/https?:\/\/\S+/gi, " ").replace(/\s+/g, " ").trim().replace(/[\s:–—-]+$/, "")).find((s) => s.length > 1 && !APP.test(s));
  return { link, title: words ? words.slice(0, 300) : null };
}
