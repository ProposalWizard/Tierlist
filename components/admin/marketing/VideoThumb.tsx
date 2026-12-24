"use client";
/**
 * A video's picture for the Library and the Post page: its saved cover when it has one, else its first frame (loaded
 * only when the card scrolls into view, so a long list stays quick). The cover comes from /api/admin/publish/cover.
 */
import { useEffect, useRef, useState } from "react";
import type { Space } from "@/lib/publish/types";

export default function VideoThumb({ space, vkey, cover }: { space: Space; vkey: string; cover: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  const [coverFailed, setCoverFailed] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setSeen(true); io.disconnect(); } }, { rootMargin: "200px" });
    io.observe(el); return () => io.disconnect();
  }, []);
  const q = `space=${space}&key=${encodeURIComponent(vkey)}`;
  return (
    <div className="lib-thumb" ref={ref}>
      {seen && cover && !coverFailed && <img src={`/api/admin/publish/cover?${q}`} alt="" loading="lazy" onError={() => setCoverFailed(true)} />}
      {seen && (!cover || coverFailed) && <video src={`/api/admin/publish/play?${q}#t=0.5`} preload="metadata" muted playsInline />}
    </div>
  );
}
