/** Which video is this post? Compares titles, because posts made by hand carry no number. Pure. */
const plain = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/#\S+/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
const words = (s: string) => new Set(plain(s).split(" ").filter((w) => w.length > 1 && !STOP.has(w)));
const STOP = new Set(["the", "a", "an", "and", "or", "of", "in", "on", "to", "is", "are", "was", "were", "for", "with", "at", "by", "this", "that", "it", "his", "he", "you", "your", "part", "football", "shorts", "short"]);
export function likeness(a: string, b: string): number {
  const x = words(a), y = words(b); if (!x.size || !y.size) return 0;
  let both = 0; for (const w of x) if (y.has(w)) both++;
  return both / Math.min(x.size, y.size) * (both / Math.max(x.size, y.size)) ** 0.35;
}
export interface Guess { id: string; score: number }
/** The most likely videos for a post, best first. Over 0.8 with a clear lead is safe to join without asking. */
export function guessVideo(text: string, videos: { id: string; title: string }[], max = 3): Guess[] {
  return videos.map((v) => ({ id: v.id, score: likeness(text, v.title) })).filter((g) => g.score > 0.34).sort((a, b) => b.score - a.score).slice(0, max);
}
export function sureVideo(text: string, videos: { id: string; title: string }[]): string | null {
  // The very same title, on one video only, is sure however short it is: "Part 2" and "Part 3" differ by one letter.
  const said = plain(text), same = said.length >= 8 ? videos.filter((v) => plain(v.title) === said) : []; if (same.length === 1) return same[0]!.id; if (same.length) return null;
  const [a, b] = guessVideo(text, videos, 2); if (!a) return null;
  const v = videos.find((x) => x.id === a.id)!; return a.score >= 0.8 && words(v.title).size >= 3 && (!b || a.score - b.score > 0.2) ? a.id : null;
}
