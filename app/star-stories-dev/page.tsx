"use client";

/**
 * THE STORY PLAYER — every story, playable start to finish (job Q, Harry 28 Nov 2026: "Is the stories
 * test page working well in a way where I can actually click on a story and play through every element?"
 * … "Make it SUPER EASY. We need to be able to play through every story and see every option").
 *
 * Opens on a grid of every story (title, tier colour, club, stage, one line; search and filters; endings
 * seen / total; a red dot on a story that broke on this device). One tap plays it in a test career made to
 * suit it (lib/star/life/storyPlay.ts) on the game's own story screens (StoryPlayer's StoryScreen: the live
 * 3D talk, the 3D phone, game screens, mini-games, cut scenes, cards, invitations), with its map
 * (StoryTree) under it: every element a node, every answer a line, lit as you play. Time between beats
 * passes at once. Small controls: back to the grid, restart, back one answer, see the other answers,
 * walk (plays itself), every branch (each answer at least once), the log of what each answer changed.
 * Nothing is saved to a career: only what you have seen and what broke, on this device.
 *
 * Test hook for the headless run (scripts/life/story-play-all.mjs): window.__sp.
 */
import { Component, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import PageGuide from "@/components/admin/PageGuide";
import { BroadcastPage } from "@/components/admin/broadcast/BroadcastPage";
import { pitchFont } from "@/components/star/ui/pitchFont";
import "@/components/star/ui/pitchLook.css";
import "@/components/star/ui/flat.css";
import "@/components/star/ui/glassLook.css";
import "@/components/star/life/decision.css";
import { StoryScreen, useStory, type StoryView } from "@/components/star/life/StoryPlayer";
import StoryTree, { kindLook } from "@/components/star/life/StoryTree";
import type { CareerState } from "@/lib/star/types";
import type { LifeArc, StoryTier } from "@/lib/star/life/types";
import type { FactOverride } from "@/lib/star/life/facts";
import { ALL_ARCS, WAITING_ARCS, arcById, beatOf } from "@/lib/star/life/arcBook";
import { arcsOf, playEnding } from "@/lib/star/life/arcs";
import { activityDone, cardLive, diceActivity, nodeLive, talkNode } from "@/lib/star/life/talk";
import { sceneCtxFor } from "@/lib/star/life/storyCutscenes";
import { buildMap, type MapNode, type StoryMap } from "@/lib/star/life/storyMap";
import { fillClock, unearned, jumpTo, letPass, nextSteps, openNext, settleObjective, setupFor, storyCareer, type NextStep, type StorySetup } from "@/lib/star/life/storyPlay";
import { lifeWeek } from "@/lib/star/life/people";
import { lifeOf } from "@/lib/star/life/director";
import { scrapbookOf } from "@/lib/star/life/scrapbook";
import { mulberry32 } from "@/lib/star/season";
import { CHAMPIONSHIP_CLUBS, LEAGUE_ONE_CLUBS, LEAGUE_TWO_CLUBS, NATIONAL_LEAGUE_CLUBS, NATIONAL_LEAGUE_NORTH_CLUBS, PREMIER_LEAGUE_CLUBS } from "@/lib/star/clubs";
import NEW_LIST from "@/lib/star/life/storyNew.json";

// ── What a story is, for the grid ──────────────────────────────────────────

const TIER_COLOUR: Record<StoryTier, string> = { common: "#94a3b8", uncommon: "#22c55e", rare: "#3b82f6", "very-rare": "#a855f7", legendary: "#f5c542" };
const TIER_WORD: Record<StoryTier, string> = { common: "Common", uncommon: "Uncommon", rare: "Rare", "very-rare": "Very rare", legendary: "Legendary" };
const STAGE_WORD: Record<string, string> = { "first-seasons": "First seasons", "breaking-through": "Breaking through", established: "Established", peak: "Peak", veteran: "Veteran", "last-seasons": "Last seasons", any: "Any time" };
const NEW_IDS = new Set<string>((NEW_LIST as { ids: string[] }).ids);
const WAITING = new Set(WAITING_ARCS.map((a) => a.id));

interface Info { arc: LifeArc; tier: StoryTier; stage: string; club: string; game: boolean; cut: boolean; shape: string; ends: number; isNew: boolean; waiting: boolean; text: string }

function infoOf(arc: LifeArc): Info {
  const when = (arc.start?.when ?? []).join(" ");
  const m = /\b(?:club|opponent|everClub):([a-z0-9-]+)/.exec(when);
  const castClub = arc.cast.find((c) => (c as { club?: string }).club && (c as { club?: string }).club !== "first") as { club?: string } | undefined;
  const slug = m?.[1] ?? castClub?.club;
  const club = slug ? slug.replace(/-/g, " ").replace(/\b\w/g, (x) => x.toUpperCase()) : "Any club";
  const nodes = arc.beats.flatMap((b) => Object.values(b.event.talk?.nodes ?? {}));
  const game = nodes.some((n) => !!n.activity);
  const cut = arc.beats.some((b) => !!b.cutscene || Object.values(b.event.talk?.nodes ?? {}).some((n) => (n.replies ?? []).some((r) => !!r.cutscene)) || Object.values(b.event.talk?.ends ?? {}).some((os) => os.some((o) => !!o.cutscene)) || b.event.choices.some((c) => c.outcomes.some((o) => !!o.cutscene)));
  const shape = (arc as { shape?: { kind?: string } }).shape?.kind ?? "";
  return {
    arc, tier: arc.start?.tier ?? "common", stage: arc.start?.stage ?? "any", club, game, cut, shape, ends: arc.ends.length,
    isNew: NEW_IDS.has(arc.id), waiting: WAITING.has(arc.id),
    text: `${arc.title} ${arc.summary} ${arc.id} ${club} ${arc.owner}`.toLowerCase(),
  };
}

// ── What this device remembers (the only thing saved: seen endings and nodes, and what broke) ──

const SEEN_KEY = "kib-stories-seen-v1";
const BROKEN_KEY = "kib-stories-broken-v1";
type Seen = Record<string, { e: string[]; n: string[]; l: string[] }>;
type Broken = Record<string, { where: string; why: string; red: boolean }>;
function readJson<T>(k: string, d: T): T { try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as T) : d; } catch { return d; } }
function writeJson(k: string, v: unknown) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window */ } }

// ── A screen that crashed shows where, not a blank ─────────────────────────

class Catch extends Component<{ children: ReactNode; onError: (msg: string) => void; fallback: (msg: string) => ReactNode }, { err: string | null }> {
  state = { err: null as string | null };
  static getDerivedStateFromError(e: unknown) { return { err: String((e as Error)?.message ?? e).slice(0, 240) }; }
  componentDidCatch(e: unknown) { this.props.onError(String((e as Error)?.message ?? e).slice(0, 240)); }
  render() { return this.state.err ? this.props.fallback(this.state.err) : this.props.children; }
}

// ── The player's state at a moment (for going back) ────────────────────────

interface Between { kind: "next" | "over"; steps: NextStep[]; done?: string; endTitle?: string; first?: boolean }
interface LogRow { id: number; node: string; beat: string; said?: string; text?: string; chips: string[]; kind: "answer" | "time" | "ending" | "broke" }
interface Snap { career: CareerState; view: StoryView | null; between: Between | null; path: string[]; log: LogRow[]; node: string; opts: string[] }

const LEVEL_CLUBS: readonly (readonly string[])[] = [PREMIER_LEAGUE_CLUBS, CHAMPIONSHIP_CLUBS, LEAGUE_ONE_CLUBS, LEAGUE_TWO_CLUBS, NATIONAL_LEAGUE_CLUBS, NATIONAL_LEAGUE_NORTH_CLUBS];
const LEVEL_WORD = ["Premier League", "Championship", "League One", "League Two", "National League", "National League North"];

/** The other answers' choice ids at a screen, in order. */
function optionsOf(v: StoryView | null, between: Between | null): string[] {
  if (between?.kind === "next") return between.steps.flatMap(stepIds);
  if (!v) return [];
  if ((v.k === "talk" || v.k === "card") && !v.picked) return v.live.choices.filter((c) => !c.locked).map((c) => c.id);
  if (v.k === "invite") return ["attend", "send-apologies", "ignore"];
  if (v.k === "ring") return ["answer", "ignore"];
  return [];
}
function stepIds(s: NextStep): string[] {
  if (s.kind === "objective") return ["met", "miss"];
  if (s.kind === "clock") return [`clock:${s.beat}`];
  if (s.gate) return [`beat:${s.beat}`, `unearned:${s.beat}`];
  return s.offer && s.ignored ? [`beat:${s.beat}`, `pass:${s.beat}`] : [`beat:${s.beat}`];
}

const DELAY = { normal: { look: 1500, after: 1700, cut: 4500, game: 1600, between: 1200 }, fast: { look: 350, after: 350, cut: 900, game: 400, between: 250 } };

export default function StoriesPage() {
  // ── the grid ──
  const infos = useMemo(() => ALL_ARCS.map(infoOf), []);
  const [q, setQ] = useState("");
  const [tier, setTier] = useState<string>("");
  const [stage, setStage] = useState<string>("");
  const [club, setClub] = useState<string>("");
  const [shape, setShape] = useState<string>("");
  const [flags, setFlags] = useState<Record<string, boolean>>({});
  const [seen, setSeen] = useState<Seen>({});
  const [broken, setBrokenList] = useState<Broken>({});
  useEffect(() => { setSeen(readJson(SEEN_KEY, {})); setBrokenList(readJson(BROKEN_KEY, {})); }, []);
  const clubs = useMemo(() => Array.from(new Set(infos.map((i) => i.club))).sort((a, b) => (a === "Any club" ? -1 : b === "Any club" ? 1 : a.localeCompare(b))), [infos]);
  const shapes = useMemo(() => Array.from(new Set(infos.map((i) => i.shape).filter(Boolean))).sort(), [infos]);
  const shown = infos.filter((i) => (!q || i.text.includes(q.toLowerCase())) && (!tier || i.tier === tier) && (!stage || i.stage === stage) && (!club || i.club === club)
    && (!shape || i.shape === shape) && (!flags.new || i.isNew) && (!flags.game || i.game) && (!flags.cut || i.cut) && (!flags.broken || !!broken[i.arc.id]) && (!flags.unseen || !(seen[i.arc.id]?.e.length)));
  const endsSeen = infos.reduce((a, i) => a + Math.min(i.ends, seen[i.arc.id]?.e.length ?? 0), 0);
  const endsAll = infos.reduce((a, i) => a + i.ends, 0);

  // ── the player ──
  const [arcId, setArcId] = useState<string | null>(null);
  const [career, setCareerState] = useState<CareerState | null>(null);
  const [setup, setSetup] = useState<StorySetup | null>(null);
  const [between, setBetween] = useState<Between | null>(null);
  const [path, setPath] = useState<string[]>([]);
  const [log, setLog] = useState<LogRow[]>([]);
  const [broke, setBroke] = useState<{ where: string; why: string; red: boolean } | null>(null);
  const [issues, setIssues] = useState<string[]>([]);
  const [walk, setWalk] = useState<null | "walk" | "every" | "last">(null);
  const [fast, setFast] = useState(false);
  const [layoutMode, setLayout] = useState<"split" | "scene" | "map">("split");
  const [panel, setPanel] = useState<null | "others" | "log" | "career" | "jump">(null);
  const [toastText, setToast] = useState<string | null>(null);
  const [everyDone, setEveryDone] = useState<string | null>(null);
  const careerRef = useRef<CareerState | null>(null);
  careerRef.current = career;
  const setCareer = useCallback((c: CareerState) => { careerRef.current = c; setCareerState(c); }, []);
  const rngRef = useRef(mulberry32(20261128));
  const facts: FactOverride = useMemo(() => ({ lastRating: 6.4, lastLost: false, lastWon: false, lastGoals: 0, ...(setup?.facts ?? {}) }), [setup]);
  const toast = useCallback((t: string) => { setToast(t); window.setTimeout(() => setToast((s) => (s === t ? null : s)), 2600); }, []);
  const story = useStory({ career, setCareer, rng: () => rngRef.current(), facts, toast, allowDice: true });
  const arc = arcId ? arcById(arcId) ?? ALL_ARCS.find((a) => a.id === arcId) ?? null : null;
  const map: StoryMap | null = useMemo(() => (arc ? buildMap(arc) : null), [arc]);
  const choiceStack = useRef<Snap[]>([]);
  const nodeSnaps = useRef<Map<string, Snap>>(new Map());
  const tried = useRef<Map<string, Set<string>>>(new Map());
  const returnSnap = useRef<Snap | null>(null);
  const [pending, setPending] = useState<{ node: string; id: string } | null>(null);
  const hintNode = useRef<string | null>(null);
  const logId = useRef(1);
  const sceneRef = useRef<HTMLDivElement>(null);
  const run = career && arcId ? arcsOf(career)[arcId] : undefined;
  const view = story.view;
  const viewRef = useRef(view);
  viewRef.current = view;

  // ── where we are on the map ──
  const nodeNow = useMemo((): string | null => {
    if (!map) return null;
    if (broke) return path[path.length - 1] ?? null;
    if (between?.kind === "over") return between.done ? `e:${between.done}` : null;
    if (between?.kind === "next") {
      const s = between.steps[0];
      if (s?.kind === "objective") { const id = Array.from(map.byId.keys()).find((k) => k.startsWith("o:") && (map.out.get(k) ?? []).some((e) => e.to === `h:${s.met}`)); return id ?? null; }
      if (s?.kind === "beat" && s.gate && map.byId.has(`g:${s.beat}`)) return `g:${s.beat}`;
      if (between.first) return s?.kind === "beat" ? (map.byId.has(`of:${s.beat}`) ? `of:${s.beat}` : `h:${s.beat}`) : null;
      if (s?.kind === "beat" && s.offer && map.byId.has(`of:${s.beat}`)) return `of:${s.beat}`;
      return null; // the time skip: stay on the result, its lines to the next beats split out
    }
    const v = view;
    if (!v) return null;
    const has = (id: string) => (map.byId.has(id) ? id : null);
    if (v.k === "talk") return v.picked ? has(`r:${v.b.beat}:${v.b.lastReply?.end ?? ""}`) ?? hintNode.current : has(`t:${v.b.beat}:${v.b.node}`);
    if (v.k === "activity") return has(`t:${v.b.beat}:${v.b.node}`);
    if (v.k === "card") return v.picked ? has(`r:${v.b.beat}:@${v.picked.choiceId}`) ?? has(`r:${v.b.beat}:${v.picked.choiceId}`) ?? hintNode.current : has(`t:${v.b.beat}:card`);
    if (v.k === "invite") return has(`inv:${v.b.beat}`);
    if (v.k === "ring") return has(`ring:${v.b.beat}`);
    if (v.k === "cutscene") {
      const beat = v.play?.beat ?? (v.then && "b" in v.then ? v.then.b.beat : undefined);
      const last = path[path.length - 1];
      const cands = map.nodes.filter((n) => n.kind === "cutscene" && n.cutscene === v.id && (!beat || n.beat === beat));
      return (cands.find((n) => (map.out.get(last ?? "") ?? []).some((e) => e.to === n.id)) ?? cands[0])?.id ?? null;
    }
    if (v.k === "notices") return hintNode.current;
    return null;
  }, [map, view, between, broke, path]);
  const current = nodeNow ?? path[path.length - 1] ?? null;

  // A new node joins the path (with the hidden steps between, e.g. the beat's header), is kept for
  // jumping back, and is remembered as seen on this device.
  useEffect(() => {
    if (!nodeNow || !map || !arcId) return;
    setPath((p) => {
      if (p[p.length - 1] === nodeNow) return p;
      const last = p[p.length - 1];
      let add = [nodeNow];
      if (last && !(map.out.get(last) ?? []).some((e) => e.to === nodeNow)) {
        // up to two hidden steps between (result → beat → talk)
        for (const e1 of map.out.get(last) ?? []) {
          if ((map.out.get(e1.to) ?? []).some((e) => e.to === nodeNow)) { add = [e1.to, nodeNow]; break; }
          const e2 = (map.out.get(e1.to) ?? []).find((x) => (map.out.get(x.to) ?? []).some((e) => e.to === nodeNow));
          if (e2) { add = [e1.to, e2.to, nodeNow]; break; }
        }
      }
      const np = [...p, ...add];
      const s = readJson<Seen>(SEEN_KEY, {});
      const mine = s[arcId] ?? { e: [], n: [], l: [] };
      const ns = new Set(mine.n); add.forEach((x) => ns.add(x));
      const ls = new Set(mine.l); for (let i = Math.max(1, np.length - add.length); i < np.length; i++) ls.add(`${np[i - 1]}>${np[i]}`);
      const es = new Set(mine.e); for (const x of add) if (x.startsWith("e:")) es.add(x.slice(2));
      s[arcId] = { e: Array.from(es), n: Array.from(ns), l: Array.from(ls) };
      writeJson(SEEN_KEY, s); setSeen(s);
      return np;
    });
  }, [nodeNow, map, arcId]);
  // keep a snapshot at every node (tap a played node to go back there)
  useEffect(() => {
    if (!nodeNow || !careerRef.current) return;
    nodeSnaps.current.set(nodeNow, { career: careerRef.current, view, between, path, log, node: nodeNow, opts: optionsOf(view, between) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodeNow, path.length]);

  // ── starting ──
  const start = useCallback((id: string, s?: StorySetup) => {
    const a = arcById(id) ?? ALL_ARCS.find((x) => x.id === id);
    if (!a) return;
    rngRef.current = mulberry32(20261128);
    choiceStack.current = []; nodeSnaps.current = new Map(); tried.current = new Map(); returnSnap.current = null; hintNode.current = null;
    setPath([]); setLog([]); setBroke(null); setIssues([]); setPanel(null); setEveryDone(null); setPending(null);
    setArcId(id);
    let made: ReturnType<typeof storyCareer>;
    try { made = storyCareer(a, s); } catch (e) { setBroke({ where: a.beats[0].id, why: `The test career could not be made: ${String(e).slice(0, 160)}`, red: true }); return; }
    setSetup(made.setup);
    const first = a.beats[0];
    story.act.close();
    // an offer that can be let pass is the story's first choice: shown before the beat
    if (first.event.entry?.kind === "offer" && first.event.entry.ifIgnored) {
      setCareer(made.career);
      setBetween({ kind: "next", first: true, steps: [{ kind: "beat", beat: first.id, title: first.title, from: lifeWeek(made.career), gap: 0, when: "Now", main: true, repeat: false, offer: true, ignored: first.event.entry.ifIgnored }] });
      return;
    }
    setBetween(null);
    if (WAITING.has(id)) { setCareer(made.career); setBroke({ where: first.id, why: `This story waits for its game (“${a.needsActivity}”), which is not built yet. Until it is, the story never plays in the game, and it cannot play here.`, red: false }); return; }
    if (!story.act.openAt(id, first.id, made.career)) setBroke({ where: first.id, why: "The first beat could not open: its people cannot be cast in this career.", red: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setCareer]);

  const close = () => { setWalk(null); story.act.close(); setArcId(null); setBetween(null); setBroke(null); setPanel(null); };

  // ── marks: broken, issues ──
  const markBroken = useCallback((where: string, why: string, red = true) => {
    if (!arcId) return;
    setBroke({ where, why, red });
    const b = readJson<Broken>(BROKEN_KEY, {});
    b[arcId] = { where, why, red };
    writeJson(BROKEN_KEY, b); setBrokenList(b);
    setLog((l) => [...l, { id: logId.current++, node: where, beat: where, kind: "broke", text: why, chips: [] }]);
  }, [arcId]);
  const markIssue = useCallback((why: string) => {
    setIssues((l) => (l.includes(why) ? l : [...l, why]));
    if (!arcId) return;
    const b = readJson<Broken>(BROKEN_KEY, {});
    if (!b[arcId]?.red) { b[arcId] = { where: current ?? "", why, red: false }; writeJson(BROKEN_KEY, b); setBrokenList(b); }
  }, [arcId, current]);

  // ── the story moved on with nothing on screen: the next step, or the ending ──
  useEffect(() => {
    if (!arcId || !career || view || between || broke) return;
    const nx = nextSteps(career, arcId, facts);
    if (nx.steps.length) { setBetween({ kind: "next", steps: nx.steps, done: nx.done }); return; }
    if (nx.done) {
      setBetween({ kind: "over", steps: [], done: nx.done, endTitle: nx.endTitle });
      setLog((l) => [...l, { id: logId.current++, node: `e:${nx.done}`, beat: "", kind: "ending", text: nx.endTitle ?? nx.done, chips: map?.byId.get(`e:${nx.done}`)?.chips ?? [] }]);
      // reached an ending with nothing broken: this story is fine on this device now
      const b = readJson<Broken>(BROKEN_KEY, {});
      if (b[arcId] && !issues.length) { delete b[arcId]; writeJson(BROKEN_KEY, b); setBrokenList(b); }
      return;
    }
    markBroken(path[path.length - 1] ?? "", "The story stops here: no beat comes next and it has no ending.");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arcId, career, view, between, broke]);

  // ── answering (wrapped so the player can go back, log and walk) ──
  const pushChoice = () => {
    const c = careerRef.current;
    if (!c || !current) return;
    choiceStack.current.push({ career: c, view, between, path, log, node: current, opts: optionsOf(view, between) });
    if (choiceStack.current.length > 120) choiceStack.current.shift();
  };
  const markTried = (node: string | null, id: string) => { if (!node) return; const s = tried.current.get(node) ?? new Set(); s.add(id); tried.current.set(node, s); };
  const addLog = (said: string) => setLog((l) => [...l, { id: logId.current++, node: current ?? "", beat: view && "b" in view ? beatOf(arc!, view.b.beat)?.title ?? view.b.beat : "", kind: "answer", said, chips: [] }]);

  const talkChoose = (id: string, timedOut = false) => {
    if (view?.k !== "talk" || view.picked) return;
    pushChoice(); markTried(current, id);
    addLog(view.live.choices.find((c) => c.id === id)?.label ?? id);
    const r = talkNode(view.b)?.replies?.find((x) => x.id === id);
    hintNode.current = r?.end ? `r:${view.b.beat}:${r.end}` : null;
    story.talkChoose(id, timedOut);
  };
  const cardChoose = (id: string) => {
    if (view?.k !== "card" || view.picked) return;
    pushChoice(); markTried(current, id);
    addLog(view.live.choices.find((c) => c.id === id)?.label ?? id);
    hintNode.current = `r:${view.b.beat}:${id}`;
    story.cardChoose(id);
  };
  const inviteChoose = (a: string) => {
    if (view?.k !== "invite") return;
    pushChoice(); markTried(current, a);
    addLog(a === "attend" ? "Go" : a === "ignore" ? "Don't answer" : "Send your apologies");
    hintNode.current = a === "attend" ? null : `r:${view.b.beat}:@${a}`;
    story.inviteChoose(a);
  };
  const ringChoose = (a: "answer" | "ignore") => {
    if (view?.k !== "ring") return;
    pushChoice(); markTried(current, a);
    addLog(a === "answer" ? (view.b.event.template === "text-thread" ? "Open it" : "Pick up") : "Let it ring");
    hintNode.current = a === "answer" ? null : `ring:${view.b.beat}`;
    story.ringChoose(a);
  };
  const activityResult = (res: Parameters<typeof story.activityResult>[0]) => {
    if (view?.k !== "activity" || !careerRef.current) return;
    const s = activityDone(careerRef.current, view.b, res);
    hintNode.current = s.step.kind === "end" ? `r:${view.b.beat}:${s.step.end}` : null;
    setLog((l) => [...l, { id: logId.current++, node: current ?? "", beat: beatOf(arc!, view.b.beat)?.title ?? "", kind: "answer", said: `${view.activity.name}: ${res.abandoned ? "stopped" : res.won ? "won" : "lost"} (${res.score}${res.oppScore !== undefined ? ` v ${res.oppScore}` : ""})${res.byDice ? " · by the dice" : ""}`, chips: [] }]);
    story.activityResult(res);
  };
  // Only the screen on show may move the story on: a cut scene skipped a moment ago (or a reply's
  // delayed tap) still calls back from the screen it was on, and must not pull that old screen back.
  const live = (f: () => void) => { if (viewRef.current === view) f(); };
  const proxy = {
    ...story,
    talkChoose: (id: string, t?: boolean) => live(() => talkChoose(id, t)),
    cardChoose: (id: string) => live(() => cardChoose(id)),
    inviteChoose: (a: string) => live(() => inviteChoose(a)),
    ringChoose: (a: "answer" | "ignore") => live(() => ringChoose(a)),
    activityResult: (r: Parameters<typeof story.activityResult>[0]) => live(() => activityResult(r)),
    cutsceneDone: () => live(() => story.cutsceneDone()),
    next: () => live(() => story.next()),
  };

  // what an answer changed: the result's own words (bars, people, memories), plus the scrapbook and unlocks
  useEffect(() => {
    if (!view || (view.k !== "talk" && view.k !== "card") || !view.picked) return;
    const res = view.picked.result;
    const c = careerRef.current;
    const chips = [...res.changes.map((x) => x.label), ...res.remembered.map((m) => `🧠 ${m.who} remembers “${m.tag}”`)];
    const ex = view.extras;
    for (const u of ex?.unlocked ?? []) chips.push(`🔓 ${u.name}`);
    if (ex?.got) chips.push(`🎁 ${ex.got.what}`);
    if (ex?.promiseMade) chips.push(`🤝 ${ex.promiseMade.text}`);
    for (const p of ex?.promisesKept ?? []) chips.push(`✅ Kept: ${p.text}`);
    for (const p of ex?.promisesBroken ?? []) chips.push(`❌ Broken: ${p.text}`);
    if (ex?.objective) chips.push(`🎯 ${ex.objective.text}`);
    if (c) { const sb = scrapbookOf(lifeOf(c), lifeWeek(c)).filter((x) => x.week === lifeWeek(c)); for (const x of sb) chips.push(`📒 ${x.line}`); }
    setLog((l) => {
      const i = l.length - 1;
      if (i < 0 || l[i].kind !== "answer" || l[i].text) return l;
      return [...l.slice(0, i), { ...l[i], text: res.text, chips }];
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view && (view.k === "talk" || view.k === "card") ? view.picked : null]);

  // ── the next step (time passes at once) ──
  const runStep = (id: string) => {
    const c = careerRef.current;
    if (!c || !arcId || between?.kind !== "next") return;
    pushChoice(); markTried(current, id);
    const [k, b] = id.split(":");
    const rng = () => rngRef.current();
    if (k === "met" || k === "miss") {
      const r = settleObjective(c, arcId, k === "met");
      setLog((l) => [...l, { id: logId.current++, node: current ?? "", beat: "", kind: "time", text: `Objective ${k === "met" ? "met" : "missed"}`, chips: [] }]);
      setCareer(r.career); setBetween(null); return;
    }
    if (k === "clock") {
      const step = between.steps.find((s) => s.kind === "clock" && s.beat === b);
      setCareer(fillClock(c, arcId, step && step.kind === "clock" ? step.clock : "")); setBetween(null);
      setLog((l) => [...l, { id: logId.current++, node: current ?? "", beat: "", kind: "time", text: "Seasons pass: the clock fills", chips: [] }]);
      return;
    }
    const step = between.steps.find((s) => s.kind === "beat" && s.beat === b);
    if (!step || step.kind !== "beat") return;
    const j = jumpTo(c, step.from, arcId, rng, facts);
    if (j.notices.length) setLog((l) => [...l, ...j.notices.map((n) => ({ id: logId.current++, node: current ?? "", beat: "", kind: "time" as const, text: `${n.title}: ${n.text}`, chips: (n.changes ?? []).map((x) => x.label) }))]);
    else if (step.gap > 0) setLog((l) => [...l, { id: logId.current++, node: current ?? "", beat: "", kind: "time", text: step.when, chips: [] }]);
    setBetween(null);
    if (k === "unearned") {
      const r = unearned(j.career, arcId, b, rng, facts);
      if (!r) { setCareer(j.career); markBroken(`g:${b}`, "The earned gate has no ending for “never earned it”."); return; }
      setCareer(r.career);
      hintNode.current = `r:${b}:@unearned`;
      addLog("Never earned it");
      story.setView({ k: "card", b: r.live, live: { ...cardLive(r.career, r.live, facts), lines: [], choices: [] }, picked: { choiceId: "@unearned", result: r.result }, extras: r.extras, post: "empty-chair" });
      return;
    }
    if (k === "pass") {
      const r = letPass(j.career, arcId, b, rng, facts);
      if (!r) { markBroken(`of:${b}`, "Letting the offer pass did nothing (no ending for it)."); return; }
      setCareer(r.career);
      hintNode.current = `r:${b}:${beatOf(arc!, b)?.event.entry?.ifIgnored}`;
      addLog("Let it pass");
      story.setView({ k: "card", b: { ...r.live, stage: "card" }, live: { ...cardLive(r.career, r.live, facts), lines: [], choices: [] }, picked: { choiceId: beatOf(arc!, b)?.event.entry?.ifIgnored ?? "", result: r.result }, extras: r.extras, post: "empty-chair" });
      return;
    }
    const o = openNext(j.career, arcId, b);
    if (!o) { setCareer(j.career); markBroken(`h:${b}`, `“${step.title}” could not open: its people cannot be cast in this career.`); return; }
    story.act.openAt(arcId, b, j.career);
  };

  // ── going back ──
  const restore = useCallback((s: Snap) => {
    setBroke(null);
    setCareer(s.career);
    story.act.close();
    story.setView(s.view);
    setBetween(s.between);
    setPath(s.path);
    setLog(s.log);
    hintNode.current = null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setCareer]);
  const backOne = () => { const s = choiceStack.current.pop(); if (s) restore(s); else toast("No answer to go back to yet."); };

  /** Play a different answer at the last choice (or here), then "Come back" returns. */
  const playOther = (snap: Snap, id: string) => {
    const c = careerRef.current;
    if (c && !returnSnap.current) returnSnap.current = { career: c, view, between, path, log, node: current ?? "", opts: [] };
    const i = choiceStack.current.indexOf(snap);
    if (i >= 0) choiceStack.current = choiceStack.current.slice(0, i);
    restore(snap);
    setPending({ node: snap.node, id });
    setPanel(null);
  };
  const comeBack = () => { const s = returnSnap.current; returnSnap.current = null; if (s) restore(s); };

  // a choice waiting to be made once its screen is back
  const doChoice = useCallback((id: string) => {
    if (between?.kind === "next") { runStep(id); return; }
    if (view?.k === "talk" && !view.picked) talkChoose(id);
    else if (view?.k === "card" && !view.picked) cardChoose(id);
    else if (view?.k === "invite") inviteChoose(id);
    else if (view?.k === "ring") ringChoose(id as "answer" | "ignore");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, between]);
  useEffect(() => {
    if (!pending || current !== pending.node) return;
    const t = window.setTimeout(() => { setPending(null); doChoice(pending.id); }, 80);
    return () => window.clearTimeout(t);
  }, [pending, current, doChoice]);

  // ── tap a node on the map: a played one goes back there; any other is opened as it would play ──
  const jump = (id: string) => {
    setPanel(null);
    const snap = nodeSnaps.current.get(id);
    if (snap) { const i = choiceStack.current.findIndex((x) => x.node === id); if (i >= 0) choiceStack.current = choiceStack.current.slice(0, i); restore(snap); return; }
    const n = map?.byId.get(id);
    const c = careerRef.current;
    if (!n || !c || !arcId || !arc) return;
    setBroke(null); setWalk(null);
    if (n.kind === "ending" || n.kind === "objective") {
      const into = (map!.into.get(id) ?? []).map((e) => map!.byId.get(e.from)!).find((x) => x.kind === "result");
      if (into) { jump(into.id); return; }
      if (n.kind === "objective") { setBetween({ kind: "next", steps: nextSteps(c, arcId, facts).steps.filter((s) => s.kind === "objective") }); }
      return;
    }
    const beat = n.beat;
    if (!beat) return;
    if (n.kind === "beat" || n.kind === "card" || n.kind === "invite" || (n.kind === "cutscene" && id === `cs:${beat}`)) { setBetween(null); if (!story.act.openAt(arcId, beat, c)) markBroken(id, "This beat could not open in this career."); return; }
    if (n.kind === "offer") { const b = beatOf(arc, beat)!; setBetween({ kind: "next", first: true, steps: [{ kind: "beat", beat, title: b.title, from: lifeWeek(c), gap: 0, when: "Now", main: true, repeat: false, offer: true, ignored: b.event.entry?.ifIgnored ?? null }] }); story.act.close(); return; }
    const o = openNext(c, arcId, beat);
    if (!o) { markBroken(id, "This beat could not open in this career."); return; }
    setBetween(null);
    if (n.kind === "talk3d" || n.kind === "phone" || n.kind === "screen" || n.kind === "game") {
      const live = { ...o.live, node: n.node!, round: 2 };
      const tn = talkNode(live);
      setCareer(o.career);
      story.setView(tn?.activity ? { k: "activity", b: { ...live, played: true }, activity: tn.activity, before: o.career } : { k: "talk", b: live, live: nodeLive(o.career, live, facts), before: o.career });
      return;
    }
    if (n.kind === "cutscene" && n.cutscene) {
      setCareer(o.career);
      const nextNode = (map!.out.get(id) ?? [])[0]?.to;
      hintNode.current = nextNode ?? null;
      story.setView({ k: "cutscene", id: n.cutscene, ctx: sceneCtxFor(o.career, o.live, n.cutscene), then: null });
      return;
    }
    if (n.kind === "result" && n.end) {
      // the talk node that has this answer, so the screen shows what you said
      const t = arc.beats.find((b) => b.id === beat)?.event.talk;
      const nodeId = t ? Object.entries(t.nodes).find(([, nd]) => (nd.replies ?? []).some((r) => r.end === n.end))?.[0] : undefined;
      const reply = nodeId ? t!.nodes[nodeId].replies!.find((r) => r.end === n.end) : undefined;
      const live = { ...o.live, node: nodeId ?? o.live.node, lastReply: reply };
      if (!t || n.end.startsWith("@") || !reply) {
        const choice = o.live.event.choices.find((ch) => ch.id === n.end);
        const r = choice ? playEnding(o.career, { ...live, lastReply: { id: choice.id, label: choice.label, tone: choice.tone } }, n.end, { rng: () => rngRef.current(), facts }, { choice: choice as never, outs: choice.outcomes }) : playEnding(o.career, live, n.end, { rng: () => rngRef.current(), facts });
        setCareer(r.career);
        hintNode.current = id;
        story.setView({ k: "card", b: { ...live, stage: "card" }, live: { ...cardLive(r.career, live, facts), lines: [], choices: [] }, picked: { choiceId: n.end, result: r.result }, extras: r.extras, post: choice ? undefined : "empty-chair" });
        return;
      }
      const before = o.career;
      const r = playEnding(o.career, live, n.end, { rng: () => rngRef.current(), facts });
      setCareer(r.career);
      hintNode.current = id;
      story.setView({ k: "talk", b: live, live: nodeLive(before, live, facts), before, picked: { choiceId: reply.id, result: r.result, timedOut: false }, extras: r.extras });
    }
  };

  // ── walking: the story plays itself (first answers), or every branch (each answer at least once) ──
  const pickFor = (node: string | null, opts: string[], mode: "walk" | "every" | "last"): string | undefined => {
    if (!opts.length) return undefined;
    if (mode === "last") return opts[opts.length - 1];
    if (mode === "walk") return opts[0];
    const t = tried.current.get(node ?? "") ?? new Set<string>();
    return opts.find((o) => !t.has(o)) ?? opts[0];
  };
  useEffect(() => {
    if (!walk || !arcId) return;
    const d = fast ? DELAY.fast : DELAY.normal;
    let t = 0;
    const go = (ms: number, f: () => void) => { t = window.setTimeout(f, ms); };
    if (broke) {
      if (walk === "every") go(d.between, () => backtrack()); else setWalk(null);
      return () => window.clearTimeout(t);
    }
    if (between?.kind === "over") {
      if (walk === "every") go(d.after, () => backtrack()); else go(10, () => setWalk(null));
      return () => window.clearTimeout(t);
    }
    if (between?.kind === "next") {
      const opts = optionsOf(null, between);
      // walk: the main line (repeats only when nothing else comes)
      const main = between.steps.find((s) => s.kind !== "beat" || !s.repeat) ?? between.steps[0];
      const id = walk === "walk" ? stepIds(main)[0] : walk === "last" ? stepIds(main)[stepIds(main).length - 1] : pickFor(current, opts.filter((o) => !o.startsWith("beat:") || !between.steps.find((s) => s.kind === "beat" && `beat:${s.beat}` === o && s.repeat) || opts.length === 1), "every");
      if (id) go(d.between, () => runStep(id));
      return () => window.clearTimeout(t);
    }
    const v = view;
    if (!v) return;
    if ((v.k === "talk" || v.k === "card") && !v.picked) { const id = pickFor(current, optionsOf(v, null), walk); if (id) go(d.look, () => doChoice(id)); }
    else if (v.k === "invite" || v.k === "ring") { const id = pickFor(current, optionsOf(v, null), walk); if (id) go(d.look, () => doChoice(id)); }
    else if (v.k === "activity") go(d.game, () => { const c = careerRef.current; if (c) activityResult(diceActivity(c, v.b, v.activity, mulberry32(7))); });
    else if (v.k === "cutscene") go(d.cut, () => { if (viewRef.current === v) story.cutsceneDone(); });
    else go(d.after, () => { if (viewRef.current === v) story.next(); });
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [walk, view, between, broke, fast, current]);

  /** Every branch: back to the deepest answer with one not tried yet; done when there is none. */
  const backtrack = () => {
    while (choiceStack.current.length) {
      const s = choiceStack.current.pop()!;
      const t = tried.current.get(s.node) ?? new Set<string>();
      if (s.opts.some((o) => !t.has(o))) { restore(s); return; }
    }
    setWalk(null);
    const m = map;
    const s = readJson<Seen>(SEEN_KEY, {})[arcId ?? ""];
    setEveryDone(`Every branch played: ${s?.e.length ?? 0} of ${arc?.ends.length ?? 0} endings, ${m ? m.nodes.filter((n) => s?.n.includes(n.id)).length : 0} of ${m?.nodes.length ?? 0} parts of the story seen.`);
  };

  // ── checks a crash cannot catch: a 3D talk with no picture, a game that never opened ──
  useEffect(() => {
    if (!view || !map || !current) return;
    const n = map.byId.get(current);
    if (!n) return;
    const t = window.setTimeout(() => {
      const el = sceneRef.current;
      if (!el) return;
      if (n.kind === "game" && view.k === "activity" && !el.querySelector("canvas, [data-activity], [data-drill], [data-gym], [data-sprint], button")) markIssue(`${n.id}: the game did not open`);
      const beat = arc && n.beat ? beatOf(arc, n.beat) : undefined;
      if (n.kind === "talk3d" && view.k === "talk" && beat?.stage === "3d" && !el.querySelector("canvas")) markIssue(`${n.id}: no 3D picture (the place has no 3D yet, or the 3D failed)`);
      if (view.k !== "cutscene" && el.innerText.trim().length < 3 && !el.querySelector("canvas, img")) markIssue(`${n.id}: blank screen`);
      if (view.k === "cutscene" && !el.querySelector("canvas")) markIssue(`${n.id}: the cut scene showed no picture`);
    }, fast ? 2500 : 7000);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, view?.k]);
  // an error the page throws while a story plays (a 3D file, a script) is noted on the story
  useEffect(() => {
    if (!arcId) return;
    const on = (e: ErrorEvent) => { if (!/ResizeObserver|Script error/.test(e.message)) markIssue(`${current ?? "?"}: ${e.message.slice(0, 140)}`); };
    const rej = (e: PromiseRejectionEvent) => markIssue(`${current ?? "?"}: ${String(e.reason?.message ?? e.reason).slice(0, 140)}`);
    window.addEventListener("error", on); window.addEventListener("unhandledrejection", rej);
    return () => { window.removeEventListener("error", on); window.removeEventListener("unhandledrejection", rej); };
  }, [arcId, current, markIssue]);

  // a mini-game fills the screen
  const scene = layoutMode === "map" ? "map" : view?.k === "activity" ? "scene" : layoutMode;

  // ── the headless run's hook (scripts/life/story-play-all.mjs) ──
  const latest = useRef({ start, setWalk, setFast, current, between, view, broke, issues, path, arcId, log });
  latest.current = { start, setWalk, setFast, current, between, view, broke, issues, path, arcId, log };
  useEffect(() => {
    (window as unknown as { __sp?: unknown }).__sp = {
      start: (id: string) => latest.current.start(id),
      walk: (mode: "walk" | "every" | "last" | null, f = true) => { latest.current.setFast(f); latest.current.setWalk(mode); },
      state: () => {
        const L = latest.current;
        return { arc: L.arcId, node: L.current, view: L.view?.k ?? null, between: L.between?.kind ?? null, end: L.between?.done ?? null, broke: L.broke, issues: L.issues, path: L.path.length, walking: !!walkRef.current, log: L.log.slice(-3).map((r) => r.said ?? r.text) };
      },
      close: () => close(),
      /** What the story's record holds and what could come next (for a report on a story that stops). */
      debug: () => { const c = careerRef.current, id = latest.current.arcId; return c && id ? { run: arcsOf(c)[id], week: lifeWeek(c), steps: nextSteps(c, id).steps } : null; },
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // a short trail of screens, for the headless run's report on a story that stops
  useEffect(() => { const w = window as unknown as { __spv?: string[] }; (w.__spv ??= []).push(`${view?.k ?? "-"}${view && "b" in view ? `:${view.b.beat}` : ""}${between ? `|${between.kind}` : ""}`); if (w.__spv.length > 30) w.__spv.shift(); }, [view, between]);
  const walkRef = useRef(walk);
  walkRef.current = walk;

  // ── what is shown ──
  const castNow = run?.cast ?? {};
  const seenMine = arcId ? seen[arcId] : undefined;
  const seenNodes = useMemo(() => new Set(seenMine?.n ?? []), [seenMine]);
  const seenEdges = useMemo(() => new Set(seenMine?.l ?? []), [seenMine]);
  const lastChoice = choiceStack.current[choiceStack.current.length - 1];
  const othersAt: Snap | null = between?.kind === "next" || ((view?.k === "talk" || view?.k === "card") && !view.picked) || view?.k === "invite" ? null : lastChoice ?? null;

  if (!arcId || !arc) {
    return (
      <BroadcastPage title="Stories" sub={`Tap a story to play it start to finish. ${infos.length} stories · ${endsSeen} of ${endsAll} endings seen on this phone.`} width={1240}>
        <style dangerouslySetInnerHTML={{ __html: GRID_CSS }} />
        <div className="sg-bar">
          <input className="sg-q" placeholder="Search stories" value={q} onChange={(e) => setQ(e.target.value)} data-search />
          <div className="sg-chips">
            <select value={tier} onChange={(e) => setTier(e.target.value)} data-filter="tier"><option value="">Every tier</option>{(Object.keys(TIER_WORD) as StoryTier[]).map((t) => <option key={t} value={t}>{TIER_WORD[t]}</option>)}</select>
            <select value={stage} onChange={(e) => setStage(e.target.value)} data-filter="stage"><option value="">Every stage</option>{Object.entries(STAGE_WORD).map(([k, w]) => <option key={k} value={k}>{w}</option>)}</select>
            <select value={club} onChange={(e) => setClub(e.target.value)} data-filter="club"><option value="">Every club</option>{clubs.map((c) => <option key={c} value={c}>{c}</option>)}</select>
            <select value={shape} onChange={(e) => setShape(e.target.value)} data-filter="shape"><option value="">{shapes.length ? "Every shape" : "Shapes: none yet"}</option>{shapes.map((s) => <option key={s} value={s}>{s}</option>)}</select>
            {([["new", `New tonight (${NEW_IDS.size})`], ["game", "Has a game"], ["cut", "Has a cut scene"], ["unseen", "No ending seen"], ["broken", "Broke"]] as [string, string][]).map(([k, w]) => (
              <button key={k} type="button" className="sg-pill" data-on={flags[k] ? 1 : 0} onClick={() => setFlags({ ...flags, [k]: !flags[k] })}>{w}</button>
            ))}
          </div>
          <div className="sg-count">{shown.length} shown</div>
        </div>
        <div className="sg-grid" data-story-grid>
          {shown.map((i) => {
            const s = seen[i.arc.id];
            const got = Math.min(i.ends, s?.e.length ?? 0);
            const br = broken[i.arc.id];
            return (
              <button key={i.arc.id} type="button" className="sg-card" style={{ "--tier": TIER_COLOUR[i.tier] } as React.CSSProperties} onClick={() => start(i.arc.id)} data-story={i.arc.id}>
                <span className="t">{TIER_WORD[i.tier]}{i.isNew ? " · New" : ""}{i.waiting ? " · game not built" : ""}</span>
                <b>{i.arc.title}</b>
                <span className="m">{i.club} · {STAGE_WORD[i.stage] ?? i.stage}</span>
                <span className="s">{i.arc.summary}</span>
                <span className="f">
                  <span className="ic">{i.game ? "⚽" : ""}{i.cut ? "🎬" : ""}{i.arc.beats.some((b) => b.stage === "phone") ? "📱" : ""}{i.arc.beats.some((b) => b.stage === "3d") ? "🧍" : ""}</span>
                  <span className={`e ${got === i.ends ? "all" : ""}`}>🏁 {got}/{i.ends}</span>
                </span>
                {br && <span className={`dot ${br.red ? "red" : "amber"}`} title={`${br.where}: ${br.why}`} />}
              </button>
            );
          })}
        </div>
        <PageGuide page="/star-stories-dev" />
      </BroadcastPage>
    );
  }

  const tierCol = TIER_COLOUR[arc.start?.tier ?? "common"];
  const endsTotal = arc.ends.length;
  const endsGot = Math.min(endsTotal, seenMine?.e.length ?? 0);

  return (
    <div className={`sp-root select-none star-root ${pitchFont.variable} star-look-pitch star-skin-glass`} data-layout={scene} data-story-player={arcId}>
      <style dangerouslySetInnerHTML={{ __html: PLAYER_CSS }} />
      {/* the top: back, the story, restart, the menu */}
      <div className="sp-top">
        <button type="button" onClick={close} aria-label="All stories" data-back>←</button>
        <div className="ttl"><i style={{ background: tierCol }} /><b>{arc.title}</b><small>🏁 {endsGot}/{endsTotal}</small></div>
        <button type="button" onClick={() => start(arcId, setup ?? undefined)} aria-label="Restart" data-restart>↻</button>
      </div>
      {/* the scene */}
      <div className="sp-scene" ref={sceneRef} data-scene>
        <div className="sp-phone">
          <Catch key={`${current}|${view?.k ?? ""}|${between?.kind ?? ""}`} onError={(m) => markBroken(current ?? "", `Crashed: ${m}`)}
            fallback={(m) => <BrokeCard where={current ?? ""} why={`Crashed: ${m}`} onBack={backOne} onSkip={() => { story.act.close(); setBroke(null); }} onClose={close} />}>
            {broke ? <BrokeCard where={broke.where} why={broke.why} onBack={backOne} onSkip={() => { setBroke(null); story.act.close(); setBetween(null); }} onClose={close} />
              : between ? <BetweenCard arc={arc} b={between} map={map!} changed={[...log].reverse().find((r) => r.kind === "answer" && r.chips.length)?.chips ?? []} onStep={runStep} onBack={backOne} onRestart={() => start(arcId, setup ?? undefined)} onClose={close} onOther={() => setPanel("others")} endsGot={endsGot} endsTotal={endsTotal} everyDone={everyDone} />
                : career && view ? <div className="relative h-full overflow-y-auto overscroll-contain bg-[#05070d] text-white" data-life-scroll><StoryScreen story={proxy} career={career} facts={facts} setCareer={setCareer} allowDice stages world3d /></div>
                  : <div className="sp-wait">…</div>}
          </Catch>
        </div>
      </div>
      {/* the controls: small, always there */}
      <div className="sp-ctl" data-controls data-bubble-clear>
        <button type="button" onClick={backOne} disabled={!choiceStack.current.length} data-back-one title="Pick a different answer at the last choice">↶<small>Back one</small></button>
        <button type="button" onClick={() => setPanel(panel === "others" ? null : "others")} data-others title="See the other answers">⑂<small>Others</small></button>
        <button type="button" onClick={() => setWalk(walk === "walk" ? null : "walk")} data-on={walk === "walk" ? 1 : 0} data-walk title="Play it for me (first answers)">{walk === "walk" ? "❚❚" : "▶"}<small>{walk === "walk" ? "Stop" : "Walk"}</small></button>
        <button type="button" onClick={() => { setEveryDone(null); setWalk(walk === "every" ? null : "every"); }} data-on={walk === "every" ? 1 : 0} data-every title="Play every branch, one after another">⁂<small>{walk === "every" ? "Stop" : "Every"}</small></button>
        <button type="button" onClick={() => setPanel(panel === "jump" ? null : "jump")} data-jump title="Jump to any beat">⇥<small>Beats</small></button>
        <button type="button" onClick={() => setPanel(panel === "log" ? null : "log")} data-log title="What each answer changed">≡<small>Log {log.filter((r) => r.kind === "answer").length || ""}</small></button>
        <button type="button" onClick={() => setPanel(panel === "career" ? null : "career")} data-career-btn title="The test career">⚙<small>Career</small></button>
        <button type="button" onClick={() => setLayout(scene === "map" ? "split" : scene === "split" ? "scene" : "map")} data-layout-btn title="Scene / map">{scene === "map" ? "▣" : scene === "split" ? "⇕" : "🗺"}<small>{scene === "map" ? "Scene" : scene === "split" ? "Big" : "Map"}</small></button>
      </div>
      {returnSnap.current && <button type="button" className="sp-comeback" onClick={comeBack} data-come-back>↩ Come back to where you were</button>}
      {/* the map */}
      <div className="sp-map" data-map>
        {map && <StoryTree map={map} career={career} cast={castNow} current={current} path={path} seen={seenNodes} seenEdges={seenEdges} onTap={jump} follow brokenAt={broke?.where} />}
        {issues.length > 0 && <div className="sp-issues" data-issues>⚠ {issues.length} note{issues.length === 1 ? "" : "s"}: {issues[issues.length - 1]}</div>}
        {/* the panels sit over the map, so the controls stay in reach */}
      {panel && (
        <div className="sp-panel" data-panel={panel} data-sheet={scene === "scene" ? 1 : 0}>
          <div className="hd"><b>{panel === "others" ? "The other answers" : panel === "log" ? "What each answer changed" : panel === "jump" ? "Jump to a beat" : "The test career"}</b><button type="button" onClick={() => setPanel(null)} aria-label="Close">✕</button></div>
          <div className="bd">
            {panel === "others" && map && <Others map={map} at={othersAt ? othersAt.node : current} live={!othersAt} onPlay={(id) => { if (othersAt) playOther(othersAt, id); else { setPanel(null); doChoice(id); } }} between={between} arc={arc} />}
            {panel === "log" && <LogList rows={log} />}
            {panel === "jump" && arc.beats.map((b) => (
              <button key={b.id} type="button" className="sp-row" onClick={() => jump(`h:${b.id}`)}>
                <span>{kindLook(b.stage === "phone" ? "phone" : b.stage === "screen" ? "screen" : "talk3d").icon}</span>
                <span><b>{b.n ? `${b.n}. ` : "Side: "}{map?.byId.get(`h:${b.id}`)?.title ?? b.title}</b><small>{b.id}{run?.f[b.id] ? " · played" : ""}</small></span>
              </button>
            ))}
            {panel === "career" && setup && <SetupForm setup={setup} auto={setupFor(arc)} onGo={(s) => start(arcId, s)} career={career} />}
          </div>
        </div>
      )}
      </div>
      {toastText && <div className="sp-toast">{toastText}</div>}
      <PageGuide page="/star-stories-dev" corner="top-right" />
    </div>
  );
}

// ── pieces ─────────────────────────────────────────────────────────────────

function BrokeCard({ where, why, onBack, onSkip, onClose }: { where: string; why: string; onBack: () => void; onSkip: () => void; onClose: () => void }) {
  return (
    <div className="sp-card broke" data-broke={where}>
      <div className="k">This broke here</div>
      <div className="w">{where || "the start"}</div>
      <p>{why}</p>
      <div className="btns">
        <button type="button" className="dd-main" onClick={onSkip}>Skip on</button>
        <button type="button" className="dd-ghost" onClick={onBack}>↶ Back one answer</button>
        <button type="button" className="dd-ghost" onClick={onClose}>All stories</button>
      </div>
    </div>
  );
}

function BetweenCard({ arc, b, map, changed, onStep, onBack, onRestart, onClose, onOther, endsGot, endsTotal, everyDone }: { arc: LifeArc; b: Between; map: StoryMap; changed: string[]; onStep: (id: string) => void; onBack: () => void; onRestart: () => void; onClose: () => void; onOther: () => void; endsGot: number; endsTotal: number; everyDone: string | null }) {
  if (b.kind === "over") {
    const e = arc.ends.find((x) => x.id === b.done);
    const node = map.byId.get(`e:${b.done}`);
    return (
      <div className="sp-card end" data-over={b.done}>
        <div className="k">◆ {arc.title} · the end</div>
        <h2>🏁 {e?.title ?? b.done}</h2>
        <p>{node?.line ?? e?.text}</p>
        {changed.length > 0 ? <><div className="k" style={{ color: "rgba(226,232,240,.6)" }}>What it changed</div><div className="chips" data-end-changes>{changed.map((c, i) => <span key={i}>{c}</span>)}</div></>
          : node && node.chips.length > 0 && <div className="chips">{node.chips.map((c) => <span key={c}>{c}</span>)}</div>}
        <div className="seen">Endings seen on this phone: <b>{endsGot} of {endsTotal}</b></div>
        {everyDone && <div className="seen" data-every-done>{everyDone}</div>}
        <div className="btns">
          <button type="button" className="dd-main" onClick={onBack}>↶ Try another answer</button>
          <button type="button" className="dd-ghost" onClick={onRestart}>↻ From the start</button>
          <button type="button" className="dd-ghost" onClick={onClose}>All stories</button>
        </div>
      </div>
    );
  }
  const main = b.steps[0];
  const label = (s: NextStep) => (s.kind === "objective" ? "An objective" : s.kind === "clock" ? "Seasons pass" : s.when);
  return (
    <div className="sp-card next" data-between>
      <div className="k">◆ {arc.title}</div>
      {main?.kind === "objective" ? (
        <>
          <h2>🎯 {main.text}</h2>
          <p>Did you do it? Each answer plays its own beat.</p>
          <div className="btns">
            <button type="button" className="dd-main" onClick={() => onStep("met")} data-step="met">Met it →</button>
            <button type="button" className="dd-ghost" onClick={() => onStep("miss")} data-step="miss">Missed it →</button>
          </div>
        </>
      ) : main?.kind === "beat" && main.gate ? (
        <>
          <div className="when">{label(main)}</div>
          <h2>🔒 {main.title}</h2>
          <p>This beat only comes if you earned it with them. Did you?</p>
          <div className="btns">
            <button type="button" className="dd-main" onClick={() => onStep(`beat:${main.beat}`)} data-step={`beat:${main.beat}`}>Earned it →</button>
            <button type="button" className="dd-ghost" onClick={() => onStep(`unearned:${main.beat}`)} data-step={`unearned:${main.beat}`}>Never earned it</button>
          </div>
        </>
      ) : main?.kind === "beat" && main.offer && main.ignored ? (
        <>
          <h2>✨ {main.title}</h2>
          <p>{beatOf(arc, main.beat)?.event.entry?.hint ?? "An offer, today only."}</p>
          <div className="btns">
            <button type="button" className="dd-main" onClick={() => onStep(`beat:${main.beat}`)} data-step={`beat:${main.beat}`}>Take it →</button>
            <button type="button" className="dd-ghost" onClick={() => onStep(`pass:${main.beat}`)} data-step={`pass:${main.beat}`}>Let it pass</button>
          </div>
        </>
      ) : main ? (
        <>
          <div className="when">{label(main)}</div>
          <h2>{main.kind === "clock" ? `${main.label}: it fills` : main.title}</h2>
          {main.kind === "beat" && <p>{beatOf(arc, main.beat)?.hint}</p>}
          <div className="btns">
            <button type="button" className="dd-main" onClick={() => onStep(stepIds(main)[0])} data-step={stepIds(main)[0]}>{label(main)} →</button>
          </div>
        </>
      ) : null}
      {b.steps.length > 1 && (
        <div className="more">
          <small>Or</small>
          {b.steps.slice(1).map((s) => stepIds(s).map((id) => (
            <button key={id} type="button" className="sp-row" onClick={() => onStep(id)} data-step={id}>
              <span>{s.kind === "objective" ? "🎯" : s.kind === "clock" ? "⏳" : s.repeat ? "🔁" : "↪"}</span>
              <span><b>{s.kind === "objective" ? (id === "met" ? "Objective met" : "Objective missed") : s.kind === "clock" ? `${s.label} fills` : `${id.startsWith("pass:") ? "Let it pass: " : id.startsWith("unearned:") ? "Never earned: " : s.repeat ? "Again: " : ""}${s.title}`}</b><small>{label(s)}</small></span>
            </button>
          )))}
        </div>
      )}
      <button type="button" className="sp-link" onClick={onOther}>⑂ See where each one goes</button>
    </div>
  );
}

/** Every answer at a choice: its words, where it goes, what it changes, its cut scene. */
function Others({ map, at, live, onPlay, between, arc }: { map: StoryMap; at: string | null; live: boolean; onPlay: (id: string) => void; between: Between | null; arc: LifeArc }) {
  if (live && between?.kind === "next") {
    return (
      <div>
        <p className="sp-note">What can come next. Tap one to play it.</p>
        {between.steps.flatMap((s) => stepIds(s).map((id) => {
          const beat = s.kind === "beat" ? s.beat : s.kind === "clock" ? s.beat : id === "met" && s.kind === "objective" ? s.met : s.kind === "objective" ? s.miss : "";
          const h = map.byId.get(`h:${beat}`);
          return <OtherRow key={id} id={id} label={id.startsWith("pass:") ? "Let it pass" : id.startsWith("unearned:") ? "Never earned it" : id === "met" ? "Objective met" : id === "miss" ? "Objective missed" : s.kind === "beat" ? s.when : "Seasons pass"} to={h ?? null} map={map} onPlay={onPlay} arc={arc} />;
        }))}
      </div>
    );
  }
  const outs = at ? map.out.get(at) ?? [] : [];
  const choices = outs.filter((e) => e.choice);
  if (!choices.length) return <p className="sp-note">No choice here or behind you yet. Answer something, then this shows every other answer and lets you play it.</p>;
  return (
    <div>
      <p className="sp-note">{live ? "Every answer here and where it goes." : "The answers at your last choice. Play one, then “Come back” returns you here."}</p>
      {choices.map((e) => <OtherRow key={e.id} id={e.choice!} label={e.label ?? e.choice!} to={map.byId.get(e.to) ?? null} map={map} onPlay={onPlay} arc={arc} />)}
    </div>
  );
}
function OtherRow({ id, label, to, map, onPlay, arc }: { id: string; label: string; to: MapNode | null; map: StoryMap; onPlay: (id: string) => void; arc: LifeArc }) {
  // through a cut scene to what it leads to
  let target = to;
  const cut = to?.kind === "cutscene" ? to : null;
  if (cut) target = map.byId.get((map.out.get(cut.id) ?? [])[0]?.to ?? "") ?? to;
  const after = target?.kind === "result" ? (map.out.get(target.id) ?? []).map((e) => map.byId.get(e.to)).filter(Boolean) as MapNode[] : [];
  void arc;
  return (
    <div className="sp-other" data-other={id}>
      <div className="say">“{label.replace(/^"|"$/g, "")}”</div>
      {cut && <div className="cs">🎬 Cut scene: {cut.title}</div>}
      {target && <div className="to">{kindLook(target.kind).icon} {target.kind === "result" ? target.line || target.title : target.line && target.kind !== "beat" ? `${kindLook(target.kind).word}: “${target.line.replace(/^"+|"+$/g, "")}”` : `${kindLook(target.kind).word}: ${target.title}`}</div>}
      {target && target.chips.length > 0 && <div className="chips">{target.chips.map((c) => <span key={c}>{c}</span>)}</div>}
      {after.length > 0 && <div className="nx">Then: {after.map((n) => (n.kind === "ending" ? `🏁 ${n.title}` : n.title)).join(" · ")}</div>}
      <button type="button" className="dd-ghost" onClick={() => onPlay(id)} data-play-other={id}>Play this one →</button>
    </div>
  );
}

function LogList({ rows }: { rows: LogRow[] }) {
  if (!rows.length) return <p className="sp-note">Nothing yet. Every answer lands here with what it changed: bars, people, memories, the scrapbook, unlocks and items.</p>;
  return (
    <div data-log-list>
      {[...rows].reverse().map((r) => (
        <div key={r.id} className={`sp-log ${r.kind}`}>
          {r.beat && <small>{r.beat}</small>}
          {r.said && <b>{r.kind === "answer" ? "You: " : ""}{r.said}</b>}
          {r.text && <p>{r.kind === "ending" ? `🏁 ${r.text}` : r.kind === "broke" ? `⛔ ${r.text}` : r.text}</p>}
          {r.chips.length > 0 && <div className="chips">{r.chips.map((c, i) => <span key={i}>{c}</span>)}</div>}
        </div>
      ))}
    </div>
  );
}

function SetupForm({ setup, auto, onGo, career }: { setup: StorySetup; auto: StorySetup; onGo: (s: StorySetup) => void; career: CareerState | null }) {
  const [s, set] = useState<StorySetup>(setup);
  const clubs = LEVEL_CLUBS[Math.max(0, Math.min(5, s.level - 1))];
  const num = (k: "age" | "season" | "caps" | "fame", lo: number, hi: number) => (
    <label className="sp-f"><span>{k === "age" ? "Age" : k === "season" ? "Season" : k === "caps" ? "Caps" : "Fame"}</span>
      <input type="number" min={lo} max={hi} value={s[k]} onChange={(e) => set({ ...s, [k]: Math.max(lo, Math.min(hi, Number(e.target.value) || lo)) })} /></label>
  );
  const tick = (k: "europe" | "captain" | "partner" | "injured", w: string) => <button type="button" className="sg-pill" data-on={s[k] ? 1 : 0} onClick={() => set({ ...s, [k]: !s[k] })}>{w}</button>;
  return (
    <div data-setup>
      <p className="sp-note">Made to suit the story by itself. Change anything, then press Restart with these. {career ? `Now: ${career.player.club}, age ${career.player.age}, season ${career.season}.` : ""}</p>
      <label className="sp-f"><span>League</span><select value={s.level} onChange={(e) => { const lv = Number(e.target.value); set({ ...s, level: lv, club: LEVEL_CLUBS[lv - 1][3] ?? LEVEL_CLUBS[lv - 1][0] }); }}>{LEVEL_WORD.map((w, i) => <option key={w} value={i + 1}>{w}</option>)}</select></label>
      <label className="sp-f"><span>Club</span><select value={clubs.includes(s.club) ? s.club : clubs[0]} onChange={(e) => set({ ...s, club: e.target.value })}>{clubs.map((c) => <option key={c} value={c}>{c}</option>)}</select></label>
      {num("age", 16, 38)}{num("season", 1, 20)}{num("caps", 0, 120)}{num("fame", 0, 100)}
      <div className="sg-chips" style={{ marginTop: 6 }}>{tick("europe", "In Europe")}{tick("captain", "Captain")}{tick("partner", "Has a partner")}{tick("injured", "Injured")}</div>
      <div className="btns" style={{ marginTop: 10 }}>
        <button type="button" className="dd-main" onClick={() => onGo(s)}>↻ Restart with these</button>
        <button type="button" className="dd-ghost" onClick={() => { set(auto); onGo(auto); }}>Back to automatic</button>
      </div>
    </div>
  );
}

const GRID_CSS = `
.sg-bar { display: flex; flex-direction: column; gap: 8px; margin-bottom: 12px; }
.sg-q { width: 100%; height: 42px; border-radius: 12px; padding: 0 14px; font-size: 15px; background: rgba(15,23,42,.9); color: #fff; border: 1px solid rgba(148,163,184,.3); }
.sg-chips { display: flex; gap: 6px; overflow-x: auto; padding-bottom: 2px; scrollbar-width: none; }
.sg-chips select, .sg-pill { flex: none; height: 32px; border-radius: 999px; padding: 0 12px; font-size: 12px; font-weight: 800; background: rgba(15,23,42,.9); color: #e2e8f0; border: 1px solid rgba(148,163,184,.3); }
.sg-pill[data-on="1"] { background: #f5c542; color: #111; border-color: #f5c542; }
.sg-count { font-size: 11px; color: rgba(226,232,240,.6); font-weight: 700; }
.sg-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 172px), 1fr)); gap: 10px; }
@media (max-width: 420px) { .sg-grid { grid-template-columns: 1fr 1fr; gap: 8px; } }
.sg-card { position: relative; text-align: left; display: flex; flex-direction: column; gap: 4px; padding: 10px 11px 9px 13px; border-radius: 14px; min-height: 150px;
  background: linear-gradient(180deg, rgba(23,32,52,.96), rgba(10,16,28,.96)); border: 1px solid rgba(148,163,184,.22); color: #e2e8f0; overflow: hidden; }
.sg-card::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 4px; background: var(--tier); }
.sg-card .t { font-size: 9px; font-weight: 900; letter-spacing: .12em; text-transform: uppercase; color: var(--tier); }
.sg-card b { font-size: 14.5px; line-height: 1.2; font-weight: 900; color: #fff; }
.sg-card .m { font-size: 10.5px; font-weight: 700; color: rgba(226,232,240,.65); }
.sg-card .s { font-size: 11.5px; line-height: 1.3; color: rgba(226,232,240,.82); display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.sg-card .f { margin-top: auto; display: flex; justify-content: space-between; align-items: center; font-size: 11px; }
.sg-card .e { font-weight: 900; color: rgba(226,232,240,.7); }
.sg-card .e.all { color: #4ade80; }
.sg-card .dot { position: absolute; right: 8px; top: 8px; width: 10px; height: 10px; border-radius: 99px; }
.sg-card .dot.red { background: #ef4444; box-shadow: 0 0 8px #ef4444; }
.sg-card .dot.amber { background: #f59e0b; }
.sg-card:active { transform: scale(.98); }
`;

const PLAYER_CSS = `
.sp-root { position: fixed; inset: 0; z-index: 70; background: #05070d; color: #fff; display: grid; grid-template-rows: 40px minmax(0, 72fr) 46px minmax(0, 28fr); }
.sp-root[data-layout="scene"] { grid-template-rows: 40px minmax(0, 1fr) 46px 0; }
.sp-root[data-layout="map"] { grid-template-rows: 40px 0 46px minmax(0, 1fr); }
@media (min-width: 900px) {
  .sp-root { grid-template-columns: 430px 1fr; grid-template-rows: 44px minmax(0, 1fr) 48px; }
  .sp-root .sp-top { grid-column: 1 / 3; }
  .sp-root .sp-scene { grid-column: 1; grid-row: 2; }
  .sp-root .sp-ctl { grid-column: 1; grid-row: 3; }
  .sp-root .sp-map { grid-column: 2; grid-row: 2 / 4; }
  .sp-root[data-layout="scene"], .sp-root[data-layout="map"] { grid-template-rows: 44px minmax(0, 1fr) 48px; }
  .sp-phone { max-width: 410px; margin: 0 auto; }
}
.sp-top { display: flex; align-items: center; gap: 8px; padding: 0 8px; background: #0b1220; border-bottom: 1px solid rgba(255,255,255,.08); }
.sp-top > button { width: 32px; height: 30px; border-radius: 9px; background: rgba(255,255,255,.08); font-weight: 900; font-size: 16px; }
.sp-top .ttl { flex: 1; min-width: 0; display: flex; align-items: center; gap: 7px; }
.sp-top .ttl i { width: 8px; height: 8px; border-radius: 99px; flex: none; }
.sp-top .ttl b { font-size: 13.5px; font-weight: 900; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sp-top .ttl small { margin-left: auto; font-size: 11px; font-weight: 800; color: rgba(255,255,255,.65); flex: none; }
.sp-scene { position: relative; overflow: hidden; min-height: 0; }
.sp-root[data-layout="split"] .dd-sub { font-size: 15px; line-height: 1.25; }
.sp-root[data-layout="split"] .dd-tt-col { gap: 6px; }
.sp-root[data-layout="split"] .dd-narr { font-size: 12px; }
.sp-root[data-layout="split"] .dd-tt-bottom { padding-bottom: 12px; }
.sp-phone { position: relative; height: 100%; transform: translateZ(0); overflow: hidden; }
.sp-wait { display: grid; place-items: center; height: 100%; color: rgba(255,255,255,.4); }
.sp-ctl { display: flex; gap: 2px; padding: 3px 4px; background: #0b1220; border-top: 1px solid rgba(255,255,255,.08); border-bottom: 1px solid rgba(255,255,255,.08); overflow-x: auto; scrollbar-width: none; }
.sp-ctl button { flex: 1 0 44px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0; border-radius: 9px; font-size: 15px; line-height: 1; color: #e2e8f0; }
.sp-ctl button small { font-size: 8.5px; font-weight: 800; letter-spacing: .04em; color: rgba(226,232,240,.62); margin-top: 3px; white-space: nowrap; }
.sp-ctl button[data-on="1"] { background: rgba(245,197,66,.18); color: #f5c542; }
.sp-ctl button:disabled { opacity: .35; }
.sp-map { position: relative; min-height: 0; overflow: hidden; }
.sp-issues { position: absolute; left: 8px; bottom: 8px; right: 48px; z-index: 6; font-size: 10.5px; font-weight: 700; color: #fde68a; background: rgba(40,28,4,.92); border: 1px solid rgba(245,158,11,.5); border-radius: 9px; padding: 5px 8px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sp-comeback { position: fixed; left: 50%; top: 46px; transform: translateX(-50%); z-index: 90; padding: 7px 14px; border-radius: 999px; background: #f5c542; color: #111; font-weight: 900; font-size: 12px; box-shadow: 0 6px 20px rgba(0,0,0,.5); }
.sp-panel { position: absolute; inset: 0; z-index: 95; background: #0d1526; border-top: 1px solid rgba(255,255,255,.14); border-radius: 16px 16px 0 0; display: flex; flex-direction: column; box-shadow: 0 -12px 40px rgba(0,0,0,.6); }
.sp-panel { border-radius: 0; }
.sp-panel[data-sheet="1"] { position: fixed; top: auto; max-height: 55dvh; border-radius: 16px 16px 0 0; }
@media (min-width: 900px) { .sp-panel { left: auto; width: 420px; right: 12px; top: 12px; bottom: 12px; border-radius: 16px; } }
.sp-panel .hd { display: flex; align-items: center; justify-content: space-between; padding: 10px 14px; border-bottom: 1px solid rgba(255,255,255,.08); font-size: 14px; }
.sp-panel .hd button { width: 30px; height: 30px; border-radius: 9px; background: rgba(255,255,255,.08); }
.sp-panel .bd { overflow-y: auto; padding: 10px 12px 18px; }
.sp-note { font-size: 12px; color: rgba(226,232,240,.7); margin: 0 0 8px; line-height: 1.35; }
.sp-row { width: 100%; display: flex; gap: 10px; align-items: center; text-align: left; padding: 8px 10px; border-radius: 10px; background: rgba(255,255,255,.04); margin-bottom: 5px; }
.sp-row b { display: block; font-size: 13px; }
.sp-row small { display: block; font-size: 10.5px; color: rgba(226,232,240,.55); }
.sp-other { padding: 9px 10px; border-radius: 12px; background: rgba(255,255,255,.05); border: 1px solid rgba(255,255,255,.08); margin-bottom: 8px; display: flex; flex-direction: column; gap: 4px; }
.sp-other .say { font-weight: 800; font-size: 13.5px; }
.sp-other .cs { font-size: 11.5px; color: #d8b4fe; font-weight: 700; }
.sp-other .to { font-size: 12px; color: rgba(226,232,240,.85); line-height: 1.35; }
.sp-other .nx { font-size: 11.5px; color: #fde68a; font-weight: 700; }
.sp-other .dd-ghost { align-self: flex-start; height: 32px; font-size: 12px; padding: 0 12px; }
.sp-card .dd-ghost, .sp-card .dd-main, [data-setup] .dd-main, [data-setup] .dd-ghost { height: 38px; padding: 0 14px; font-size: 13px; border-radius: 10px; }
.chips { display: flex; flex-wrap: wrap; gap: 4px; }
.chips span { font-size: 10.5px; font-weight: 800; padding: 2px 7px; border-radius: 6px; background: rgba(245,197,66,.14); color: #fde68a; }
.sp-log { padding: 7px 9px; border-radius: 10px; background: rgba(255,255,255,.04); margin-bottom: 6px; display: flex; flex-direction: column; gap: 3px; }
.sp-log small { font-size: 9.5px; font-weight: 900; letter-spacing: .08em; text-transform: uppercase; color: rgba(226,232,240,.5); }
.sp-log b { font-size: 12.5px; }
.sp-log p { margin: 0; font-size: 12px; color: rgba(226,232,240,.8); line-height: 1.35; }
.sp-log.time { background: rgba(59,130,246,.08); }
.sp-log.ending { background: rgba(245,197,66,.12); }
.sp-log.broke { background: rgba(239,68,68,.14); }
.sp-card { position: absolute; inset: 0; display: flex; flex-direction: column; justify-content: center; gap: 8px; padding: 22px 20px; overflow-y: auto;
  background: radial-gradient(110% 70% at 50% 10%, #16233d, #05070d 70%); }
.sp-card .k { font-size: 10px; font-weight: 900; letter-spacing: .16em; text-transform: uppercase; color: #f5c542; }
.sp-card .when { font-size: 26px; font-weight: 900; letter-spacing: -.01em; color: #fff; }
.sp-card h2 { margin: 0; font-size: 19px; font-weight: 900; line-height: 1.2; }
.sp-card p { margin: 0; font-size: 13.5px; line-height: 1.4; color: rgba(226,232,240,.85); }
.sp-card .btns { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 6px; }
.sp-card .more { margin-top: 10px; display: flex; flex-direction: column; gap: 2px; }
.sp-card .more small { font-size: 10px; font-weight: 900; letter-spacing: .12em; text-transform: uppercase; color: rgba(226,232,240,.5); }
.sp-card .seen { font-size: 12.5px; color: rgba(226,232,240,.8); }
.sp-card.end h2 { font-size: 22px; color: #f5c542; }
.sp-card.broke { background: radial-gradient(110% 70% at 50% 10%, #3b0d0d, #05070d 70%); }
.sp-card.broke .k { color: #f87171; }
.sp-card.broke .w { font-family: ui-monospace, monospace; font-size: 12px; color: #fecaca; }
.sp-link { align-self: flex-start; margin-top: 8px; font-size: 12px; font-weight: 800; color: #93c5fd; }
.sp-f { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 6px; font-size: 13px; }
.sp-f select, .sp-f input { width: 60%; height: 34px; border-radius: 9px; padding: 0 8px; background: #111a2e; color: #fff; border: 1px solid rgba(148,163,184,.3); }
.sp-toast { position: fixed; left: 50%; bottom: 20px; transform: translateX(-50%); z-index: 99; background: rgba(0,0,0,.88); padding: 8px 14px; border-radius: 12px; font-size: 12px; font-weight: 700; }
`;
