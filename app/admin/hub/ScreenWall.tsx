"use client";

/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import type { Screen } from "@/lib/hub/screens";
import { ago } from "./useHub";

const isVideo = (s: Screen) => s.area === "video" || s.area === "marketing";

export function ScreenView({ screen, onClose }: { screen: Screen; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-3 bg-black/90 p-4" onClick={onClose}>
      {screen.video
        ? <video src={screen.url} controls autoPlay playsInline className="max-h-[75vh] max-w-full" onClick={(e) => e.stopPropagation()} />
        : <img src={screen.url} alt={screen.title} className="max-h-[75vh] max-w-full object-contain" />}
      <p className="text-center text-sm text-white">{screen.title} · {screen.person} · {ago(screen.at)}</p>
      <button onClick={onClose} className="rounded-lg bg-white/15 px-5 py-2 text-sm font-bold text-white">Close</button>
    </div>
  );
}

export default function ScreenWall({ screens }: { screens: Screen[] }) {
  const [filter, setFilter] = useState<"All" | "Game" | "Videos">("All");
  const [open, setOpen] = useState<Screen | null>(null);
  const shown = screens.filter((s) => filter === "All" || (filter === "Videos") === isVideo(s));
  return (
    <section>
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="text-xs font-black uppercase tracking-wide opacity-60">Screens</h2>
        <div className="flex gap-1">
          {(["All", "Game", "Videos"] as const).map((f) => (
            <button key={f} onClick={() => setFilter(f)} className={`rounded-lg px-3 py-1 text-xs font-bold ${filter === f ? "bg-green-600 text-white" : "bg-gray-500/10"}`}>{f}</button>
          ))}
        </div>
      </div>
      {shown.length === 0 && <p className="text-sm opacity-60">Nothing up yet. Ask your Claude to &quot;show it on the hub&quot;.</p>}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {shown.map((s) => (
          <button key={s.url} onClick={() => setOpen(s)} className="overflow-hidden rounded-xl border border-gray-500/30 bg-gray-500/5 text-left">
            {s.video ? <video src={s.url} muted loop autoPlay playsInline className="aspect-video w-full bg-black object-contain" />
              : <img src={s.url} alt={s.title} loading="lazy" className="aspect-video w-full bg-black object-contain" />}
            <p className="truncate px-2 pt-1 text-sm font-bold">{s.title}</p>
            <p className="px-2 pb-2 text-xs opacity-70">{s.person} · {ago(s.at)}</p>
          </button>
        ))}
      </div>
      {open && <ScreenView screen={open} onClose={() => setOpen(null)} />}
    </section>
  );
}
