/**
 * lib/gaffers/save.ts — your album: stickers, decks, division, packs. Kept on
 * this device (Leo, 24 Dec 2026). No money and no waiting: you play, you get packs.
 */
import { CARDS, CARD_IDS, DECK_SIZE, STARTER_DECK, type CardId, type Rarity } from "./cards";

export const DIVISIONS = [
  { name: "Sunday League", at: 0, col: "#8fae5a", dark: "#4c6630" },
  { name: "Saturday League", at: 100, col: "#4fae9a", dark: "#1f655a" },
  { name: "County League", at: 250, col: "#4d9bf0", dark: "#1f55a0" },
  { name: "National League", at: 450, col: "#7b6cf0", dark: "#3d2fa0" },
  { name: "The Big League", at: 700, col: "#e05aa8", dark: "#8e2468" },
  { name: "Champions", at: 1000, col: "#ffb52e", dark: "#a85c00" },
] as const;
export const MAX_LEVEL = 9;
/** Copies needed to go up from each level. */
export const NEED = [0, 2, 3, 5, 8, 12, 18, 26, 36];
export interface Save { v: 1; name: string; points: number; best: number; cards: Partial<Record<CardId, { level: number; have: number }>>; fresh: CardId[]; decks: CardId[][]; deck: number; packs: number; wins: number; losses: number; draws: number; goals: number; streak: number; taught: boolean; sound: boolean; music: boolean; shake: boolean; seed: number }
const KEY = "kib.gaffers.v1";

export function newSave(): Save {
  const cards: Save["cards"] = {}; for (const c of STARTER_DECK) cards[c] = { level: 1, have: 0 }; cards.dummies = { level: 1, have: 0 };
  return { v: 1, name: "You", points: 0, best: 0, cards, fresh: [], decks: [[...STARTER_DECK], [...STARTER_DECK], [...STARTER_DECK]], deck: 0, packs: 0, wins: 0, losses: 0, draws: 0, goals: 0, streak: 0, taught: false, sound: true, music: true, shake: true, seed: (Math.random() * 4294967296) >>> 0 };
}
/** Whatever is in the browser, made safe: a broken or old save never stops the game. */
export function tidy(raw: unknown): Save {
  const d = newSave(); if (!raw || typeof raw !== "object") return d; const r = raw as Partial<Save>, num = (v: unknown, or: number, lo = 0, hi = 1e9) => (typeof v === "number" && isFinite(v) ? Math.min(hi, Math.max(lo, Math.floor(v))) : or), yes = (v: unknown, or: boolean) => (typeof v === "boolean" ? v : or);
  if (r.cards && typeof r.cards === "object") for (const id of CARD_IDS) { const c = r.cards[id]; if (c) d.cards[id] = { level: num(c.level, 1, 1, MAX_LEVEL), have: num(c.have, 0) }; }
  const good = (x: unknown): x is CardId[] => Array.isArray(x) && x.length === DECK_SIZE && new Set(x).size === DECK_SIZE && x.every((c) => !!d.cards[c as CardId] && !!CARDS[c as CardId]);
  if (Array.isArray(r.decks)) d.decks = [0, 1, 2].map((i) => (good(r.decks![i]) ? [...r.decks![i]] : [...STARTER_DECK]));
  return { ...d, name: typeof r.name === "string" && r.name.trim() ? r.name.trim().slice(0, 14) : d.name, points: num(r.points, 0), best: num(r.best, 0), fresh: Array.isArray(r.fresh) ? r.fresh.filter((c) => !!d.cards[c]) : [], deck: num(r.deck, 0, 0, 2), packs: num(r.packs, 0, 0, 99), wins: num(r.wins, 0), losses: num(r.losses, 0), draws: num(r.draws, 0), goals: num(r.goals, 0), streak: num(r.streak, 0), taught: yes(r.taught, false), sound: yes(r.sound, true), music: yes(r.music, true), shake: yes(r.shake, true), seed: num(r.seed, d.seed) };
}
export function loadSave(): Save { try { const t = localStorage.getItem(KEY); return t ? tidy(JSON.parse(t)) : newSave(); } catch { return newSave(); } }
export function keep(s: Save) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private window: play on, nothing kept */ } }

export const divisionOf = (points: number) => { let i = 0; DIVISIONS.forEach((d, k) => { if (points >= d.at) i = k; }); return i; };
export const levelOf = (s: Save, c: CardId) => s.cards[c]?.level ?? 1;
export const canLevel = (s: Save, c: CardId) => { const k = s.cards[c]; return !!k && k.level < MAX_LEVEL && k.have >= NEED[k.level]; };
export function levelUp(s: Save, c: CardId): Save { if (!canLevel(s, c)) return s; const k = s.cards[c]!; return { ...s, cards: { ...s.cards, [c]: { level: k.level + 1, have: k.have - NEED[k.level] } } }; }

function dice(s: Save): [number, Save] { let t = (s.seed + 0x6d2b79f5) >>> 0; const n = { ...s, seed: t }; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return [((t ^ (t >>> 14)) >>> 0) / 4294967296, n]; }
const ODDS: Record<Rarity, number> = { common: 0.6, rare: 0.28, epic: 0.12, icon: 0 };
export interface Pull { card: CardId; isNew: boolean; count: number }
/** Opens one packet: four stickers. The last is never common, and leans towards one you haven't got. */
export function openPack(s0: Save): { save: Save; pulls: Pull[] } {
  if (s0.packs < 1) return { save: s0, pulls: [] }; let s: Save = { ...s0, packs: s0.packs - 1, cards: { ...s0.cards }, fresh: [...s0.fresh] }; const pulls: Pull[] = [], div = divisionOf(s.best); let r: number;
  for (let i = 0; i < 4; i++) {
    const pool = CARD_IDS.filter((c) => CARDS[c].unlock <= div && !pulls.some((p) => p.card === c)), last = i === 3; [r, s] = dice(s);
    const missing = pool.filter((c) => !s.cards[c]); let from = pool; [r, s] = dice(s);
    if (last && missing.length && r < 0.75) from = missing; else { [r, s] = dice(s); let rar: Rarity = r < ODDS.epic ? "epic" : r < ODDS.epic + ODDS.rare || last ? "rare" : "common"; if (!pool.some((c) => CARDS[c].rarity === rar)) rar = last ? "rare" : "common"; const q = pool.filter((c) => CARDS[c].rarity === rar); if (q.length) from = q; }
    [r, s] = dice(s); const card = from[Math.floor(r * from.length)], isNew = !s.cards[card], count = isNew ? 1 : CARDS[card].rarity === "common" ? 3 : CARDS[card].rarity === "rare" ? 2 : 1;
    s.cards[card] = isNew ? { level: 1, have: 0 } : { level: s.cards[card]!.level, have: s.cards[card]!.have + count }; if (isNew && !s.fresh.includes(card)) s.fresh.push(card); pulls.push({ card, isNew, count });
  }
  return { save: s, pulls };
}
export interface Outcome { result: "win" | "loss" | "draw"; goals: number; against: number }
/** Points and packs for a match. You never drop out of a division you have reached. */
export function settle(s: Save, o: Outcome): { save: Save; change: number; packs: number; up: number | null } {
  const div = divisionOf(s.best), floor = DIVISIONS[div].at, streak = o.result === "win" ? s.streak + 1 : 0; const raw = o.result === "win" ? 30 + Math.min(10, (streak - 1) * 2) + (o.against === 0 ? 5 : 0) : o.result === "draw" ? 5 : -(10 + div * 5);
  const points = Math.max(floor, s.points + raw), change = points - s.points, packs = o.result === "win" ? 1 : o.goals > 0 || !s.taught ? 1 : 0; const best = Math.max(s.best, points), now = divisionOf(best);
  return { save: { ...s, points, best, packs: Math.min(99, s.packs + packs + (now > div ? 2 : 0)), wins: s.wins + (o.result === "win" ? 1 : 0), losses: s.losses + (o.result === "loss" ? 1 : 0), draws: s.draws + (o.result === "draw" ? 1 : 0), goals: s.goals + o.goals, streak, taught: true }, change, packs: packs + (now > div ? 2 : 0), up: now > div ? now : null };
}
/** Who you meet next: gets better as you do. Seeded by games played so it is the same until you play it. */
export function rival(s: Save, count: number): { pick: number; skill: number; level: number } {
  const g = s.wins + s.losses + s.draws, div = divisionOf(s.points), lv = s.decks[s.deck].reduce((a, c) => a + levelOf(s, c), 0) / DECK_SIZE; const allowed = Math.min(count, 3 + div * 2);
  return { pick: g < 3 ? g % 3 : (g * 7 + s.wins * 3) % allowed, skill: g === 0 ? 0.1 : Math.min(0.98, 0.24 + s.points / 620 + Math.min(0.15, s.streak * 0.04) - (g < 4 ? 0.08 : 0)), level: Math.min(MAX_LEVEL, Math.max(1, Math.round(lv + [0, 0.3, 0.8, 1.3, 1.8, 2.2][div] + (s.streak > 2 ? 0.4 : 0)))) };
}
