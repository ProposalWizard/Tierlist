"use client";
/**
 * The live share's pill, on every page of the tab it runs in (the recorder's
 * pill, same look, same place). Above it, for a few seconds: what Claude just
 * said, or what the build chat made, with its picture. Not shown where the
 * full panel is (Admin home, Videos).
 */
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { currentPage } from "@/lib/adminRegistry";
import { livePath } from "@/lib/liveShare";
import type { TalkStatus } from "@/lib/liveTalkBrowser";
import { useRecorder } from "@/components/admin/recorder/RecorderProvider";
import { useLiveShare } from "./LiveShareProvider";
import "./live.css";

export const PANEL_PAGES = ["/admin", "/admin/videos"];
export const TALK_WORDS: Record<TalkStatus["state"], string> = {
  off: "Sharing", ready: "Listening", hearing: "Go on…", thinking: "Looking…", speaking: "Talking",
};

/** What it can see, in words: the page's own name when it is one of ours. */
export function seeing(path: string): string {
  const name = currentPage(path)?.name ?? (typeof document !== "undefined" ? document.title.split(/\s[|·–-]\s/)[0].trim() : "");
  return name ? `I can see: ${name}` : "I can see your screen";
}

export default function LivePill() {
  const { status, stop, hearMe } = useLiveShare(), rec = useRecorder(), path = usePathname() ?? "";
  const talk = status?.talk, news = talk?.by === "chat" ? status?.jobs.filter((j) => j.note === talk.reply).pop() : undefined;
  const [shown, setShown] = useState("");
  const words = talk?.error || talk?.reply || "";
  const busy = talk?.state === "speaking" || talk?.state === "thinking";
  // The words stay up while it talks and 6 s after; a picture of a change stays until it is closed.
  useEffect(() => {
    if (!words) return;
    setShown(words);
    if (busy || news?.picture) return;
    const id = setTimeout(() => setShown(""), 6000);
    return () => clearTimeout(id);
  }, [words, busy, news?.picture]);
  if (!status || status.over || PANEL_PAGES.includes(path)) return null;
  return (
    <div className="lv-dock" data-up={!!rec.live || !!rec.take || undefined}>
      {shown && (
        <div className="lv-say" role="status">
          {news?.picture && status.base && (
            // eslint-disable-next-line @next/next/no-img-element
            <a href={`${status.base}/${livePath(status.code, news.picture)}`} target="_blank" rel="noreferrer"><img src={`${status.base}/${livePath(status.code, news.picture)}`} alt="The change" /></a>
          )}
          <p>{shown}</p>
          {!busy && <button type="button" onClick={() => setShown("")} aria-label="Close">✕</button>}
        </div>
      )}
      {talk?.mute && <button type="button" className="lv-tap" onClick={hearMe}>Tap to hear me</button>}
      <div className="kb-recpill lv-pill">
        <span className="kb-recpill-t"><i aria-hidden /> <b className="lv-see">{status.blind ? "Can't see your screen" : !talk || talk.state === "ready" || talk.state === "off" ? seeing(path) : TALK_WORDS[talk.state]}</b></span>
        <button type="button" className="kb-recpill-stop" onClick={stop}>Stop</button>
      </div>
    </div>
  );
}
