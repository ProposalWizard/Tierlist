/** Everything the office shows, worked out from the same answers the other pages read. No three.js here, so it can be tested. */
import { hasWords, onEdits, upOf } from "../../../../shared/stand";
import type { VideoCard } from "../../../../shared/types";

export type Kind = VideoCard["kind"];
export interface Agent { name: string; kinds: Kind[]; who: string | null }
export interface Room { checks: [boolean, string][]; todo: { what: string; to: string }[] }
export interface Person { id: string; name: string }
const DAY = 86_400_000;
const many = (n: number, one: string, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;
export const short = (n: number | null | undefined) => (n == null ? "—" : n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(n >= 1e5 ? 0 : 1)}K` : String(n));
const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T12:00:00Z`) + n * DAY).toISOString().slice(0, 10);

/**
 * What somebody really has in hand: not out yet, theirs, and either being worked on now, or a cut without a yes, being made or booked
 * for a day close by. Old ideas and films that are long gone stay off. Worked-on first, then by day.
 */
export function inHand(videos: readonly VideoCard[], kinds: readonly Kind[], who: string | null, today: string, dayOf: (ms: number) => string): VideoCard[] {
  const day = (v: VideoCard) => (v.nextPostAt != null && v.postState ? dayOf(v.nextPostAt) : v.planDate);
  const near = (v: VideoCard) => { const d = day(v); return !!d && d >= addDays(today, -1) && d <= addDays(today, 7); };
  return videos.filter((v) => !v.archivedAt && kinds.includes(v.kind) && upOf(v) !== "posted" && (!who || v.who === who) && (!!v.working || (v.stage !== "idea" && near(v))))
    .sort((a, b) => Number(!!b.working) - Number(!!a.working) || (day(a) ?? "9999").localeCompare(day(b) ?? "9999") || a.num - b.num);
}
/** One line on where it stands. */
export function standing(v: VideoCard): string {
  if (upOf(v) === "booked") return "Finished and booked to post";
  if (v.latest && !v.latest.approved) return `Version ${v.latest.n} waits for a yes`;
  if (v.latest) return `Version ${v.latest.n} has its yes`;
  return "Being made, no cut yet";
}

export interface Given { videos: readonly VideoCard[]; rows: readonly { kind: string; at: number; views?: number | null; title?: string | null }[]; swipes: readonly { title: string; at: number; read?: unknown; author?: string | null }[]; me: Person; others: readonly Person[]; brand: string; today: string; now: number; dayOf: (ms: number) => string }
export function officeOf(g: Given) {
  const { videos, rows, swipes, me, now, today, dayOf } = g, live = videos.filter((v) => !v.archivedAt);
  const byViews = <T extends { views?: number | null }>(l: readonly T[]) => [...l].sort((a, b) => (b.views ?? 0) - (a.views ?? 0));
  const screen = (v: VideoCard, tag?: string, tagCol?: string) => ({ img: v.poster, cap: `${v.code} ${v.title}`, short: v.kind !== "long", tag, tagCol, go: v.id, empty: v.title });
  const of = (kind: Kind) => {
    const all = live.filter((v) => v.kind === kind);
    const ready = all.filter((v) => !upOf(v) && v.stage === "ready" && v.latest), wait = all.filter((v) => !upOf(v) && ["look", "fix"].includes(onEdits(v) ?? ""));
    const late = all.filter((v) => !upOf(v) && v.stage !== "ready" && v.planDate && v.planDate < today && v.planDate >= addDays(today, -14)), making = all.filter((v) => v.stage === "script" || v.stage === "making");
    const booked = all.filter((v) => upOf(v) === "booked"), out = all.filter((v) => upOf(v) === "posted").sort((a, b) => (b.outAt ?? b.stageAt) - (a.outAt ?? a.stageAt));
    return { ready, wait, late, making, booked, out, sent: rows.filter((r) => r.kind === kind && now - r.at < 28 * DAY) };
  };
  const L = of("long"), S = of("short"), P = of("static");
  type Of = typeof L;
  const room = (x: Of, checks: [boolean, string][]): Room => ({ checks, todo: [
    ...(x.wait.length ? [{ what: `Watch ${many(x.wait.length, "cut")}`, to: "/edits" }] : []),
    ...(x.ready.length ? [{ what: `Give ${many(x.ready.length, "finished video")} a day`, to: "/ready" }] : []),
    ...(x.late.length ? [{ what: `${many(x.late.length, "video is", "videos are")} past ${x.late.length === 1 ? "its" : "their"} day`, to: "/plan" }] : []),
  ] });
  const within = (x: Of, days: number) => x.sent.some((r) => now - r.at < days * DAY);
  const week = [...Array(7).keys()].filter((i) => rows.some((r) => r.kind === "short" && Math.floor((now - r.at) / DAY) === i)).length;
  const written = swipes.filter((x) => x.read).length, fresh = swipes.filter((x) => now - x.at < 31 * DAY).length, waiting = L.wait.length + S.wait.length + P.wait.length;
  const rooms: Record<string, Room> = {
    long: room(L, [[within(L, 3), "A long video went out in the last 3 days"], [L.booked.length > 0, "The next long video is booked"], [!L.late.length, `Nothing past its day (${L.late.length} now)`], [L.wait.length < 3, `Under 3 cuts waiting (${L.wait.length} now)`], [L.ready.every(hasWords), "Every finished video has its words"]]),
    short: room(S, [[week >= 7, `Something went out every day this week (${week} of 7)`], [S.booked.length >= 3, `3 or more booked ahead (${S.booked.length} now)`], [S.ready.length < 10, `Under 10 finished films with no day (${S.ready.length} now)`], [S.wait.length < 10, `Under 10 cuts waiting (${S.wait.length} now)`], [S.ready.every((v) => v.coverId), "Every finished film has a cover"]]),
    static: room(P, [[P.booked.length > 0, `A picture is booked (${P.booked.length} now)`], [within(P, 7), "A picture went out this week"]]),
    research: { checks: [[fresh >= 10, `10 examples saved this month (${fresh})`], [written >= swipes.length / 2, `Half the examples written up (${written} of ${swipes.length})`]], todo: swipes.length > written ? [{ what: `${many(swipes.length - written, "example")} not written up`, to: "/swipe" }] : [] },
    review: { checks: [[waiting < 5, `Under 5 cuts waiting (${waiting} now)`]], todo: waiting ? [{ what: "Watch what is waiting", to: "/edits" }] : [] },
  };
  const row = (name: string, v: number, col?: string) => [name, String(v), col ?? (v ? "#f2b134" : "#7bd39c")];
  const top = (x: Of) => byViews(x.sent).slice(0, 3).map((r) => [String(r.title ?? "").slice(0, 26), short(r.views)]);
  const fill = (l: object[], m: number, empty: string) => (l.length ? l.slice(0, m) : [{ empty }]);
  const counts = (x: Of) => [row("Making", x.making.length), row("Cuts to watch", x.wait.length, "#6ab0ff"), row("Ready, no day", x.ready.length), row("Late", x.late.length, x.late.length ? "#ef6a5a" : undefined)];
  const wall = (kinds: Kind[], who: string | null, m: number) => fill(inHand(live, kinds, who, today, dayOf).slice(0, m).map((v) => screen(v, v.working ? "ON IT NOW" : "NEXT UP", v.working ? "#1c9c57" : "#2b7fd9")), m, "Nothing on the go");
  const bot = (name: string, kinds: Kind[], who: string | null): Agent => ({ name, kinds, who });
  const [a, b] = [g.others[0], g.others[1]];
  const theirs = (p: Person | undefined) => {
    const list = p ? inHand(live, ["long", "short", "static"], p.id, today, dayOf) : [];
    return { screens: fill(list.slice(0, 3).map((v) => screen(v, v.working ? "ON IT NOW" : "NEXT UP", v.working ? "#1c9c57" : "#2b7fd9")), 3, p ? `Nothing of ${p.name}'s on the go` : "Nobody here yet"), board: [p?.name ?? "Free", [row("On the go", list.length)]], board2: ["Computers", [["Leave a job", "›"]]], bots: [p ? bot(p.name, ["long", "short", "static"], p.id) : null, null] };
  };
  const posted = S.out.filter((v) => v.poster).map((v) => screen(v, "✓ POSTED"));
  const views = rows.filter((r) => now - r.at < 28 * DAY);
  const data = {
    brand: g.brand, names: { mikey: a?.name ?? "Team", leo: b?.name ?? "Spare" },
    std: Object.fromEntries(["long", "short", "static", "research", "review"].map((k) => [k, rooms[k]!.checks]).concat([["second", []], ["mikey", []], ["leo", []]])),
    today: `${many(waiting, "cut")} to watch · ${S.ready.length + L.ready.length} ready with no day`,
    latest: posted[0] ?? { empty: "Nothing out yet" },
    stats: [["Views, 28 days", short(views.reduce((n, r) => n + (r.views ?? 0), 0))], ["Posts", String(views.length)], ["Booked", String(L.booked.length + S.booked.length)], ["Ready", String(L.ready.length + S.ready.length)]],
    rooms: {
      long: { screens: wall(["long"], me.id, 3), board: ["Not uploaded", counts(L)], board2: ["Most watched", top(L)], bots: [bot("YouTube", ["long"], me.id), null] },
      short: { tall: 1, screens: wall(["short", "static"], me.id, 5), board: ["Not uploaded", counts(S)], board2: ["Most watched", top(S)], bots: [bot("Shorts + statics", ["short", "static"], me.id), null] },
      static: { screens: fill(P.out.filter((v) => v.poster).slice(0, 3).map((v) => screen(v, "✓ POSTED")), 3, "No picture out yet"), board: ["Not uploaded", counts(P)], board2: ["Most watched", top(P)], bots: [bot("Statics", ["static"], me.id), null] },
      research: { screens: fill(swipes.slice(0, 3).map((x) => ({ cap: x.title.slice(0, 44), tag: "SAVED", tagCol: "#8a6410", empty: x.author || x.title })), 3, "Nothing saved yet"), board: ["Swipe file", [row("Saved", swipes.length, "#7bd39c"), row("Written up", written, written ? "#7bd39c" : "#ef6a5a")]], board2: ["Computers", [["Leave a job", "›"]]], bots: [null, null] },
      second: { screens: [{ empty: "No second account yet" }, { empty: "Add one to see it here" }, { empty: "" }], board: ["Accounts", [["Promo accounts", "0", "#f2b134"], ["Auto channels", "0", "#f2b134"]]], board2: ["Each would show", [["Views", "—", "#97a2b3"], ["What to change", "—", "#97a2b3"]]], bots: [null, null] },
      mikey: theirs(a), leo: theirs(b),
      review: { screens: fill([...L.wait, ...S.wait, ...P.wait].slice(0, 3).map((v) => screen(v, "WATCH ME", "#2b7fd9")), 3, "Nothing waiting"), board: ["Waiting for you", [row("Long", L.wait.length, "#6ab0ff"), row("Shorts", S.wait.length, "#6ab0ff"), row("Pictures", P.wait.length, "#6ab0ff")]], board2: ["Finished, no day", [row("Long", L.ready.length), row("Shorts", S.ready.length)]], bots: [null, null] },
    },
    report: [["Cuts to watch", String(waiting), "#6ab0ff"], ["Ready, no day", String(L.ready.length + S.ready.length), "#f2b134"], ["Late", String(L.late.length + S.late.length), "#ef6a5a"], ["Booked", String(L.booked.length + S.booked.length), "#7bd39c"]],
    manager: null,
    posters: posted.slice(1, 9).map((p) => ({ ...p, cap: "" })),
  };
  return { data, rooms, names: { lobby: "Lobby", long: "YouTube", short: "Shorts & Reels", static: "Statics", research: "Research", second: "Second accounts", review: "Review", mikey: data.names.mikey, leo: data.names.leo, boss: "Meeting room" } as Record<string, string> };
}
