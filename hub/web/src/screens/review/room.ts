/** What the parts of the review screen share: the version on show, its notes, and the note being written. */
import { createContext, useContext, useSyncExternalStore } from "react";
import type { Ink, Shape } from "../../../../shared/notes";
import type { VersionView } from "../../../../shared/types";
import type { ResultOf } from "../../lib/hub";
import type { VideoData } from "../video/part";
import type { Deck } from "./deck";

export type NoteRow = ResultOf<"notes.list">[number];
export type Tool = "point" | Shape["k"];
export interface Room {
  video: VideoData["video"]; versions: VersionView[]; version: VersionView; /** Pictures, not a film. */ still: boolean; deck: Deck;
  notes: NoteRow[] | undefined;
  /** The note whose place and drawing are on the picture. */ picked: NoteRow | null; pick: (n: NoteRow | null, o?: { stay?: boolean }) => void;
  /** Shows another version, at the same moment. */ open: (versionId: string) => void;
  page: number; turn: (page: number) => void;
  tool: Tool | null; setTool: (t: Tool | null) => void; ink: Ink; setInk: (c: Ink) => void;
  /** Starts a note at this moment: puts you in the box, and on a phone opens the writing screen. */ start: () => void; stop: () => void; writing: boolean;
  phone: boolean;
  /** The web address of a moment or a note, to send to someone. */ link: (o: { t?: number; n?: string }) => string;
}
const RoomC = createContext<Room | null>(null);
export const RoomProvider = RoomC.Provider;
export function useRoom(): Room { const r = useContext(RoomC); if (!r) throw new Error("used outside the review screen"); return r; }

/* ------------------------------------------------ the note being written: kept while you look at other tabs, or by accident reload */
export interface Draft { text: string; /** About all of it, not one moment. */ whole: boolean; x: number | null; y: number | null; shapes: Shape[]; /** The note being changed, and the moment it has. */ of?: string; at?: number | null; /** What was half written before, given back afterwards. */ was?: Draft }
export const NOTHING: Draft = { text: "", whole: false, x: null, y: null, shapes: [] };
const drafts = new Map<string, Draft>(), ears = new Set<() => void>(), key = (id: string) => `hub:note:${id}`;
export function draftOf(id: string): Draft { let d = drafts.get(id); if (!d) { try { d = { ...NOTHING, ...(JSON.parse(sessionStorage.getItem(key(id)) ?? "{}") as Partial<Draft>) }; } catch { d = NOTHING; } drafts.set(id, d); } return d; }
export function setDraft(id: string, p: Partial<Draft>) { const d = { ...draftOf(id), ...p }; drafts.set(id, d); try { if (d.text || d.shapes.length || d.x !== null || d.of) sessionStorage.setItem(key(id), JSON.stringify(d)); else sessionStorage.removeItem(key(id)); } catch { /* private window */ } ears.forEach((f) => f()); }
export const useDraft = (id: string): Draft => useSyncExternalStore((f) => (ears.add(f), () => ears.delete(f)), () => draftOf(id));
