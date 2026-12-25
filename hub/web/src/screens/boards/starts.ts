/** Ready layouts for an empty whiteboard. Only boxes, empty notes that say what goes in them, and arrows: all of it can be moved, changed or thrown away. */
import type { NoteColour, Rect } from "../../../../shared/board";
import { curve } from "./geo";
import { makeId, type Data, type Kind } from "./store";

export interface Made extends Rect { id: string; kind: Kind; z: number; data: Data }
export interface Start { id: string; name: string; /** For the small picture of it: boxes with notes, across or down. */ parts: { title: string; colour: NoteColour; notes: string[] }[]; arrows: boolean }
export const STARTS: readonly Start[] = [
  { id: "beats", name: "Hook, beats, payoff", arrows: true, parts: [
    { title: "Hook", colour: "yellow", notes: ["What makes them stop scrolling?"] }, { title: "Beats", colour: "blue", notes: ["What happens first?", "And then?", "What keeps them watching?"] }, { title: "Payoff", colour: "green", notes: ["What do they get for staying?"] },
  ] },
  { id: "columns", name: "Ideas in columns", arrows: false, parts: [
    { title: "Ideas", colour: "yellow", notes: ["One idea on each note"] }, { title: "The good ones", colour: "orange", notes: ["Drag the best ones here"] }, { title: "Make these", colour: "green", notes: ["What gets made next"] },
  ] },
];
const NOTE = { w: 236, h: 72 }, PAD = 20, HEAD = 50, GAP = 14, WIDE = NOTE.w + PAD * 2;
/** `tall`: for a phone, one under the other. Gives the things, and the first note to write in. */
export function lay({ parts, arrows }: Start, tall: boolean): { list: Made[]; first: string } {
  const list: Made[] = [], boxes: Made[] = []; let x = 0, y = 0, z = 1, first = ""; const high = (n: number) => HEAD + n * (NOTE.h + GAP) - GAP + PAD, most = Math.max(...parts.map((p) => high(p.notes.length)), arrows ? 0 : 420);
  for (const p of parts) {
    const h = tall ? high(p.notes.length) + (arrows ? 0 : 40) : most, box: Made = { id: makeId(), kind: "box", x, y, w: WIDE, h, z: z++, data: { text: p.title, colour: p.colour } }; boxes.push(box); list.push(box);
    p.notes.forEach((hint, i) => { const id = makeId(); first ||= id; list.push({ id, kind: "note", x: x + PAD, y: y + HEAD + i * (NOTE.h + GAP), w: NOTE.w, h: NOTE.h, z: z++, data: { text: "", colour: p.colour, hint } }); });
    if (tall) y += h + (arrows ? 64 : 24); else x += WIDE + (arrows ? 88 : 24);
  }
  if (arrows) boxes.slice(1).forEach((to, i) => { const from = boxes[i]!, [a, , , b] = curve({ r: from, tied: true }, { r: to, tied: true }).p, ax = Math.min(a.x, b.x), ay = Math.min(a.y, b.y); list.push({ id: makeId(), kind: "arrow", x: ax, y: ay, w: Math.max(1, Math.abs(a.x - b.x)), h: Math.max(1, Math.abs(a.y - b.y)), z: z++, data: { from: [a.x - ax, a.y - ay], to: [b.x - ax, b.y - ay], fromId: from.id, toId: to.id } }); });
  return { list, first };
}
