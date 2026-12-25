"use client";
/**
 * A live share lives HERE, above every page, the way the recorder does, so it
 * carries on while you move around the site (Harry, 25 Dec 2026: "put
 * LiveShare onto the main admin section without having to go back in there").
 * Start it on the Admin home or on Videos (LiveSharePanel.tsx); after that a
 * pill with Stop is on every page of that tab (LivePill.tsx).
 *
 * Small on purpose: this file is on every page of the site, so the working
 * parts (lib/liveShareBrowser.ts) and the pill load only when they are needed.
 * A full page reload still ends a share: the browser stops screen sharing.
 */
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { LiveShareHandle, LiveStatus } from "@/lib/liveShareBrowser";

export interface LiveApi {
  status: LiveStatus | null;
  /** Sharing right now. */
  live: boolean;
  error: string | null;
  start: (o: { who: string; voice: boolean; talkOn: boolean }) => Promise<void>;
  stop: () => void;
  type: (text: string) => void;
  setTalk: (on: boolean) => void;
  /** Call from a tap: its voice was blocked. */
  hearMe: () => void;
  /** Forget the share that ended. */
  clear: () => void;
}
const Ctx = createContext<LiveApi | null>(null);
export const useLiveShare = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error("useLiveShare needs <LiveShareProvider> (app/layout.tsx).");
  return c;
};

const LivePill = dynamic(() => import("./LivePill"), { ssr: false });

/** Which page of ours is being looked at, from any tab of this browser, while a share runs. */
const ON = "kib-live-on", PAGE = "kib-live-page";
const notePage = () => {
  try {
    if (Number(localStorage.getItem(ON)) > Date.now()) localStorage.setItem(PAGE, document.hasFocus() ? location.pathname + location.search : "");
  } catch { /* private window */ }
};
const readPage = () => { try { return localStorage.getItem(PAGE) ?? ""; } catch { return ""; } };

export default function LiveShareProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<LiveStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const handle = useRef<LiveShareHandle | null>(null);
  const path = usePathname();
  const live = !!status && !status.over;

  useEffect(() => {
    notePage();
    addEventListener("focus", notePage); addEventListener("blur", notePage);
    return () => { removeEventListener("focus", notePage); removeEventListener("blur", notePage); };
  }, [path, live]);
  useEffect(() => {
    if (!live) return;
    // A reload would end the share: ask first.
    const ask = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    addEventListener("beforeunload", ask);
    return () => { removeEventListener("beforeunload", ask); try { localStorage.removeItem(ON); } catch { /* private window */ } };
  }, [live]);

  const start = useCallback(async (o: { who: string; voice: boolean; talkOn: boolean }) => {
    setError(null);
    try {
      const { startLiveShare } = await import("@/lib/liveShareBrowser");
      handle.current = await startLiveShare({
        ...o, page: readPage,
        onStatus: (s) => { setStatus(s); if (!s.over) { try { localStorage.setItem(ON, String(s.endsAt)); } catch { /* private window */ } } },
      });
    } catch (e) { setError((e as Error).message); }
  }, []);
  const stop = useCallback(() => { void handle.current?.stop(); }, []);
  const type = useCallback((t: string) => handle.current?.type(t), []);
  const setTalk = useCallback((on: boolean) => handle.current?.setTalk(on), []);
  const hearMe = useCallback(() => handle.current?.hearMe(), []);
  const clear = useCallback(() => { setStatus((s) => (s && !s.over ? s : null)); setError(null); }, []);

  const api = useMemo<LiveApi>(() => ({ status, live, error, start, stop, type, setTalk, hearMe, clear }), [status, live, error, start, stop, type, setTalk, hearMe, clear]);
  return (
    <Ctx.Provider value={api}>
      {children}
      {live && <LivePill />}
    </Ctx.Provider>
  );
}
