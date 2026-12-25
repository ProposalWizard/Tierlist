/** Finding examples, and reading what Claude wrote about them. Pure, so it can be tested. */
import { linkIn, linkKey, SITE_NAMES } from "../../../../shared/link";
import type { Kind } from "../../../../shared/lists";
import type { Swipe } from "../../../../shared/types";

const kept = new WeakMap<Swipe, string>();
/** Everything there is to search in: the title, the maker, our note, and every word of what Claude saw. */
export function wordsIn(s: Swipe): string {
  let w = kept.get(s); if (w === undefined) { const r = s.read; w = [s.title, s.author, s.note, s.hook, ...(s.tags ?? []), SITE_NAMES[s.platform], ...(r ? [r.hook, ...r.beats, r.why, r.copy, r.sound, r.words] : [])].filter(Boolean).join("\n").toLowerCase(); kept.set(s, w); } return w;
}
export type Wanted = { q: string; platform: string; tag: string; kind: string; hook: string; read: string };
/** Does this example fit what is asked for? Every word typed must be in it somewhere. A pasted link finds its own example. */
export function fits(s: Swipe, f: Wanted): boolean {
  if (f.platform && s.platform !== f.platform) return false; if (f.kind && s.kind !== f.kind) return false; if (f.hook && s.hook !== f.hook) return false;
  if (f.tag && !(s.tags ?? []).some((t) => t.toLowerCase() === f.tag.toLowerCase())) return false; if (f.read && (s.state === "read") !== (f.read === "yes")) return false;
  const link = f.q.trim() ? linkOf(f.q) : null; if (link) return !!s.url && linkKey(s.url) === linkKey(link);
  const all = f.q.trim() ? wordsIn(s) : ""; return f.q.toLowerCase().split(/\s+/).every((w) => !w || all.includes(w));
}
/** The link in what someone typed, when there is one. */
export const linkOf = (q: string) => (/[./]/.test(q) ? linkIn(q) : null);

const AZ = (a: string, b: string) => a.localeCompare(b, "en", { sensitivity: "base", numeric: true });
/** What there is to pick from, A to Z, each once. */
export const choicesIn = <T,>(list: readonly T[], of: (s: T) => readonly (string | null | undefined)[]) => { const m = new Map<string, string>(); for (const s of list) for (const v of of(s)) if (v && !m.has(v.toLowerCase())) m.set(v.toLowerCase(), v); return [...m.values()].sort(AZ); };

const TIME = String.raw`(?:(\d{1,2}):)?(\d{1,2}):(\d{2})`;
const BEAT = new RegExp(String.raw`^\s*${TIME}(?:\s*(?:-|–|—|to)\s*(?:\d{1,2}:)?\d{1,2}:\d{2})?`);
/** "0:08-1:01 Prompt, model picker" → from 8 s, "0:08–1:01", the words. No time in front: only the words. */
export function beatOf(line: string): { from: number | null; time: string; words: string } {
  const m = BEAT.exec(line); if (!m) return { from: null, time: "", words: line.trim() };
  const words = line.slice(m[0].length).replace(/^[\s:.,;–—-]+/, "").trim(); if (!words) return { from: null, time: "", words: line.trim() };
  return { from: Number(m[1] ?? 0) * 3600 + Number(m[2]) * 60 + Number(m[3]), time: m[0].trim().replace(/\s*(?:-|–|—|to)\s*/, "–"), words };
}
/** Lines that start with a dot or a dash are points; anything else is a sentence. */
export function pointsOf(text: string): { point: boolean; words: string }[] { return text.split(/\n+/).map((l) => l.trim()).filter(Boolean).map((l) => { const m = /^(?:[•·*▪‣–—-]|\d{1,2}[.)])\s+/.exec(l); return m ? { point: true, words: l.slice(m[0].length) } : { point: false, words: l }; }); }

/** "42K", "1.2m", "42,000" → 42000. Null when it isn't a number. */
export function followersOf(s: string): number | null {
  const m = /^\s*(\d[\d\s,]*(?:\.\d+)?)\s*(k|m|b|thousand|million)?\s*(?:followers|subs|subscribers)?\s*$/i.exec(s); if (!m) return null;
  const n = Number(m[1]!.replace(/[\s,]/g, "")), by = { k: 1e3, thousand: 1e3, m: 1e6, million: 1e6, b: 1e9 }[(m[2] ?? "").toLowerCase()] ?? 1; return Number.isFinite(n) && n * by <= 1e10 ? Math.round(n * by) : null;
}

/** A tall video of three minutes or less is a short, everything else is a long one. Null when we can't tell. */
export const mostlyTall = (f: { seconds: number | null; width: number | null; height: number | null }): "short" | "long" | null => (!f.width || !f.height ? null : f.height > f.width && (f.seconds ?? 0) <= 180 ? "short" : "long");
/** The format a file gives an example, or null to leave it alone. What a person chose stays unless it can't be right, and beside a link a picture only stands in for the video. */
export const formatFrom = (file: Kind | null, s: { url: string | null; kind: Kind | null }): Kind | null => (!file || (s.url ? !!s.kind || file === "static" : !!s.kind && (s.kind === "static") === (file === "static")) ? null : file);
