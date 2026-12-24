/**
 * lib/fansFc/types.ts — the shapes of Fans FC's rows (Harry, 1 Dec 2026).
 * Tables: supabase/migrations/fans_fc.sql. Pure: types and small constants.
 */
import type { FansPosition } from "./names";

export const CRESTS = ["shield", "round", "star"] as const;
export type FansCrest = (typeof CRESTS)[number];

/** The one club row (id 1). */
export interface FansClub {
  /** Null until the followers vote it (Day 1). */
  name: string | null;
  kit_primary: string;
  kit_secondary: string;
  crest: FansCrest;
  league_name: string;
  /** Today's day number, from 1. */
  day: number;
  /** How good the squad is on the game's rating scale (the lowest ladder level is 50). */
  squad_strength: number;
  tiktok_url: string | null;
  updated_at?: string;
}

export const DEFAULT_CLUB: FansClub = {
  name: null,
  kit_primary: "#16a34a",
  kit_secondary: "#ffffff",
  crest: "shield",
  league_name: "Sunday League Division 7",
  day: 1,
  squad_strength: 47,
  tiktok_url: null,
};

/** The name shown when the followers haven't voted one yet. */
export const WORKING_NAME = "Fans FC";
export const clubName = (c: Pick<FansClub, "name">) => c.name?.trim() || WORKING_NAME;

export type SquadStatus = "pending" | "approved" | "removed";

/** A squad row as the public page sees it (no Discord id). */
export interface FansPlayer {
  id: string;
  display_name: string;
  position: FansPosition;
  shirt_number: number | null;
  joined_at: string;
  status: SquadStatus;
}

/** One goal in a Fans FC match. `squad_id` is null for an opponent's goal or an unnamed trialist. */
export interface FansGoal {
  side: "us" | "them";
  minute: number;
  squad_id: string | null;
  name: string | null;
  assist?: string | null;
}

/** Another game in the same round of the league. */
export interface OtherResult { home: string; away: string; hs: number; as: number }

export interface FansMatch {
  id?: string;
  day: number;
  opponent: string;
  home: boolean;
  goals_for: number;
  goals_against: number;
  /** Our scorers, by squad id + name + minute. */
  scorers: FansGoal[];
  /** Every goal in the match, both sides, in minute order, plus the rest of the round. */
  events: { goals: FansGoal[]; others: OtherResult[]; seed: number; strength: number; opponentStrength: number };
  played_at?: string;
}
