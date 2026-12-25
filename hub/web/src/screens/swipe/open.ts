/** The address holds which one is open (?open=…): Back closes it, a link opens it. */
import { useRef } from "react";
import { useSearchParams } from "wouter";

export function useOpen() {
  const [sp, setSp] = useSearchParams(), id = sp.get("open"), pushed = useRef(false), put = (to: string | null, replace: boolean) => setSp((old) => { const p = new URLSearchParams(old); if (to) p.set("open", to); else p.delete("open"); return p; }, { replace });
  return {
    id, open: (to: string) => { pushed.current = true; put(to, false); }, /** The same window goes on with another one. */ move: (to: string) => put(to, true), /** A real link was pressed that does the opening. */ mark: () => { pushed.current = true; },
    close: () => { if (pushed.current) { pushed.current = false; history.back(); } else put(null, true); },
  };
}
export type Opener = ReturnType<typeof useOpen>;
