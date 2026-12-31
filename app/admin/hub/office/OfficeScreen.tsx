"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Office } from "@/lib/hub/office";
import type { Screen } from "@/lib/hub/screens";
import { useHub } from "../useHub";
import { ScreenView } from "../ScreenWall";

export default function OfficeScreen() {
  const { data, error, load, post } = useHub();
  const box = useRef<HTMLDivElement>(null);
  const office = useRef<Office | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState<Screen | null>(null);
  const [atTable, setAtTable] = useState(false);
  const [owner, setOwner] = useState("Harry");
  const [title, setTitle] = useState("");
  const [sent, setSent] = useState("");

  useEffect(() => {
    let gone = false;
    (async () => {
      try {
        const { makeOffice } = await import("@/lib/hub/office");
        const made = await makeOffice(box.current!, { screen: setOpen, atTable: setAtTable });
        if (gone) return made.dispose();
        office.current = made;
        setReady(true);
      } catch (e) { console.error(e); setFailed(true); }
    })();
    return () => { gone = true; office.current?.dispose(); office.current = null; };
  }, []);

  useEffect(() => { if (ready && data) office.current?.update(data); }, [ready, data]);

  // Seeing each other: who is here and where, over Supabase's live channel. Nothing is saved.
  const me = data?.me;
  useEffect(() => {
    if (!ready || !me) return;
    const sb = createClient();
    const ch = sb.channel("game-hub-office", { config: { presence: { key: me } } });
    let last = "", timer: ReturnType<typeof setInterval> | undefined;
    const send = (force = false) => {
      const at = office.current?.where();
      if (!at) return;
      const k = `${at.x.toFixed(1)},${at.z.toFixed(1)},${at.yaw.toFixed(1)}`;
      if (!force && k === last) return;
      last = k;
      ch.send({ type: "broadcast", event: "at", payload: { name: me, ...at } });
    };
    ch.on("broadcast", { event: "at" }, ({ payload }) => { if (payload.name !== me) office.current?.visitor(payload.name, payload); })
      .on("presence", { event: "join" }, () => send(true))
      .on("presence", { event: "leave" }, ({ key }) => office.current?.visitor(key, null))
      .subscribe((status) => {
        if (status !== "SUBSCRIBED") return;
        ch.track({});
        timer ??= setInterval(() => send(), 250);
      });
    return () => { clearInterval(timer); sb.removeChannel(ch); };
  }, [ready, me]);

  const hold = (f: number) => ({
    onPointerDown: () => office.current?.walk(f),
    onPointerUp: () => office.current?.walk(0),
    onPointerLeave: () => office.current?.walk(0),
    onPointerCancel: () => office.current?.walk(0),
  });

  return (
    <main className="fixed inset-0 z-50 bg-[#0d1420] text-white">
      <div ref={box} className="h-full w-full" />
      <Link href="/admin/hub" className="absolute left-3 top-3 rounded-lg bg-black/60 px-4 py-2 text-sm font-bold">← Hub</Link>
      {(!ready || error) && <p className="absolute inset-x-0 top-16 text-center text-sm">{failed ? "This device could not open the 3D office. The Screens wall on the hub shows the same things." : error ?? "Opening the office…"}</p>}
      <div className="absolute bottom-6 left-4 flex select-none flex-col gap-2">
        <button aria-label="Walk forward" className="h-16 w-16 touch-none rounded-full bg-black/55 text-2xl" {...hold(1)}>▲</button>
        <button aria-label="Walk back" className="h-16 w-16 touch-none rounded-full bg-black/55 text-2xl" {...hold(-1)}>▼</button>
      </div>
      {atTable && (
        <form className="absolute bottom-6 right-3 w-60 space-y-2 rounded-xl bg-black/80 p-3"
          onSubmit={async (e) => { e.preventDefault(); if (await post({ action: "add", owner, title })) { setSent(`Added to ${owner}'s list.`); setTitle(""); load(); } }}>
          <p className="text-sm font-black">Hand out a job</p>
          <select value={owner} onChange={(e) => setOwner(e.target.value)} className="w-full rounded-lg bg-white/10 p-2 text-sm [&>option]:text-black">
            {["Harry", "Mikey", "Leo"].map((p) => <option key={p}>{p}</option>)}
          </select>
          <input value={title} onChange={(e) => { setTitle(e.target.value); setSent(""); }} maxLength={200} placeholder="The job" className="w-full rounded-lg bg-white/10 p-2 text-sm" />
          <button disabled={!title.trim()} className="w-full rounded-lg bg-green-600 py-2 text-sm font-bold disabled:opacity-40">Hand it out</button>
          {sent && <p className="text-xs">{sent}</p>}
        </form>
      )}
      {open && <ScreenView screen={open} onClose={() => setOpen(null)} />}
    </main>
  );
}
