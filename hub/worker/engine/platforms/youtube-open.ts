/**
 * A YouTube channel's numbers before anybody has connected it, from the two lists YouTube publishes for feed readers: the channel's newest 15 shorts
 * and its newest 15 long videos, each with its title, when it went out, its views and its likes. No key and no sign-in, so a profile starts with real
 * numbers. Connecting the channel goes on with the very same rows, and adds everything older, watch time and comments.
 *
 * YouTube has lists of the most watched ones too. They are left alone: next to hits only, every ordinary post would look weak.
 */
import type * as T from "../../../shared/types";
import { isPublic } from "../../../shared/account";
import { tubeStill } from "../../../shared/link";
import type { After, Engine } from "../engine";
import { AGENT, alone } from "../look";
import { plain } from "../lookup";
import { Plain } from "../platform";
import { underWay } from "./once";
import { linkTo } from "./youtube";

const HOUR = 3_600_000, DAY = 24 * HOUR, SHUT = "YouTube's public list didn't answer. The hub will try again.";
const LISTS = [["UUSH", "short"], ["UULF", "long"]] as const;
type Post = { externalId: string; link: string; kind: "short" | "long"; title: string; caption: string; thumb: string; at: number; numbers: { views: number | null; likes: number | null } };

/** One list, as it comes: Atom, one <entry> for each video. What can't be read is left out. */
export function entries(xml: string, kind: Post["kind"]): Post[] {
  return xml.split("<entry>").slice(1, 60).flatMap((x): Post[] => {
    const one = (re: RegExp) => re.exec(x)?.[1] ?? "", id = one(/<yt:videoId>([\w-]{6,20})</), at = Date.parse(one(/<published>([^<]{10,40})</)), title = plain(one(/<title>([^<]*)</), 200), text = one(/<media:description>([^<]*)</).split(/\r?\n/, 200).map((l) => plain(l, 1500)).join("\n").trim().slice(0, 9000), n = (s: string) => (/^\d{1,13}$/.test(s) ? Number(s) : null);
    return id && title && !Number.isNaN(at) ? [{ externalId: id, link: linkTo(id, kind === "short"), kind, title, caption: text, thumb: tubeStill(id, kind === "short"), at, numbers: { views: n(one(/<media:statistics views="(\d+)"/)), likes: n(one(/<media:starRating count="(\d+)"/)) } }] : [];
  });
}
/** The newest of both lists: two requests. Null when YouTube has neither for this channel. */
async function newest(e: Engine, a: T.Account): Promise<Post[] | null> {
  const all: Post[] = []; let there = 0;
  for (const [list, kind] of LISTS) {
    const real = "https://www.youtube.com/feeds/videos.xml", r = await e.fetch(`${e.env.PRETEND ? e.host(real) : real}?playlist_id=${list}${a.externalId!.slice(2)}`, { redirect: "manual", headers: { accept: "application/atom+xml, text/xml", "user-agent": AGENT } }, 20);
    // A channel without a single short has no such list.
    if (r.status === 404) { await r.body?.cancel(); continue; } if (!r.ok) { await r.body?.cancel(); throw new Plain(SHUT); } there++; all.push(...entries((await r.text()).slice(0, 2_000_000), kind));
  }
  return there ? all : null;
}
/** Is this one out? For when the sign-in has ended just after the hub asked for it, or while YouTube had its time: everybody can see that. Null: the lists don't show it, or don't answer, and that says nothing. */
export async function shownToAll(e: Engine, a: T.Account, id: string): Promise<{ link: string; at: number } | null> {
  if (alone(e) || !isPublic(a)) return null; try { return (await newest(e, a))?.find((p) => p.externalId === id) ?? null; } catch { return null; }
}
export async function openNumbers(e: Engine, a: T.Account, asked = false): Promise<After> {
  // A developer's machine never touches the real YouTube.
  if (alone(e)) return { again: e.now + DAY, data: null };
  try {
    const all = await newest(e, a); if (!all) throw new Plain(`YouTube shows nothing for ${a.name}. Is it still the same channel? Connect it to be sure.`);
    // What the hub is putting there itself says so when it is out. Taken for one that somebody posted by hand, it would stop itself.
    const own = new Set(underWay(e, a).map((t) => t.step!.id)); e.do("sync.save", { accountId: a.id, posts: all.filter((p) => !own.has(p.externalId)) }); if (asked) e.within((c) => c.touch("accounts", "results")); return { again: e.now + (all.some((p) => e.now - p.at < 3 * DAY) ? 2 : 6) * HOUR, data: null };
  } catch (x) { if (!(x instanceof Plain)) console.warn("public list", x instanceof Error ? x.name : "trouble"); e.do("sync.failed", { accountId: a.id, note: x instanceof Plain ? x.message : SHUT }); return { again: e.now + 3 * HOUR, data: null }; }
}
