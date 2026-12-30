/** Who is signed in, which profile is open, and who the people in it are. */
import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { ResultOf } from "../../../worker/core/areas";
import type { Me as BookMe, MySpace } from "../../../worker/core/book";
import { ago, clockOf, dayOf, dayWord, momentOf, niceDay, niceWhen } from "../../../shared/time";

export type Me = Pick<BookMe, "person" | "spaces">;
export type { MySpace } from "../../../worker/core/book";
export type Basics = ResultOf<"basics">;

const MeC = createContext<Me | null>(null), OnlyC = createContext<MySpace | null>(null), SpaceC = createContext<{ space: MySpace; basics: Basics } | null>(null);
export const MeProvider = ({ me, children }: { me: Me; children: ReactNode }) => <MeC value={me}>{children}</MeC>;
export const SpaceProvider = ({ space, basics, children }: { space: MySpace; basics: Basics; children: ReactNode }) => <SpaceC value={useMemo(() => ({ space, basics }), [space, basics])}>{children}</SpaceC>;

/** Only the profile itself, for the moment before its basics are here. */
export const SpaceOnly = ({ space, children }: { space: MySpace; children: ReactNode }) => <OnlyC value={space}>{children}</OnlyC>;

export function useMe(): Me { const m = useContext(MeC); if (!m) throw new Error("useMe outside the signed-in part"); return m; }
const useIn = () => { const s = useContext(SpaceC); if (!s) throw new Error("used outside a profile"); return s; };

export interface OpenSpace extends MySpace {
  /** What this person may do here. Hide buttons they can't use; the server checks again anyway. */
  may: { edit: boolean; approve: boolean; own: boolean };
}
export function useSpace(): OpenSpace { const space = useContext(OnlyC); if (!space) throw new Error("used outside a profile"); return useMemo(() => ({ ...space, may: { edit: space.role !== "viewer", approve: space.canApprove, own: space.role === "owner" } }), [space]); }
/** Choices (hooks, series, audiences), saved views and our own rulebook changes. */
export const useBasics = (): Basics => useIn().basics;

export function usePeople() {
  const { people } = useBasics();
  return useMemo(() => {
    const by = new Map(people.map((p) => [p.id, p]));
    return { /** People here now, A to Z. */ list: people.filter((p) => !p.goneAt), get: (id: string | null | undefined) => (id ? by.get(id) ?? null : null), name: (id: string | null | undefined) => (!id ? "" : id === "hub" ? "The hub" : id === "guest" ? "A viewer" : (by.get(id)?.name ?? "Someone")) };
  }, [people]);
}

/** Days and times in the profile's own time zone. */
export function useWhen() {
  const { basics, space: { tz } } = useIn();
  return useMemo(() => ({
    tz, today: dayOf(Date.now(), tz), /** "Today", "Tomorrow", "Mon 28 Dec" */ day: (d: string) => dayWord(d, dayOf(Date.now(), tz)), /** Always "Mon 28 Dec" */ date: (d: string) => niceDay(d, dayOf(Date.now(), tz)),
    /** "Tomorrow, 18:00" */ at: (ms: number) => niceWhen(ms, tz), clock: (ms: number) => clockOf(ms, tz), dayOf: (ms: number) => dayOf(ms, tz), moment: (d: string, c: string) => momentOf(d, c, tz), ago: (ms: number) => ago(ms),
  }), [tz, basics.today]);
}
