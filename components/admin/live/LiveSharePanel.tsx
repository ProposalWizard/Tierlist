"use client";
/**
 * Live share's controls: the slim version on the Admin home, the full one on
 * Videos (Harry, 20 Oct 2026: share a screen, talk, and a Claude chat follows
 * it; 24 Dec: it answers out loud; 25 Dec: it makes the changes you ask for,
 * and it starts from the Admin home). The share itself runs in
 * LiveShareProvider.tsx, so it carries on when you leave this page.
 * Admins only.
 */
import { useEffect, useState } from "react";
import { JOB_WORDS, claudeLineFor, clock, liveLink, livePath } from "@/lib/liveShare";
import { speechCtor } from "@/lib/liveEar";
import { canSpeak, liveVoices, onPhone, pickVoice, pickedVoice, utterance, wakeVoice } from "@/lib/liveVoice";
import { RECORDERS, type Recorder } from "@/lib/recording";
import { useRecorder } from "@/components/admin/recorder/RecorderProvider";
import { useLiveShare } from "./LiveShareProvider";
import { TALK_WORDS } from "./LivePill";
import "./live.css";

const ICON = (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <rect x="3" y="4" width="18" height="12" rx="2" /><path d="M9 20h6M8 11v-2M12 12.500v-5M16 11v-2" />
  </svg>
);

const MIC_TEXT = {
  on: "", off: "Voice is off: type instead.",
  none: "This browser can't hear you (use Chrome or Edge on a computer). Type instead.",
  blocked: "The microphone wasn't allowed. Type instead, or allow it and start again.",
};

export default function LiveSharePanel({ full = false }: { full?: boolean }) {
  const { status: s, live, error, start, stop, type, setTalk, hearMe, clear } = useLiveShare();
  const { who, pickWho } = useRecorder();
  const [can, setCan] = useState<boolean | null>(null);
  const [hears, setHears] = useState(true);
  const [voice, setVoice] = useState(true);
  const [talk, setTalkOn] = useState(true);
  const [info, setInfo] = useState<{ on: boolean; spent: string | null } | null>(null);
  const [phone, setPhone] = useState(false);
  const [starting, setStarting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [note, setNote] = useState("");
  const [gone, setGone] = useState<"no" | "busy" | "yes" | "failed">("no");
  const [now, setNow] = useState(0);

  useEffect(() => {
    setPhone(onPhone());
    setCan(!!navigator.mediaDevices?.getDisplayMedia); setHears(!!speechCtor());
    // Loaded before the click, so the browser's "which screen?" box opens at once.
    void import("@/lib/liveShareBrowser");
    fetch("/api/admin/live-share/talk").then((r) => (r.ok ? r.json() : null)).then((j) => { if (j) setInfo(j); }).catch(() => {});
  }, []);
  useEffect(() => {
    if (!live) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [live]);

  const go = async () => {
    wakeVoice(); // first, while it still counts as your tap
    setStarting(true); setCopied(false); setGone("no");
    await start({ who, voice: voice && hears, talkOn: talk && info?.on !== false });
    setStarting(false);
  };
  const copy = () => { if (s) navigator.clipboard?.writeText(claudeLineFor(s.code, s.key)).then(() => setCopied(true), () => setCopied(false)); };
  const send = () => { if (note.trim()) { type(note); setNote(""); } };
  const remove = async () => {
    if (!s) return;
    setGone("busy");
    const r = await fetch(`/api/admin/live-share?code=${s.code}`, { method: "DELETE" }).catch(() => null);
    setGone(r?.ok ? "yes" : "failed");
  };
  const flip = () => { const v = !talk; setTalkOn(v); setTalk(v); };
  const talkOff = info?.on === false;
  const t = s?.talk;

  return (
    <section className="ash-panel lv" aria-label="Live share">
      <div className="lv-top">
        <span className="lv-ic">{ICON}</span>
        <div className="lv-what">
          <b>Live share</b>
          {live && s
            ? <span className="lv-on">Live {clock(Math.max(0, now - s.startedAt))} · {s.blind ? "Can't see your screen" : TALK_WORDS[t?.state ?? "off"]}</span>
            : <span>Share your screen and talk. Say “Claude, …” and it answers out loud. Ask for a change and your Claude chat makes it.</span>}
        </div>
        {live
          ? <button className="ash-btn lv-stop" onClick={stop}>Stop</button>
          : can !== false && <button className="ash-btn lv-start" onClick={go} disabled={starting}>{starting ? "Pick a screen…" : "Start live share"}</button>}
      </div>
      {can === false && <p className="lv-hint">This browser can't share its screen. Use Chrome or Edge on a computer, or Safari on an iPhone with iOS 27.</p>}
      {error && <p className="lv-err">{error}</p>}

      {live && s && (
        <>
          <div className="lv-chat">
            <p>
              {s.chatAt ? "Your Claude chat is connected." : "Paste this line into a new Claude chat."}
              <small>{s.chatAt ? "Ask for a change out loud. It goes on the live site only when you say “push it live”." : "It makes the changes you ask for, and breaks the session down when you say “plan” or stop. Talk back works without it."}</small>
            </p>
            <button className={`ash-btn${s.chatAt ? " ghost" : ""}`} onClick={copy} disabled={!s.key}>{copied ? "Copied" : s.key ? "Copy for Claude" : "One moment…"}</button>
          </div>
          {s.hearing && <p className="lv-hear">“{s.hearing.length > 220 ? `…${s.hearing.slice(-220)}` : s.hearing}…”</p>}
          {t?.reply && <p className="lv-say2" role="status">{t.reply} <span>{t.by === "chat" ? "From your Claude chat." : t.firstWordMs != null ? `Started talking ${(t.firstWordMs / 1000).toFixed(1)} s after you.` : ""}</span></p>}
          {t?.mute && <><button type="button" className="lv-tap" onClick={hearMe}>Tap to hear me</button><p className="lv-hint">Its voice made no sound. On an iPhone, also turn the volume up and silent mode off.</p></>}
          {(t?.error || s.error) && <p className="lv-err">{t?.error || s.error}</p>}
          {MIC_TEXT[s.voice] && <p className="lv-hint">{MIC_TEXT[s.voice]}</p>}
        </>
      )}

      {s && s.jobs.length > 0 && (
        <ol className="lv-jobs" aria-label="Changes you asked for">
          {s.jobs.slice(full ? -12 : -4).map((j) => (
            <li key={j.n} data-s={j.state}>
              {j.text}<span>{j.state === "sent" && !s.chatAt ? "Waiting for a Claude chat" : JOB_WORDS[j.state][0].toUpperCase() + JOB_WORDS[j.state].slice(1)}</span>
              {j.note && <p>{j.note}</p>}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {j.picture && s.base && <a href={`${s.base}/${livePath(s.code, j.picture)}`} target="_blank" rel="noreferrer"><img src={`${s.base}/${livePath(s.code, j.picture)}`} alt={`Change ${j.n}`} /></a>}
            </li>
          ))}
        </ol>
      )}

      {live && s && (full || s.voice !== "on") && (
        <div className="lv-type">
          <input value={note} maxLength={300} placeholder="Or type to Claude" aria-label="Type to Claude" onChange={(e) => setNote(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") send(); }} />
          <button className="ash-btn ghost" onClick={send}>Send</button>
        </div>
      )}
      {full && s && s.lines.length > 0 && (
        <ol className="lv-lines" aria-label="What was said">
          {s.lines.slice(-8).map((l) => <li key={l.n}><span>{clock(l.at)}</span>{l.by === "claude" && <b>Claude: </b>}{l.text}{l.by === "typed" ? " (typed)" : ""}</li>)}
        </ol>
      )}
      {s?.over && (
        <div className="lv-chat">
          <p>
            {gone === "yes" ? "Deleted. The pictures and words are gone." : `Stopped. ${s.frames} pictures, ${s.lines.length} lines.`}
            {gone !== "yes" && <small>{gone === "failed" ? "That didn't delete. Try again." : s.chatAt ? "Your Claude chat is reading it now. Delete the pictures once it has answered." : "Paste the line into a Claude chat to have the session broken down, or delete the pictures."}</small>}
          </p>
          {gone !== "yes" && !s.chatAt && s.key && <button className="ash-btn" onClick={copy}>{copied ? "Copied" : "Copy for Claude"}</button>}
          {gone === "yes" ? <button className="ash-btn ghost" onClick={clear}>Close</button> : <button className="ash-btn ghost" onClick={remove} disabled={gone === "busy"}>{gone === "busy" ? "Deleting…" : "Delete"}</button>}
        </div>
      )}

      <details className="lv-more" open={full || undefined}>
        <summary>Settings</summary>
        <div className="lv-set" style={{ marginTop: 10 }}>
          {!live && (
            <label>Sharing as
              <select value={who} onChange={(e) => pickWho(e.target.value as Recorder)}>{RECORDERS.map((r) => <option key={r}>{r}</option>)}</select>
            </label>
          )}
          {!live && <label className="ash-toggle"><span>Hear me</span><button className="ash-pill-sw" role="switch" aria-checked={voice && hears} disabled={!hears} onClick={() => setVoice(!voice)} aria-label="Hear me" /></label>}
          <label className="ash-toggle"><span>Talk back</span><button className="ash-pill-sw" role="switch" aria-checked={talk && !talkOff} disabled={talkOff} onClick={flip} aria-label="Talk back" /></label>
          <VoicePicker who={who} />
        </div>
        {talkOff && <p className="lv-hint" style={{ marginTop: 8 }}>Talk back can't answer: ANTHROPIC_API_KEY is not set in Vercel. The rest works.</p>}
        <ul>
          {phone && <li>On a phone, a plain question needs no name: “Can you see this?”</li>}
          <li>Headphones work best, so it doesn't hear itself.</li>
          <li>It looks at the last 30 seconds. Say “last 2 minutes” for more.</li>
          <li>You can move around the site while it runs. Reloading the page ends it.</li>
          <li>Anyone with the 6-letter code can see the pictures until you delete them. Don't show private things.</li>
          {info?.spent && <li>Talk back has spent {info.spent}.</li>}
          {s && <li><a href={liveLink(s.code, typeof window !== "undefined" ? window.location.origin : undefined)} target="_blank" rel="noreferrer">Watch this share ({s.code}) ↗</a></li>}
        </ul>
      </details>
    </section>
  );
}

/** The computer's own voices, best first. Remembered on this device. */
function VoicePicker({ who }: { who: string }) {
  const [voices, setVoices] = useState<string[]>([]);
  const [name, setName] = useState("");
  useEffect(() => {
    if (!canSpeak()) return;
    const load = () => { const all = liveVoices().map((v) => v.name); setVoices(all); setName((n) => n || pickedVoice() || all[0] || ""); };
    load();
    window.speechSynthesis.addEventListener("voiceschanged", load);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", load);
  }, []);
  if (!voices.length) return null;
  const hear = () => { window.speechSynthesis.cancel(); window.speechSynthesis.speak(utterance(`Hello ${who}. This is how I sound.`)); };
  return (
    <label>Its voice
      <select value={name} onChange={(e) => { setName(e.target.value); pickVoice(e.target.value); hear(); }}>{voices.map((v) => <option key={v}>{v}</option>)}</select>
      <button type="button" className="ash-btn ghost" onClick={hear}>Hear it</button>
    </label>
  );
}
