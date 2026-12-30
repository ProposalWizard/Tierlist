"use client";

import { useCallback, useEffect, useState } from "react";
import { startSlowPoll } from "@/lib/slowPoll";
import type { AreaView } from "@/lib/hub/areas";
import type { HubJob, Now, Question } from "@/lib/hub/jobs";

interface Data { me: string; working: Record<string, Now>; jobs: HubJob[]; questions: Question[]; areas: AreaView[]; problem: string | null }
const PEOPLE = ["Harry", "Mikey", "Leo"];

function ago(iso: string | null) {
  if (!iso) return "nothing this week";
  const m = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
  return m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`;
}
const card = "rounded-xl border border-white/10 bg-white/5 p-3";
const h2 = "mb-2 text-xs font-black uppercase tracking-wide opacity-60";

export default function HubScreen() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/admin/hub", { cache: "no-store" });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setData(j); setError(null);
    } catch (e) { setError((e as Error).message || "Could not load the hub."); }
  }, []);
  useEffect(() => { load(); return startSlowPoll(load); }, [load]);

  const post = async (body: object) => {
    const r = await fetch("/api/admin/hub", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setError(j.error || "That did not work."); return null; }
    return j;
  };

  if (!data) return <main className="p-4 text-sm">{error ?? "Loading…"}</main>;
  const waiting = data.questions.filter((q) => q.answer === null);
  return (
    <main className="mx-auto max-w-5xl space-y-5 p-4 pb-24">
      <h1 className="text-2xl font-black">Game hub</h1>
      {(error || data.problem) && <p className="text-sm text-amber-400">{error || data.problem}</p>}

      <section>
        <h2 className={h2}>Needs a yes</h2>
        {waiting.length === 0 && <p className="text-sm opacity-60">Nothing waiting.</p>}
        {waiting.map((q) => (
          <div key={q.id} className={`${card} mb-2 flex flex-wrap items-center gap-2`}>
            <p className="min-w-0 flex-1 break-words text-sm"><b>{q.from}&apos;s Claude:</b> {q.text}</p>
            {q.from === data.me && ([true, false] as const).map((yes) => (
              <button key={String(yes)} onClick={async () => { if (await post({ action: "answer", id: q.id, yes })) load(); }}
                className={`rounded-lg px-4 py-2 text-sm font-bold text-white ${yes ? "bg-green-600" : "bg-red-600"}`}>{yes ? "Yes" : "No"}</button>
            ))}
          </div>
        ))}
      </section>

      <section>
        <h2 className={h2}>Who is on what</h2>
        <div className="grid gap-2 sm:grid-cols-3">
          {PEOPLE.map((p) => {
            const now = data.working[p];
            const mine = data.jobs.filter((j) => j.owner === p);
            return (
              <div key={p} className={card}>
                <p className="font-black">{p}</p>
                {now ? <><p className="text-sm">{now.title || "Working"}</p><p className="text-xs opacity-70">{now.note} · {ago(now.at)}</p></>
                  : <p className="text-sm opacity-60">Nothing started.</p>}
                <details className="mt-2 text-sm">
                  <summary className="cursor-pointer">{mine.length} to do</summary>
                  <ul className="mt-1 list-disc space-y-1 pl-4">{mine.map((j) => <li key={j.ref} className="break-words">{j.title}</li>)}</ul>
                </details>
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <h2 className={h2}>Game areas, last 7 days</h2>
        <div className="grid gap-2 sm:grid-cols-3">
          {data.areas.map((a) => (
            <div key={a.key} className={`${card} ${a.count ? "" : "opacity-50"}`}>
              <p className="flex items-baseline justify-between gap-2"><b>{a.name}</b><span className="text-2xl font-black">{a.count}</span></p>
              <p className="text-xs opacity-70">{ago(a.last)}</p>
              <ul className="mt-1 space-y-1 text-xs">
                {a.latest.map((c) => <li key={c.url}><a href={c.url} target="_blank" rel="noreferrer" className="underline">{c.title}</a></li>)}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className={card}>
        <h2 className={h2}>Connect your Claude</h2>
        <p className="mb-2 text-sm">Press the button, then in Claude: Settings → Connectors → Add custom connector, and paste the address. It is private to you. Pressing again makes a new one and the old one stops working.</p>
        <button onClick={async () => { const j = await post({ action: "connector" }); if (j) { setUrl(j.url); setCopied(false); } }}
          className="rounded-lg bg-green-600 px-4 py-2 text-sm font-bold text-white">Make my address</button>
        {url && (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <code className="min-w-0 flex-1 break-all text-xs">{url}</code>
            <button onClick={async () => { await navigator.clipboard.writeText(url); setCopied(true); }} className="rounded-lg bg-white/10 px-3 py-2 text-sm font-bold">{copied ? "Copied" : "Copy"}</button>
          </div>
        )}
      </section>
    </main>
  );
}
