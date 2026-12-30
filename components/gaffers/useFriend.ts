"use client";
/** Keeps one room open: its live line, its heartbeat, the address bar (?room=CODE, so a refresh or a sent link lands back in it). */
import { useCallback, useEffect, useRef, useState } from "react";
import { Room, cleanCode, cleanName, newCode, type Early, type Setup } from "@/lib/gaffers/net/room";
import { wireFor } from "@/lib/gaffers/net/wire";
import type { GameSetup } from "@/lib/gaffers/game";
import type { Match, Side } from "@/lib/gaffers/sim";
import type { Save } from "@/lib/gaffers/save";
import { createClient } from "@/lib/supabase/client";
import type { Final } from "./MatchScreen";

const KEY = "kib.gaffers.room";
interface Kept { code: string; id: string; tally: [number, number, number] }
const kept = (): Kept | null => { try { const k = JSON.parse(sessionStorage.getItem(KEY) ?? "null"); return k && typeof k.id === "string" && typeof k.code === "string" && Array.isArray(k.tally) ? k : null; } catch { return null; } };
const store = (k: Kept) => { try { sessionStorage.setItem(KEY, JSON.stringify(k)); } catch { /* private window */ } };
const address = (code: string | null) => { const u = new URL(location.href); if (code) u.searchParams.set("room", code); else u.searchParams.delete("room"); history.replaceState(history.state, "", u); };
/** The name to show a friend. "You" is only what a new album starts with. */
export const nameOf = (s: Save) => (s.name === "You" ? "" : s.name);

interface Opts { s: Save | null; ready: boolean; onStart: (set: GameSetup, names: [string, string], from: Match | null) => void; onEarly: (f: Final) => void; onRoom: () => void; onName: (n: string) => void }
export function useFriend(o: Opts) {
  const ref = useRef<Room | null>(null), beat = useRef<ReturnType<typeof setInterval>>(), cb = useRef(o), held = useRef<(() => void) | null>(null), [code, setCode] = useState(""), [, turn] = useState(0); cb.current = o;
  const shut = useCallback(() => { clearInterval(beat.current); held.current = null; ref.current?.leave(); ref.current = null; }, []);
  const open = useCallback((want?: string) => {
    const s = cb.current.s; if (!s) return; shut(); const k = kept(), c = cleanCode(want ?? "") || newCode(), again = k?.code === c ? k : null, id = again?.id ?? Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6);
    const room = new Room(c, id, wireFor(c), nameOf(s), s.decks[s.deck]); if (again) room.tally = again.tally; ref.current = room; address(c); setCode(c); store({ code: c, id, tally: room.tally });
    room.onChange = () => { store({ code: c, id, tally: room.tally }); turn((n) => n + 1); };
    room.onStart = (set: Setup, side: Side, from) => { const go = () => cb.current.onStart({ seed: set.seed, decks: set.decks, levels: [set.decks[0].map(() => 1), set.decks[1].map(() => 1)], skill: 0 }, ["You", set.names[side === 0 ? 1 : 0]], from); if (cb.current.ready) go(); else held.current = go; };
    room.onEarly = (e: Early) => { held.current = null; const m = room.last, me = m && room.lastSide === 1 ? 1 : 0, a = m?.teams[me], b = m?.teams[me === 0 ? 1 : 0], n = room.lastName; cb.current.onEarly({ result: e === "i-went" ? "loss" : "win", goals: a?.goals ?? 0, against: b?.goals ?? 0, shots: a?.shots ?? 0, saves: a?.saves ?? 0, how: e === "they-quit" ? `${n} gave up` : e === "they-went" ? `${n} left the match` : "You were away too long" }); };
    beat.current = setInterval(() => room.pulse(document.hidden), 125); cb.current.onRoom();
    if (!nameOf(s)) void createClient().auth.getUser().then(({ data }) => { const n = cleanName((data.user?.user_metadata as { username?: unknown } | undefined)?.username); const now = cb.current.s; if (n && now && !nameOf(now)) { cb.current.onName(n); ref.current?.set({ name: n }); } }).catch(() => {});
  }, [shut]);
  const leave = useCallback(() => { shut(); address(null); setCode(""); }, [shut]);
  // A sent link, or a refresh: straight into the room.
  const has = !!o.s; useEffect(() => { if (!has) return; const c = cleanCode(new URLSearchParams(location.search).get("room") ?? ""); if (c.length === 5) open(c); return shut; }, [has, open, shut]);
  useEffect(() => { if (o.ready && held.current) { const go = held.current; held.current = null; if (ref.current?.playing) go(); } }, [o.ready]);
  useEffect(() => { const w = () => { if (!document.hidden) ref.current?.wake(); }; document.addEventListener("visibilitychange", w); return () => document.removeEventListener("visibilitychange", w); }, []);
  return { room: ref.current, code, open, leave };
}
