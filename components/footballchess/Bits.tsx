"use client";
/** Small things every screen of Football Chess uses. */
import { useSyncExternalStore } from "react";
import type React from "react";
import type { Side } from "@/lib/footballchess/rules";
import type { Table } from "./table";

export const useTable = (t: Table) => useSyncExternalStore(t.hear, () => t.version, () => 0);
export const ICON = {
  back: "M9 7h6.500a4.500 4.500 0 0 1 0 9.500H7M10 3 6 7l4 4", menu: "M4 6.500h16M4 12h16M4 17.500h16", close: "M5.500 5.500l13 13M18.500 5.500l-13 13", tick: "M5 12.500l4.500 4.500L19 7.500", help: "M9 18.500h6M10 21.500h4M8.600 15.500C6.800 14.200 5.700 12.400 5.700 10a6.300 6.300 0 0 1 12.600 0c0 2.400-1.100 4.200-2.900 5.500Z", say: "M4 5h16v11h-9l-5 4v-4H4Z", on: "M4 9.500v5h4l5 4.500V5L8 9.500ZM16.500 9a4.200 4.200 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11", off: "M4 9.500v5h4l5 4.500V5L8 9.500ZM16.500 9.500l5 5M21.500 9.500l-5 5", first: "M6.500 5v14M18.500 5.500 11 12l7.500 6.500", prev: "M15.500 5 8 12l7.500 7", next: "M8.500 5 16 12l-7.500 7", last: "M17.500 5v14M5.500 5.500 13 12l-7.500 6.500", lock: "M6 11h12v9H6ZM8.500 11V8a3.500 3.500 0 0 1 7 0v3", share: "M12 15V4M7.500 8 12 3.500 16.500 8M5 12.500V20h14v-7.500", again: "M19 12a7 7 0 1 1-2.300-5.200M17 3v4.500h-4.500",
};
export const Icon = ({ d, s = 26 }: { d: keyof typeof ICON; s?: number }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="square" aria-hidden><path d={ICON[d]} /></svg>;
/** a man's picture: side 0 boxwood, side 1 red */
export const Man = ({ t, side, k, className }: { t: Table; side: Side; k: number; className?: string }) => <img className={className} src={t.faces[side * 6 + k - 1]} alt="" draggable={false} />;
export const Bust = ({ t, i, className }: { t: Table; i: number; className?: string }) => (t.busts[i] ? <img className={className} src={t.busts[i]} alt="" draggable={false} /> : <i className={`${className ?? ""} fc-nobust`} />);
/** how far up the ladder: one brass stud for each of the eight */
export const Studs = ({ n, of = 8 }: { n: number; of?: number }) => <span className="fc-studs" aria-label={`${n} of ${of} beaten`}>{Array.from({ length: of }, (_, i) => <i key={i} data-on={i < n || undefined} />)}</span>;
/** each rival's own colour, for the light behind him and what he says */
export const HUE = ["#c98a0c", "#a8326e", "#2450b4", "#b2401f", "#0c8273", "#2f8a2c", "#6a3aa6", "#3b5f8f"];
export const hue = (i: number) => ({ "--hue": HUE[i % 8] }) as React.CSSProperties;
