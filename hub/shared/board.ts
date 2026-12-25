/** What sits on a whiteboard, and a whiteboard as plain text so any Claude can read it. Pure. */
import type { BoardItem } from "./types";

export const NOTE_COLOURS = ["yellow", "green", "blue", "pink", "orange", "grey"] as const;
export type NoteColour = (typeof NOTE_COLOURS)[number];
/** `data` for each kind of thing. x, y, w and h (on the item) are the box it fills, in board units; arrows and pen lines are measured from x, y. */
export interface BoardData {
  note: { text: string; colour?: NoteColour };
  text: { text: string; size?: "s" | "m" | "l" };
  box: { text?: string; colour?: NoteColour };
  image: { fileId: string; name?: string; text?: string };
  link: { url: string; title?: string; text?: string };
  /** A saved example, one of our own videos, an uploaded file, or a link that plays. */
  video: { swipeId?: string; videoId?: string; fileId?: string; url?: string; title?: string; text?: string };
  /** fromId and toId: the things it is tied to. It follows them when they move. */
  arrow: { from: [number, number]; to: [number, number]; fromId?: string; toId?: string; text?: string; colour?: NoteColour };
  /** x1, y1, x2, y2, … */
  pen: { points: number[]; colour?: NoteColour; size?: number };
}
const said = (i: BoardItem) => { const d = i.data as { text?: string; title?: string; name?: string; url?: string }; return [d.title ?? d.name, d.text, d.url].filter(Boolean).join(" · ").replace(/\s+/g, " ").trim(); };
const KIND: Partial<Record<BoardItem["kind"], string>> = { note: "Note", text: "Words", box: "Box", image: "Picture", link: "Link", video: "Video" };
/** The whiteboard in reading order (rows from the top, left to right), then what the arrows join. */
export function boardText(items: BoardItem[]): string {
  const live = items.filter((i) => !i.goneAt), things = live.filter((i) => i.kind !== "arrow" && i.kind !== "pen").sort((a, b) => Math.round(a.y / 120) - Math.round(b.y / 120) || a.x - b.x), num = new Map(things.map((t, k) => [t.id, k + 1]));
  const inside = (p: BoardItem, x: number, y: number) => x >= p.x - 24 && x <= p.x + p.w + 24 && y >= p.y - 24 && y <= p.y + p.h + 24, find = (x: number, y: number) => things.find((p) => p.kind !== "box" && inside(p, x, y)) ?? things.find((p) => inside(p, x, y));
  const lines = things.map((t) => `${num.get(t.id)}. ${KIND[t.kind] ?? t.kind}${(t.data as { colour?: string }).colour ? ` (${(t.data as { colour?: string }).colour})` : ""}: ${said(t) || "(empty)"}`);
  const joins = live.filter((i) => i.kind === "arrow").flatMap((i) => { const d = i.data as unknown as BoardData["arrow"]; if (!Array.isArray(d.from) || !Array.isArray(d.to)) return []; const a = things.find((t) => t.id === d.fromId) ?? find(i.x + d.from[0], i.y + d.from[1]), b = things.find((t) => t.id === d.toId) ?? find(i.x + d.to[0], i.y + d.to[1]); return a && b && a !== b ? [`${num.get(a.id)} → ${num.get(b.id)}${d.text ? ` (${d.text})` : ""}`] : []; });
  return [...lines, ...(joins.length ? ["", "Arrows:", ...joins] : [])].join("\n") || "The whiteboard is empty.";
}
