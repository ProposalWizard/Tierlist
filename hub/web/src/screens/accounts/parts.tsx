/** Small pieces of the Accounts page: an account's face, what it did this week, and the way in to each platform. */
import { useState, type ReactNode } from "react";
import { Link, useSearchParams } from "wouter";
import { KINDS, kindCount, PLATFORM, type Kind, type Platform } from "../../../../shared/lists";
import type { Account } from "../../../../shared/types";
import { ButtonLink, Notice, Pick, PlatformMark, useAccounts } from "../../kit";
import { useBook, type ResultOf } from "../../lib/hub";
import { useMe, useSpace } from "../../lib/me";
import { and } from "../settings/bits";
import css from "./accounts.module.css";
import { GroupName } from "./GroupName";

export type View = ResultOf<"accounts.list">["accounts"][number];

/** An account's own picture with the platform's mark on it. Without a picture, just the mark. */
export function Face({ platform, picture, size = 44 }: { platform: string; picture?: string | null; size?: number }) {
  const [bad, setBad] = useState<string | null>(null), shows = picture && bad !== picture;
  return <span className={css.face} style={{ width: size, height: size }}>{shows ? <><img src={picture} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBad(picture)} /><i><PlatformMark platform={platform} size={Math.round(size * 0.32)} /></i></> : <PlatformMark platform={platform} size={Math.round(size * 0.5)} />}</span>;
}

/** People leave the first part off: "facebook.com/knowitball" is a web address too. */
export const webAddress = (s: string) => { const v = s.trim(); return v && !/^[a-z]+:/i.test(v) && /^[\w-]+(\.[\w-]+)+([/?#:]|$)/.test(v) ? `https://${v}` : v; };

/** What this account can be asked to post in a week. By hand means anything. */
export const kindsFor = (a: Pick<View, "platform" | "how" | "target">): Kind[] => KINDS.filter((k) => a.how === "hand" || a.how === "practice" || PLATFORM[a.platform].auto.includes(k) || a.target?.[k]);
/** Can anything go out there now: by itself, by hand, or pretend? Until then its goals for the week are only noise. */
export const isOn = (a: Pick<View, "how" | "state">) => a.how === "hand" || a.how === "practice" || a.state === "ok";
/** "3 of 5 shorts" and "0 of 1 long", and whether the week is already done. */
export function weekWords(a: Pick<View, "target" | "thisWeek" | "how" | "state">): { words: string[]; done: boolean } {
  const t = isOn(a) ? a.target ?? {} : {}, w = a.thisWeek, on = KINDS.filter((k) => t[k] || w[k]);
  const say = (k: Kind, n: number) => (k === "long" ? `${n} long` : kindCount(k, n));
  return { words: on.map((k) => (t[k] ? `${w[k] ?? 0} of ${say(k, t[k]!)}` : say(k, w[k]!))), done: KINDS.some((k) => t[k]) && KINDS.every((k) => (w[k] ?? 0) >= (t[k] ?? 0)) };
}

/* ------------------------------------------------ the way in */
interface Door { app: "google" | "meta" | "service"; /** The key the hub needs. */ key: string; /** Where the person is sent to sign in. */ to: string; /** What would scare someone who wasn't told. */ warn?: string }
const META = "Tick your Page and your Instagram there, and allow everything.";
const DOOR: Partial<Record<Platform, Door>> = { youtube: { app: "google", key: "Google", to: "Google", warn: "It will say it hasn't checked this app: press Advanced, then the line that starts with Go to, and allow everything." }, instagram: { app: "meta", key: "Meta", to: "Facebook", warn: META }, facebook_page: { app: "meta", key: "Meta", to: "Facebook", warn: META }, tiktok: { app: "service", key: "posting service", to: "TikTok" }, x: { app: "service", key: "posting service", to: "X" } };
/** How each platform is joined, and whether the hub has the key for it yet. */
export function useDoors() {
  const { id } = useSpace(), { person } = useMe(), q = useBook("hub.about", {}), door = (p: Platform) => DOOR[p] ?? null;
  return {
    door, admin: person.admin, /** Whoever can put a key in. */ ask: q.data?.admins[0] ?? "the person who runs the hub",
    /** null while we don't know yet. */ open: (p: Platform): boolean | null => { const d = door(p); return !d ? false : q.data ? q.data.apps.includes(d.app) : null; },
    href: (platform: Platform, to: { account?: string; group?: string | null } = {}) => { const s = new URLSearchParams({ space: id, platform }); if (to.account) s.set("account", to.account); if (to.group) s.set("group", to.group); return `${location.origin}/connect/${door(platform)!.app}?${s}`; },
  };
}
export type Doors = ReturnType<typeof useDoors>;
/** A plain link, so the whole page goes to the platform's own sign-in. */
export const Connect = ({ of: a, doors, children = "Connect", go, small }: { of: Pick<Account, "id" | "platform" | "name">; doors: Doors; children?: ReactNode; go?: boolean; small?: boolean }) => <ButtonLink href={doors.href(a.platform, { account: a.id })} target="_self" go={go} small={small} aria-label={`${String(children)}: ${a.name}, ${PLATFORM[a.platform].name}`}>{children}</ButtonLink>;

/** One line on top when accounts can't be connected because the hub has no key for them yet. */
export function KeysFirst({ platforms, doors }: { platforms: Platform[]; doors: Doors }) {
  const shut = [...new Set(platforms)].filter((p) => doors.open(p) === false && doors.door(p)); if (!shut.length) return null;
  const keys = ["Google", "Meta", "posting service"].filter((k) => shut.some((p) => doors.door(p)!.key === k)), one = doors.door(shut[0]!)!.app, all = keys.length === 3, say = `${and(keys)} key${keys.length > 1 ? "s" : ""}`;
  return <Notice tone="warn">{all ? "Accounts" : and(shut.map((p) => PLATFORM[p].name).sort())} can't connect yet. The hub needs its {say} first. {doors.admin ? <Link href={`/settings?tab=apps${keys.length === 1 ? `&app=${one}` : ""}`} className={css.link}>Add {keys.length > 1 ? "them" : "it"}</Link> : `Ask ${doors.ask} to add ${keys.length > 1 ? "them" : "it"}.`}</Notice>;
}

/* ------------------------------------------------ groups */
const NEW = "\u0000new";
/** Which group? The last line makes a new one. */
export function GroupPick({ value, onValue, ...p }: { value: string | null; onValue: (id: string) => void; "aria-label"?: string }) {
  const { q } = useAccounts(), [fresh, setFresh] = useState(false), groups = [...(q.data?.groups ?? [])].sort((a, b) => a.name.localeCompare(b.name));
  return <><Pick {...p} value={value} onValue={(v) => (v === NEW ? setFresh(true) : v && onValue(v))} options={[...groups.map((g) => ({ value: g.id, label: g.name })), { value: NEW, label: "New group…" }]} empty={groups.length ? undefined : "Main"} />{fresh && <GroupName onClose={() => setFresh(false)} onMade={(g) => { setFresh(false); onValue(g.id); }} />}</>;
}

/** A window that has its own address (?open=…), so the phone's Back button closes it. */
let pushed = false;
export function useOpen(key: string): [string | null, (v: string) => void, () => void] {
  const [params, set] = useSearchParams(), v = params.get(key);
  return [v, (to) => { pushed = true; set((p) => { p.set(key, to); return p; }); }, () => { if (pushed) { pushed = false; history.back(); } else set((p) => { p.delete(key); return p; }, { replace: true }); }];
}
