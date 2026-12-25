"use client";

/**
 * HARRY'S SCREEN for Secret Free Roam (../page.tsx). Hold the button and
 * whisper, or say "Claude, …": the words go to /api/admin/secret-game, the
 * numbers it answers with go over the live line to the mate's game, and the
 * game says when the change is on the screen. The clock is from when the
 * talking stopped to that moment.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import PageGuide from "@/components/admin/PageGuide";
import { BroadcastPage, Btn, Note, Panel, Pill } from "@/components/admin/broadcast/BroadcastPage";
import { wireFor } from "@/lib/gaffers/net/wire";
import type { Wire } from "@/lib/gaffers/net/room";
import { makeEar, speechCtor, type Voice } from "@/lib/liveEar";
import { PASS_HEADER } from "@/lib/liveShare";
import { askIn, tidyNames } from "@/lib/liveTalk";
import { Hear, PRESETS, SECRET, backupWords, changeText, cleanCode, readOn, type Change, type Preset, type SetMsg } from "@/lib/secretGame";
import { NORMAL, isNormal, sameTricks, tricksText, withTricks, type TrickName, type Tricks } from "@/lib/star/play3d/tricks";
import "../free-roam.css";

const CODE_KEY = "kib-secret-code", API = "/api/admin/secret-game";
interface Entry { id: number; words: string; what: string; /** Talking stopped → on his screen. */ ms?: number; waiting: boolean; by?: string }
const secs = (ms: number) => `${(ms / 1000).toFixed(1)} s`;
const named = (t: string) => askIn(tidyNames(t));

export default function RemotePage() {
  const [code, setCode] = useState<string | null>(null);
  const [typed, setTyped] = useState("");
  useEffect(() => {
    let c = cleanCode(new URLSearchParams(location.search).get("room"));
    try { c ??= cleanCode(localStorage.getItem(CODE_KEY)); } catch { /* private window */ }
    setTyped(c ?? "");
  }, []);
  const good = cleanCode(typed);
  if (code) return <Remote code={code} />;
  return (
    <>
      <BroadcastPage title="Secret remote" sub="Your screen. Keep it out of sight." width={620}>
        <Panel title="Connect to the game">
          <Note>Type the code from your mate&apos;s screen. Connect also asks for your microphone.</Note>
          <form className="fr-row" onSubmit={(e) => { e.preventDefault(); if (!good) return; try { localStorage.setItem(CODE_KEY, good); } catch { /* private window */ } setCode(good); }}>
            <input className="fr-in fr-codein" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="6 letters" aria-label="Code" autoCapitalize="characters" autoComplete="off" maxLength={8} />
            <button className="bc-btn" data-main="true" disabled={!good}>Connect</button>
          </form>
        </Panel>
      </BroadcastPage>
      <PageGuide page="/star-free-roam-dev/remote" />
    </>
  );
}

function Remote({ code }: { code: string }) {
  const [tricks, setTricks] = useState<Tricks>(NORMAL);
  const [bare, setBare] = useState(false);
  const [there, setThere] = useState(false);
  const [score, setScore] = useState({ goals: 0, shots: 0 });
  const [log, setLog] = useState<Entry[]>([]);
  const [voice, setVoice] = useState<Voice>("on");
  const [problem, setProblem] = useState<string | null>(null);
  const [claude, setClaude] = useState<boolean | null>(null);
  const [down, setDown] = useState(false);
  const [heard, setHeard] = useState("");
  const [text, setText] = useState("");
  const wire = useRef<Wire | null>(null);
  const hear = useRef(new Hear());
  const pass = useRef<string | null>(null);
  /** The truth, for code that runs between two draws of the page. */
  const s = useRef({ id: Date.now(), tricks: NORMAL as Tricks, bare: false, past: [] as Tricks[], seen: 0, order: 0, started: new Map<number, { entry: number; since: number }>() });

  const send = useCallback(() => { const c = s.current; wire.current?.send({ t: "set", id: c.id, tricks: c.tricks, bare: c.bare } satisfies SetMsg); }, []);
  const edit = useCallback((id: number, e: Partial<Entry>) => setLog((l) => l.map((x) => (x.id === id ? { ...x, ...e } : x))), []);

  /** Make a change and send it. */
  const apply = useCallback((c: Change, entry: number, since: number, by?: string) => {
    const st = s.current;
    const next = c.do === "set" ? withTricks(st.tricks, c.set) : c.do === "normal" ? NORMAL : c.do === "undo" ? st.past[st.past.length - 1] ?? st.tricks : st.tricks;
    if (sameTricks(next, st.tricks)) { edit(entry, { what: c.do === "set" ? `${changeText(c)}: it was already like that` : c.do === "none" ? changeText(c) : "Nothing to change back", waiting: false, by }); return; }
    if (c.do === "undo") st.past.pop(); else st.past = [...st.past.slice(-19), st.tricks];
    st.tricks = next; st.id++;
    st.started.set(st.id, { entry, since });
    setTricks(next); edit(entry, { what: changeText(c), by });
    send();
  }, [edit, send]);

  const add = useCallback((words: string, what: string) => { const id = ++s.current.order; setLog((l) => [{ id, words, what, waiting: true }, ...l].slice(0, 30)); return id; }, []);

  /** Words → Claude → the change. No answer in time: the back-up words, so the moment isn't lost. */
  const order = useCallback(async (words: string, since: number) => {
    const entry = add(words, "Asking Claude…"), stop = new AbortController();
    let over = false;
    const backup = (why: string) => {
      if (over) return;
      const c = backupWords(words);
      if (!c) return false;
      over = true; stop.abort(); apply(c, entry, since, `Back-up words, not Claude: ${why}`);
      return true;
    };
    const slow = setTimeout(() => backup("no answer in time"), SECRET.backupMs), dead = setTimeout(() => stop.abort(), SECRET.timeoutMs);
    try {
      const r = await fetch(API, { method: "POST", signal: stop.signal, headers: { "content-type": "application/json", ...(pass.current ? { [PASS_HEADER]: pass.current } : {}) }, body: JSON.stringify({ words, now: s.current.tricks }) });
      if (!r.ok) throw new Error(((await r.json().catch(() => null)) as { error?: string } | null)?.error ?? "Claude could not be reached.");
      const line = await firstLine(r), a = JSON.parse(line) as { change: Change; ms: number };
      if (!over) { over = true; apply(a.change, entry, since, `Claude took ${secs(a.ms)}`); }
    } catch (e) {
      const why = stop.signal.aborted ? "no answer" : (e as Error).message;
      if (!over && !backup(why)) { over = true; edit(entry, { what: `Nothing changed. ${stop.signal.aborted ? "Claude took too long." : why}`, waiting: false }); }
    } finally { clearTimeout(slow); clearTimeout(dead); }
  }, [add, apply, edit]);

  // The line to the game
  useEffect(() => {
    const w = wireFor(code, "secret");
    wire.current = w;
    w.onState = (x) => { if (x === "on") send(); };
    w.onMessage = (x) => {
      const m = readOn(x), c = s.current;
      if (!m) return;
      c.seen = Date.now(); setThere(true); setScore({ goals: m.goals, shots: m.shots });
      const t = c.started.get(m.id);
      if (t) { edit(t.entry, { ms: Date.now() - t.since, waiting: false }); c.started.delete(m.id); }
      if (m.id !== c.id) send(); // the game was opened again, or a message was lost
    };
    const look = setInterval(() => setThere(Date.now() - s.current.seen < 5000), 1000);
    const wake = () => { if (document.visibilityState === "visible") { w.wake(); void navigator.wakeLock?.request("screen").catch(() => {}); } };
    wake(); document.addEventListener("visibilitychange", wake);
    return () => { clearInterval(look); document.removeEventListener("visibilitychange", wake); w.close(); };
  }, [code, edit, send]);

  // Is Claude on, and a fresh pass each minute (it also keeps the route awake)
  useEffect(() => {
    const ask = async () => {
      try { const a = (await (await fetch(API, { cache: "no-store" })).json()) as { on?: boolean; pass?: string | null }; pass.current = a.pass ?? null; setClaude(!!a.on); } catch { /* the next one in a minute */ }
    };
    void ask();
    const id = setInterval(ask, 60_000);
    return () => clearInterval(id);
  }, []);

  // The microphone
  useEffect(() => {
    if (!speechCtor()) { setVoice("none" as Voice); return; }
    const h = hear.current, timers = new Set<ReturnType<typeof setTimeout>>();
    const ear = makeEar({
      onWords: (t, final) => h.words(t, final, Date.now()),
      onState: (v, p) => { setVoice(v); setProblem(p); },
      after: (ms, fn) => { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); },
    });
    const id = setInterval(() => {
      const o = h.tick(Date.now(), named);
      setHeard(h.heard(named));
      if (!o) return;
      if (o.order) void order(o.order, o.since); else edit(add("(nothing heard)", "I didn't catch that. Hold it and say it again."), { waiting: false });
    }, 50);
    return () => { clearInterval(id); timers.forEach(clearTimeout); ear?.stop(); };
  }, [add, edit, order]);

  const canHear = speechCtor() !== null && voice !== "blocked";
  const press = () => { if (!canHear) return; hear.current.press(); setDown(true); };
  const release = () => { hear.current.release(Date.now()); setDown(false); };
  const isOn = (p: Preset) => (Object.entries(p.set) as [TrickName, number][]).every(([n, v]) => tricks[n] === v);
  const tap = (p: Preset) => {
    const on = isOn(p), set = on ? Object.fromEntries((Object.keys(p.set) as TrickName[]).map((n) => [n, NORMAL[n]])) as Partial<Tricks> : p.set;
    apply({ do: "set", set }, add(`${p.label}${on ? " off" : ""}`, ""), Date.now(), "Button");
  };
  const direct = (c: Change, words: string) => apply(c, add(words, ""), Date.now(), "Button");

  return (
    <>
      <BroadcastPage title="Secret remote" sub={`Code ${code}`} width={620}>
        <Panel title="Whisper to Claude">
          <div className="fr-top">
            <span data-there={there || undefined}><i className="fr-dot" data-on={there || undefined} />{there ? "Game connected" : "Waiting for the game"}</span>
            <span>{score.goals} {score.goals === 1 ? "goal" : "goals"} from {score.shots} {score.shots === 1 ? "shot" : "shots"}</span>
          </div>
          <button className="fr-talk" data-down={down || undefined} disabled={!canHear}
            onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); press(); }} onPointerUp={release} onPointerCancel={release} onContextMenu={(e) => e.preventDefault()}>
            {down ? "Listening…" : "Hold and whisper"}
            <small>{heard || "or say “Claude, make the goal tiny”"}</small>
          </button>
          {!canHear && <div className="fr-err">{voice === "blocked" ? "The microphone is blocked for this site. Allow it in the browser, then open this page again. You can still type." : "This browser can't hear you. Use Chrome. You can still type."}</div>}
          {problem && <div className="fr-err">{problem}</div>}
          {claude === false && <div className="fr-err">Claude is only switched on at knowitball.co.uk. Here only the plain back-up words work.</div>}
          <form className="fr-row" onSubmit={(e) => { e.preventDefault(); const t = text.trim(); if (t) { void order(t, Date.now()); setText(""); } }}>
            <input className="fr-in" value={text} onChange={(e) => setText(e.target.value)} placeholder="Or type it" aria-label="Type a change" />
            <Btn>Send</Btn>
          </form>
          {log[0] && <ul className="fr-log" data-last><li><b>{log[0].words}</b><time>{log[0].ms != null ? secs(log[0].ms) : log[0].waiting ? "…" : ""}</time><span>{log[0].what}</span></li></ul>}
          <Note><b>Now:</b> {tricksText(tricks) || "Everything normal"}</Note>
          <div className="fr-row">
            <Btn onClick={() => direct({ do: "undo" }, "Undo")}>Undo</Btn>
            <Btn main={!isNormal(tricks)} onClick={() => direct({ do: "normal" }, "Back to normal")}>Back to normal</Btn>
            <Pill on={bare} title="Hides the score and hints on the game, for photos" onClick={() => { const c = s.current; c.bare = !c.bare; c.id++; setBare(c.bare); send(); }}>Photo mode</Pill>
          </div>
        </Panel>
        <Panel title="One tap" note="Small lies first. Tap again to turn it off">
          <div className="fr-row">{PRESETS.map((p) => <Pill key={p.label} on={isOn(p)} onClick={() => tap(p)}>{p.label}</Pill>)}</div>
        </Panel>
        {log.length > 0 && (
          <Panel title="What changed" note="Time from your last word to his screen">
            <ul className="fr-log">
              {log.map((e) => <li key={e.id} data-entry data-ms={e.ms}><b>{e.words}</b><time>{e.ms != null ? secs(e.ms) : e.waiting ? "…" : ""}</time><span>{e.what}</span>{e.by && <span>{e.by}</span>}</li>)}
            </ul>
          </Panel>
        )}
      </BroadcastPage>
      <PageGuide page="/star-free-roam-dev/remote" />
    </>
  );
}

/** The first line of a reply, without waiting for the rest of it. */
async function firstLine(r: Response): Promise<string> {
  const read = r.body?.getReader(), dec = new TextDecoder();
  if (!read) return (await r.text()).split("\n")[0];
  let t = "";
  for (;;) {
    const { done, value } = await read.read();
    if (value) t += dec.decode(value, { stream: true });
    // Read on in the background: closing it early could stop the spend being written down.
    if (t.includes("\n")) { void (async () => { try { while (!(await read.read()).done); } catch { /* gone */ } })(); return t.split("\n")[0]; }
    if (done) return t;
  }
}
