"use client";

import Link from "next/link";
import { useState } from "react";
import { ago, useHub } from "./useHub";
import ScreenWall from "./ScreenWall";

const PEOPLE = ["Harry", "Mikey", "Leo"];
const COLOUR: Record<string, string> = { Harry: "#3b82f6", Mikey: "#ef4444", Leo: "#f5b400" };
const TABS = ["Screens", "Team", "Areas", "Connect"] as const;
const card = "rounded-2xl bg-white/[0.06] p-4";
const lime = "bg-[#c8ff3d] text-[#0a0c10]";

export default function HubScreen() {
  const { data, error, load, post } = useHub();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Screens");
  const [url, setUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const waiting = data?.questions.filter((q) => q.answer === null) ?? [];

  return (
    <div className="fixed inset-0 z-[60] flex flex-col overflow-hidden bg-[#0a0c10] text-white md:flex-row">
      <nav className="flex shrink-0 items-center gap-1 overflow-x-auto p-3 md:w-52 md:flex-col md:items-stretch md:pr-3">
        <p className="mr-3 whitespace-nowrap text-xl font-black md:mb-4 md:mr-0 md:px-3 md:pt-2">HQ<span className="text-[#c8ff3d]">.</span></p>
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`rounded-full px-3 py-2 text-left text-sm font-bold md:px-4 ${tab === t ? "bg-white text-[#0a0c10]" : "text-white/60"}`}>{t}</button>
        ))}
        <Link href="/hq/office" className={`fixed bottom-4 left-4 z-10 whitespace-nowrap rounded-full px-5 py-3 text-sm font-black shadow-lg md:static md:mt-auto md:py-2 md:text-center ${lime}`}>Office →</Link>
      </nav>

      <main className="min-h-0 flex-1 space-y-4 overflow-y-auto p-3 pb-24 md:p-6">
        {(error || data?.problem) && <p className="text-sm text-amber-400">{error || data?.problem}</p>}
        {!data && !error && <p className="text-sm text-white/60">Loading…</p>}

        {data && waiting.map((q) => (
          <div key={q.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#c8ff3d]/60 p-4">
            <p className="min-w-0 flex-1 break-words"><b>{q.from}&apos;s Claude asks:</b> {q.text}</p>
            {q.from === data.me && ([true, false] as const).map((yes) => (
              <button key={String(yes)} onClick={async () => { if (await post({ action: "answer", id: q.id, yes })) load(); }}
                className={`rounded-full px-6 py-2 text-sm font-black ${yes ? lime : "bg-white/10"}`}>{yes ? "Yes" : "No"}</button>
            ))}
          </div>
        ))}

        {data && tab === "Screens" && <ScreenWall screens={data.screens} />}

        {data && tab === "Team" && (
          <div className="grid gap-3 lg:grid-cols-3">
            {PEOPLE.map((p) => {
              const now = data.working[p];
              const mine = data.jobs.filter((j) => j.owner === p);
              return (
                <section key={p} className={card}>
                  <p className="flex items-center gap-2 text-lg font-black"><span className="h-3 w-3 rounded-full" style={{ background: COLOUR[p] }} />{p}</p>
                  {now ? <><p className="mt-2">{now.title || "Working"}</p><p className="text-xs text-white/60">{now.note} · {ago(now.at)}</p></>
                    : <p className="mt-2 text-white/50">Nothing started.</p>}
                  <p className="mt-4 text-xs font-black uppercase tracking-wide text-white/50">{mine.length} to do</p>
                  <ul className="mt-1 divide-y divide-white/10 text-sm">{mine.map((j) => <li key={j.ref} className="break-words py-2">{j.title}</li>)}</ul>
                </section>
              );
            })}
          </div>
        )}

        {data && tab === "Areas" && (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {data.areas.map((a) => (
              <section key={a.key} className={`${card} ${a.count ? "" : "opacity-40"}`}>
                <p className="text-4xl font-black">{a.count}</p>
                <p className="font-bold">{a.name}</p>
                <p className="text-xs text-white/50">changes this week · last {ago(a.last)}</p>
                <ul className="mt-2 space-y-1 text-xs text-white/70">
                  {a.latest.map((c) => <li key={c.url}><a href={c.url} target="_blank" rel="noreferrer" className="hover:underline">{c.title}</a></li>)}
                </ul>
              </section>
            ))}
          </div>
        )}

        {data && tab === "Connect" && (
          <section className={`${card} max-w-xl`}>
            <p className="text-lg font-black">Connect your Claude</p>
            <p className="my-2 text-sm text-white/70">Press the button, then in Claude: Settings → Connectors → Add custom connector, and paste the address. It is private to you. Pressing again makes a new one and the old one stops working.</p>
            <button onClick={async () => { const j = await post({ action: "connector" }); if (j) { setUrl(j.url); setCopied(false); } }} className={`rounded-full px-5 py-2 text-sm font-black ${lime}`}>Make my address</button>
            {url && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <code className="min-w-0 flex-1 break-all text-xs">{url}</code>
                <button onClick={async () => { await navigator.clipboard.writeText(url); setCopied(true); }} className="rounded-full bg-white/10 px-4 py-2 text-sm font-bold">{copied ? "Copied" : "Copy"}</button>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
