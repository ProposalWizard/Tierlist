"use client";

import { useCallback, useEffect, useState } from "react";
import { startSlowPoll } from "@/lib/slowPoll";
import type { AreaView } from "@/lib/hub/areas";
import type { HubJob, Now, Question } from "@/lib/hub/jobs";
import type { Screen } from "@/lib/hub/screens";

export interface HubData { me: string; working: Record<string, Now>; jobs: HubJob[]; questions: Question[]; screens: Screen[]; areas: AreaView[]; problem: string | null }

export function ago(iso: string | null) {
  if (!iso) return "nothing this week";
  const m = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
  return m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`;
}

/** The hub's data, asked for gently (lib/slowPoll.ts), and its one way of saving. */
export function useHub() {
  const [data, setData] = useState<HubData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/admin/hub", { cache: "no-store" });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setData(j); setError(null);
    } catch (e) { setError((e as Error).message || "Could not load the hub."); }
  }, []);
  useEffect(() => { load(); return startSlowPoll(load); }, [load]);
  const post = useCallback(async (body: object) => {
    const r = await fetch("/api/admin/hub", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setError(j.error || "That did not work."); return null; }
    return j;
  }, []);
  return { data, error, load, post };
}
