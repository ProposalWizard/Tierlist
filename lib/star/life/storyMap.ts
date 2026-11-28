/**
 * THE STORY MAP (job Q, Harry 28 Nov 2026: "a tree visual of all elements that's animated / walks
 * through"). Pure: one story's JSON → every element as a node (the beat, each 3D talk, phone, game
 * screen, mini-game, cut scene, invitation, offer, objective, each result and each ending with its
 * effects), every answer as a line from the node it is said at, and a layout (rows top to bottom).
 * The test page /star-stories-dev draws it (components/star/life/StoryTree.tsx) and walks it as the
 * story plays. Nothing is saved; the story file is only read.
 */
import type { ArcOutcome, LifeArc, LifeEffects, TalkNode } from "./types";
import { UNLOCKS } from "./unlocks";
import { STORY_SCENE_IDS } from "../cutscene/storySceneIds";

export type MapKind = "beat" | "talk3d" | "phone" | "screen" | "game" | "cutscene" | "card" | "invite" | "offer" | "result" | "ending" | "objective";

export interface MapNode {
  id: string;
  kind: MapKind;
  beat?: string;
  /** The talk node id (talk3d/phone/screen/game). */
  node?: string;
  /** A result's end id (a talk end, a card choice, an invite's @answer). */
  end?: string;
  title: string;
  /** One short line: what is said, what happens. */
  line?: string;
  /** The cast slot who speaks (for the face). */
  who?: string;
  chips: string[];
  cutscene?: string;
  gameScreen?: string;
  mode?: string;
  /** Its row (0 = the top) and place in the row; x, y its middle in map pixels. */
  layer: number;
  x: number;
  y: number;
}

export interface MapEdge {
  id: string;
  from: string;
  to: string;
  /** The answer's words, "Won", "Three weeks later". */
  label?: string;
  kind: "reply" | "result" | "time" | "flow" | "end";
  /** The reply / choice id it is (to play it). */
  choice?: string;
  /** Goes back up the map (a loop). */
  back?: boolean;
}

export interface StoryMap {
  arc: string;
  nodes: MapNode[];
  edges: MapEdge[];
  byId: Map<string, MapNode>;
  out: Map<string, MapEdge[]>;
  into: Map<string, MapEdge[]>;
  width: number;
  height: number;
}

export const NODE_W = 132;
export const NODE_H = 74;
const GAP_X = 16;
const GAP_Y = 64;

// ── words ──

const ROLE_WORD: Record<string, string> = {
  squad: "Team-mate", manager: "The gaffer", agent: "Agent", dad: "Dad", mum: "Mum", brother: "Brother", sister: "Sister", partner: "Partner",
  pal: "Old mate", physio: "Physio", kitman: "Kit man", groundsman: "Groundsman", canteen: "Canteen", chairman: "Chairman", coach: "Coach",
  fan: "Fan", kidfan: "Young fan", reporter: "Reporter", neighbour: "Neighbour", rival: "Rival", legend: "Legend", sponsor: "Sponsor",
  referee: "Referee", tabloid: "Tabloid", broadsheet: "Writer", stranger: "Stranger",
};

/** "{kitman.short} said" → "Kit man said": a line with its slots read as roles, its {if}s dropped. */
export function plain(s: string | undefined, arc: LifeArc): string {
  if (!s) return "";
  const role = (slot: string) => {
    if (slot === "you") return "you";
    const c = arc.cast.find((x) => x.slot === slot) ?? arc.beats.flatMap((b) => b.event.cast).find((x) => x.slot === slot);
    return ROLE_WORD[c?.pick ?? ""] ?? slot;
  };
  return s
    .replace(/\{if [^}]*\}([\s\S]*?)\{\/if\}/g, "$1")
    .replace(/\{(?:else)\}/g, " / ")
    .replace(/\{you\.(short|name)\}/g, "you").replace(/\{you\.club\}/g, "your club").replace(/\{you\.[a-z]+\}/g, "…")
    .replace(/\{([a-zA-Z0-9_-]+)\.(short|name|initial|signoff)\}/g, (_, sl) => role(sl))
    .replace(/\{[a-zA-Z0-9_.-]+\}/g, "…")
    .replace(/\s+/g, " ").trim();
}
const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

const EFFECT_WORD: Record<string, string> = { boss: "Gaffer", team: "Team", fans: "Fans", fame: "Fame", reputation: "Rep", energy: "Energy", matchFitness: "Fitness" };
const sgn = (n: number) => (n > 0 ? `+${n}` : `${n}`);

/** What an outcome changes, as short chips ("Gaffer +4", "🔓 The legends lounge", "📒 Scrapbook"). */
export function outcomeChips(o: ArcOutcome, arc: LifeArc): string[] {
  const out: string[] = [];
  const e: LifeEffects = o.effects ?? {};
  for (const [k, w] of Object.entries(EFFECT_WORD)) { const v = (e as Record<string, number | undefined>)[k]; if (typeof v === "number" && v) out.push(`${w} ${sgn(v)}`); }
  if (e.moneyWeeks) out.push(`${e.moneyWeeks > 0 ? "+" : "−"}${Math.abs(e.moneyWeeks)} wks pay`);
  if (e.take === "car") out.push("Lose your car");
  if (e.scandal) out.push("Scandal");
  if (e.flag) out.push(`Flag ${e.flag}`);
  for (const d of o.npc ?? []) {
    const who = plain(`{${d.slot}.short}`, arc);
    const parts = [d.bond ? `bond ${sgn(d.bond)}` : "", d.respect ? `respect ${sgn(d.respect)}` : "", d.grudge ? `grudge ${sgn(d.grudge)}` : ""].filter(Boolean);
    if (parts.length) out.push(`${who} ${parts.join(", ")}`);
  }
  for (const r of o.remember ?? []) out.push(`🧠 ${plain(`{${r.slot}.short}`, arc)} remembers`);
  const ul = (id: string) => UNLOCKS.find((u) => u.id === id)?.name ?? id;
  if (o.unlock) for (const id of o.unlock.split("+")) out.push(`🔓 ${ul(id)}`);
  if (o.give) out.push(`🎁 ${o.giveWords?.[0] ?? ul(o.give)}`);
  if (o.useKey) out.push(`🗝 Uses ${ul(o.useKey)}`);
  if (o.book) out.push(`📒 ${typeof o.book === "string" ? o.book : o.book.tag}`);
  if (o.promise) out.push("🤝 A promise");
  if (o.objective) out.push(`🎯 ${cut(o.objective.text, 26)}`);
  if (o.playAs) out.push(`Plays ${o.playAs.pos} ×${o.playAs.matches}`);
  if (o.pick) out.push(`${o.pick.as === "start" ? "Starts" : "Bench"} ×${o.pick.matches}`);
  if (o.contract) out.push(`Contract${o.contract.years ? ` ${o.contract.years} yrs` : ""}${o.contract.wagePct ? ` ${sgn(o.contract.wagePct)}%` : ""}`);
  if (o.train) for (const [k, v] of Object.entries(o.train)) if (v) out.push(`${k} ${sgn(v)}`);
  if (o.snub) out.push("Snub");
  if (o.startArc) out.push(`▶ ${o.startArc.id.replace(/^arc-/, "")}`);
  return out;
}

const known = (id: string | undefined) => (id && STORY_SCENE_IDS.has(id) ? id : undefined);

// ── the map ──

export function buildMap(arc: LifeArc): StoryMap {
  const nodes: MapNode[] = [];
  const edges: MapEdge[] = [];
  const byId = new Map<string, MapNode>();
  const add = (n: Omit<MapNode, "layer" | "x" | "y">): MapNode => {
    const had = byId.get(n.id);
    if (had) return had;
    const full = { ...n, layer: 0, x: 0, y: 0 };
    nodes.push(full); byId.set(n.id, full);
    return full;
  };
  const link = (from: string, to: string, kind: MapEdge["kind"], label?: string, choice?: string) => {
    const id = `${from}>${to}${choice ? `#${choice}` : ""}`;
    if (!edges.some((e) => e.id === id)) edges.push({ id, from, to, kind, label, choice });
  };
  const endOf = (id: string) => arc.ends.find((e) => e.id === id);
  /** Result nodes per beat, and whether each ends the story. */
  const resultsOf = new Map<string, { id: string; ends: boolean }[]>();

  /** A result: the outcome text and its chips; lines on to the next beat / the story's ending. */
  const result = (beatId: string, endId: string, outs: ArcOutcome[], label: string): string => {
    const id = `r:${beatId}:${endId}`;
    const o = outs[0];
    const chips = Array.from(new Set(outs.flatMap((x) => outcomeChips(x, arc))));
    add({ id, kind: "result", beat: beatId, end: endId, title: cut(label, 40), line: cut(plain(o?.text, arc), 120), chips, cutscene: known(o?.cutscene) });
    let ends = false;
    for (const x of outs) {
      const cond = x.if ? cut(plain(x.if, arc), 22) : x.chance !== undefined ? `${Math.round(x.chance * 100)}%` : undefined;
      if (x.arc?.end) {
        ends = true;
        const e = endOf(x.arc.end);
        add({ id: `e:${x.arc.end}`, kind: "ending", title: e?.title ?? x.arc.end, line: cut(plain(e?.text, arc), 140), end: x.arc.end, chips: [] });
        link(id, `e:${x.arc.end}`, "end", cond);
      }
      if (x.arc?.next) link(id, `h:${x.arc.next}`, "time", x.arc.afterWeeks ? weeksLabel(x.arc.afterWeeks) : cond ?? "Next");
      if (x.objective) {
        const oid = `o:${x.objective.id}`;
        add({ id: oid, kind: "objective", title: "Objective", line: cut(plain(x.objective.text, arc), 90), chips: [`${x.objective.window.matches} matches`] });
        link(id, oid, "flow");
        link(oid, `h:${x.objective.onMet}`, "result", "Met it", "met");
        link(oid, `h:${x.objective.onMiss}`, "result", "Missed it", "miss");
      }
    }
    const list = resultsOf.get(beatId) ?? [];
    list.push({ id, ends });
    resultsOf.set(beatId, list);
    return id;
  };

  const talkKind = (stage: string | undefined, gameScreen: string | undefined): MapKind =>
    stage === "phone" ? "phone" : stage === "screen" && gameScreen !== "game" ? "screen" : "talk3d";

  for (const beat of arc.beats) {
    const h = `h:${beat.id}`;
    add({ id: h, kind: "beat", beat: beat.id, title: cut(plain(beat.title, arc), 40), line: cut(plain(beat.hint, arc), 90), chips: [beat.n ? `Beat ${beat.n}` : "Side beat", ...(beat.repeat ? [`Repeats ×${beat.repeat.max}`] : [])] });
    let at = h;
    const ev = beat.event;
    const entry = ev.entry;
    if (entry?.kind === "offer" && entry.ifIgnored) {
      const of = `of:${beat.id}`;
      add({ id: of, kind: "offer", beat: beat.id, title: cut(plain(entry.bubble ?? "An offer", arc), 40), line: cut(plain(entry.hint, arc), 90), chips: [entry.lastsDays ? `Lasts ${entry.lastsDays} day${entry.lastsDays === 1 ? "" : "s"}` : "Today only"] });
      link(at, of, "flow");
      const outs = ev.talk?.ends[entry.ifIgnored] ?? [];
      link(of, result(beat.id, entry.ifIgnored, outs, "You let it pass"), "reply", "Let it pass", "@pass");
      at = of;
    }
    // Story shapes (job L): an earned beat waits behind a gate; a phone story's first call rings first.
    const gate = arc.shape?.kind === "earned" && arc.shape.gate?.beat === beat.id ? arc.shape.gate : undefined;
    if (gate) {
      const g = `g:${beat.id}`;
      add({ id: g, kind: "objective", beat: beat.id, title: "Earned it?", line: cut(gate.needs.map((n) => plain(n, arc)).join(" and "), 90), chips: [`Waits ${gate.waitSeasons} season${gate.waitSeasons === 1 ? "" : "s"}`] });
      link(at, g, "flow");
      link(g, result(beat.id, "@unearned", [gate.else], "Never earned it"), "reply", "Never earned it", "unearned");
      at = g;
    }
    const rings = arc.shape?.kind === "phone" && beat === arc.beats[0] && (ev.template === "phone-call" || ev.template === "text-thread");
    if (rings) {
      const rg = `ring:${beat.id}`;
      add({ id: rg, kind: "phone", beat: beat.id, who: ev.speaker, title: ev.template === "text-thread" ? "A text comes in" : "It rings", line: arc.shape?.ignored === "back-worse" ? "Let it ring and they ring again, colder" : "Let it ring and it never happens", chips: [] });
      link(at, rg, at.startsWith("g:") ? "reply" : "flow", at.startsWith("g:") ? "Earned it" : undefined, at.startsWith("g:") ? "earned" : undefined);
      const caller = ev.speaker ?? ev.cast[0]?.slot ?? arc.owner;
      const gone: ArcOutcome = { text: ev.template === "text-thread" ? "You left it on read. No second text came." : "You let it ring out. They never rang again.", npc: [{ slot: caller, bond: -6 }], remember: [{ slot: caller, tag: "let-it-ring", strength: 2 }], snub: caller, arc: { end: "let-it-ring" } };
      link(rg, result(beat.id, "@let-it-ring", [gone], "You let it ring"), "reply", "Let it ring", "ignore");
      if (arc.shape?.ignored === "back-worse") link(rg, h, "time", "Rings again, 2-4 wks");
      at = rg;
    }
    const pre = (x: string): [MapEdge["kind"], string | undefined, string | undefined] =>
      x.startsWith("of:") ? ["reply", "Take it", "@take"] : x.startsWith("g:") ? ["reply", "Earned it", "earned"] : x.startsWith("ring:") ? ["reply", ev.template === "text-thread" ? "Open it" : "Pick up", "answer"] : ["flow", undefined, undefined];
    const bcs = known(beat.cutscene);
    const standalone = !!bcs && !ev.talk && ev.choices.length === 1;
    if (bcs) {
      const cs = `cs:${beat.id}`;
      add({ id: cs, kind: "cutscene", beat: beat.id, cutscene: bcs, title: sceneName(bcs), line: standalone ? "A cut scene on its own" : "Opens the beat", chips: [] });
      link(at, cs, ...pre(at));
      at = cs;
    }
    if (standalone) {
      const ch = ev.choices[0];
      link(at, result(beat.id, ch.id, ch.outcomes, plain(ch.label, arc)), ...pre(at));
      continue;
    }
    if (entry?.kind === "invite") {
      const inv = `inv:${beat.id}`;
      add({ id: inv, kind: "invite", beat: beat.id, title: "An invitation", line: cut(plain(entry.text, arc), 100), chips: [] });
      link(at, inv, ...pre(at));
      at = inv;
      for (const a of ["send-apologies", "ignore"]) {
        const end = a === "ignore" ? "@ignore" : "@send-apologies";
        const outs = ev.talk?.ends[end] ?? [];
        link(inv, result(beat.id, end, outs, entry.labels?.[a] ?? (a === "ignore" ? "Don't answer" : "Send your apologies")), "reply", entry.labels?.[a] ?? (a === "ignore" ? "Don't answer" : "Apologies"), a);
      }
    }
    if (ev.talk) {
      const t = ev.talk;
      const starts = typeof t.start === "string" ? [t.start] : [t.start.then, t.start.else];
      const nid = (n: string) => `t:${beat.id}:${n}`;
      for (const [id, node] of Object.entries(t.nodes)) {
        const isGame = !!node.activity;
        add({
          id: nid(id), kind: isGame ? "game" : talkKind(beat.stage, beat.gameScreen), beat: beat.id, node: id, who: node.who ?? ev.speaker,
          title: isGame ? cut(plain(node.activity!.name, arc), 40) : cut(plain(beat.title, arc), 40),
          line: isGame ? cut(plain(node.activity!.intro ?? node.activity!.score, arc), 90) : cut(plain((node.say ?? []).join(" "), arc) || plain(ev.setup.join(" "), arc), 110),
          chips: isGame ? [modeWord(node.activity!.mode)] : beat.gameScreen && beat.stage === "screen" ? [screenWord(beat.gameScreen)] : [],
          gameScreen: beat.stage === "screen" ? beat.gameScreen : undefined, mode: node.activity?.mode,
        });
      }
      starts.forEach((s, i) => {
        const [k, l, ch] = pre(at);
        if (at.startsWith("inv:")) link(at, nid(s), "reply", entry?.labels?.attend ?? "Go", "attend");
        else link(at, nid(s), k, l ?? (starts.length > 1 ? (i ? "else" : "if") : undefined), ch);
      });
      for (const [id, node] of Object.entries(t.nodes)) wireNode(beat.id, id, node, nid, t.ends);
    } else if (!entry || entry.kind !== "invite") {
      const card = `t:${beat.id}:card`;
      add({ id: card, kind: beat.stage === "phone" ? "phone" : beat.stage === "screen" && beat.gameScreen !== "game" ? "screen" : "card", beat: beat.id, who: ev.speaker, title: cut(plain(beat.title, arc), 40), line: cut(plain(ev.setup.join(" "), arc), 110), chips: beat.gameScreen && beat.stage === "screen" ? [screenWord(beat.gameScreen)] : [], gameScreen: beat.stage === "screen" ? beat.gameScreen : undefined });
      link(at, card, ...pre(at));
      for (const ch of ev.choices) {
        const r = result(beat.id, ch.id, ch.outcomes, plain(ch.label, arc));
        const cs = ch.outcomes.map((o) => known(o.cutscene)).find(Boolean);
        if (cs) {
          const cid = `cs:${beat.id}:card:${ch.id}`;
          add({ id: cid, kind: "cutscene", beat: beat.id, cutscene: cs, title: sceneName(cs), line: "After this answer", chips: [] });
          link(card, cid, "reply", cut(plain(ch.label, arc), 46), ch.id);
          link(cid, r, "flow");
        } else link(card, r, "reply", cut(plain(ch.label, arc), 46), ch.id);
      }
    }
  }

  function wireNode(beatId: string, id: string, node: TalkNode, nid: (n: string) => string, ends: Record<string, ArcOutcome[]>) {
    const from = nid(id);
    for (const r of node.replies ?? []) {
      const label = cut(plain(r.label, arc), 46);
      const target = r.end ? result(beatId, r.end, ends[r.end] ?? [], plain(r.label, arc)) : r.goto ? nid(r.goto) : null;
      if (!target) continue;
      const cs = (r.end ? (ends[r.end] ?? []).map((o) => known(o.cutscene)).find(Boolean) : undefined) ?? known(r.cutscene);
      if (cs) {
        const cid = `cs:${beatId}:${id}:${r.id}`;
        add({ id: cid, kind: "cutscene", beat: beatId, cutscene: cs, title: sceneName(cs), line: "After this answer", chips: [] });
        link(from, cid, "reply", label, r.id);
        link(cid, target, "flow");
      } else link(from, target, "reply", label, r.id);
    }
    for (const [cond, to] of node.result ?? []) if (to) link(from, nid(to), "result", resultWord(cond));
    if (node.activity && !(node.result ?? []).some(([, to]) => to)) {
      const first = Object.keys(ends)[0];
      if (first) link(from, result(beatId, first, ends[first], "After the game"), "result", "Done");
    }
  }

  // Beats that wait on another beat (after.beat): a line from each of its results that does not end the story.
  for (const beat of arc.beats) {
    const a = beat.after;
    const h = `h:${beat.id}`;
    if (a?.beat) {
      const rs = (resultsOf.get(a.beat) ?? []).filter((r) => !r.ends);
      const label = a.weeks ? weeksLabel(a.weeks) : a.seasons ? seasonsLabel(a.seasons) : "Then";
      if (rs.length) for (const r of rs) link(r.id, h, "time", label);
      else link(`h:${a.beat}`, h, "time", label);
    } else if (a?.clock) {
      const cl = arc.clocks.find((c) => c.id === a.clock);
      const src = cl?.startsAt ?? arc.beats[0].id;
      for (const r of (resultsOf.get(src) ?? []).filter((x) => !x.ends)) link(r.id, h, "time", `When “${cut(plain(cl?.label, arc), 18)}” fills`);
    } else if (beat !== arc.beats[0] && !edges.some((e) => e.to === h)) {
      for (const r of (resultsOf.get(arc.beats[0].id) ?? []).filter((x) => !x.ends).slice(0, 1)) link(r.id, h, "time", beat.repeat ? "Each week" : "Any time");
      if (!resultsOf.get(arc.beats[0].id)?.some((x) => !x.ends)) link(`h:${arc.beats[0].id}`, h, "time", "Any time");
    }
  }
  // Every ending of the story is on the map, and wears what reaching it changes.
  for (const e of arc.ends) if (!byId.has(`e:${e.id}`)) add({ id: `e:${e.id}`, kind: "ending", end: e.id, title: e.title, line: cut(plain(e.text, arc), 140), chips: [] });
  for (const n of nodes) if (n.kind === "ending") {
    const chips = new Set<string>();
    for (const ed of edges) if (ed.to === n.id) for (const c of byId.get(ed.from)?.chips ?? []) chips.add(c);
    n.chips = Array.from(chips).slice(0, 6);
  }
  // drop lines to beats that are not in the story (a typo the checker catches elsewhere)
  const ok = edges.filter((e) => byId.has(e.from) && byId.has(e.to));
  return layout(arc.id, nodes, ok, byId);
}

const weeksLabel = (w: [number, number]) => (w[1] <= 0 ? "Straight away" : w[0] === w[1] ? `${w[0]} wk${w[0] === 1 ? "" : "s"} later` : `${w[0]}-${w[1]} wks later`);
const seasonsLabel = (s: [number, number]) => (s[0] === s[1] ? (s[0] === 1 ? "Next season" : `${s[0]} seasons later`) : `${s[0]}-${s[1]} seasons later`);
const resultWord = (cond: string) => (!cond ? "Otherwise" : cut(cond.replace(/activity\./g, "").replace(/&&/g, "and").replace(/\|\|/g, "or"), 22));
const MODE_WORD: Record<string, string> = { challenge: "⚽ Challenge", "strike-drill": "⚽ The hundred", crossbar: "⚽ Crossbar", "feed-drill": "⚽ Feed drill", penalties: "⚽ Penalties", gym: "🏋 Gym board", "two-touch": "⚽ Keep-ups 3D", "pace-sprint": "🏃 Sprint" };
const modeWord = (m: string) => MODE_WORD[m] ?? m;
const SCREEN_WORD: Record<string, string> = { tactics: "📋 Tactics board", "team-sheet": "📄 Team sheet", contract: "✍ Contract", match: "🏟 In a match", game: "🎮 Game" };
const screenWord = (g: string) => SCREEN_WORD[g] ?? g;
export const sceneName = (id: string) => id.replace(/^cs-/, "").replace(/-/g, " ").replace(/^\w/, (m) => m.toUpperCase());

/** Rows top to bottom: each node one row below the first node that leads to it (breadth first from the
 *  first beat); a line back up is a loop. In a row, nodes sit under their parents. */
function layout(arc: string, nodes: MapNode[], edges: MapEdge[], byId: Map<string, MapNode>): StoryMap {
  const out = new Map<string, MapEdge[]>();
  const into = new Map<string, MapEdge[]>();
  for (const e of edges) {
    out.set(e.from, [...(out.get(e.from) ?? []), e]);
    into.set(e.to, [...(into.get(e.to) ?? []), e]);
  }
  const layer = new Map<string, number>();
  const root = nodes[0]?.id;
  const q: string[] = root ? [root] : [];
  if (root) layer.set(root, 0);
  while (q.length) {
    const id = q.shift()!;
    for (const e of out.get(id) ?? []) if (!layer.has(e.to)) { layer.set(e.to, layer.get(id)! + 1); q.push(e.to); }
  }
  // nodes nothing reaches (a broken link): under everything
  let deepest = Math.max(0, ...Array.from(layer.values()));
  for (const n of nodes) if (!layer.has(n.id)) layer.set(n.id, ++deepest);
  // endings sit at the bottom row together
  const endRow = Math.max(...nodes.filter((n) => n.kind !== "ending").map((n) => layer.get(n.id) ?? 0)) + 1;
  for (const n of nodes) if (n.kind === "ending") layer.set(n.id, Math.max(endRow, layer.get(n.id) ?? 0));
  for (const e of edges) e.back = (layer.get(e.to) ?? 0) <= (layer.get(e.from) ?? 0);
  const rows: MapNode[][] = [];
  for (const n of nodes) { n.layer = layer.get(n.id)!; (rows[n.layer] ??= []).push(n); }
  // order each row by where its parents sit (two passes)
  const pos = new Map<string, number>();
  rows.forEach((r) => r?.forEach((n, i) => pos.set(n.id, i)));
  for (let pass = 0; pass < 3; pass++) {
    rows.forEach((r) => {
      if (!r) return;
      const key = (n: MapNode) => {
        const ps = (into.get(n.id) ?? []).filter((e) => !e.back).map((e) => pos.get(e.from) ?? 0);
        return ps.length ? ps.reduce((a, b) => a + b, 0) / ps.length : pos.get(n.id) ?? 0;
      };
      r.sort((a, b) => key(a) - key(b));
      const w = r.length;
      r.forEach((n, i) => pos.set(n.id, i - (w - 1) / 2));
    });
  }
  const widest = Math.max(1, ...rows.map((r) => r?.length ?? 0));
  const width = widest * (NODE_W + GAP_X) + GAP_X;
  rows.forEach((r, li) => r?.forEach((n, i) => {
    n.x = width / 2 + (i - (r.length - 1) / 2) * (NODE_W + GAP_X);
    n.y = 40 + li * (NODE_H + GAP_Y) + NODE_H / 2;
  }));
  const height = 40 + rows.length * (NODE_H + GAP_Y) + 20;
  return { arc, nodes, edges, byId, out, into, width, height };
}
