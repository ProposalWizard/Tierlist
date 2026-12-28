/** The address holds which one is open (?open=…): Back closes it, a link opens it. */
import { useMemo, useRef } from "react";
import { useSearchParams } from "wouter";

export function useOpen() {
  const [sp, setSp] = useSearchParams(), pushed = useRef(false);
  // These stay the same from one draw to the next, so a long list isn't drawn again for nothing.
  const to = useMemo(() => {
    const put = (id: string | null, replace: boolean) => setSp((old) => { const p = new URLSearchParams(old); if (id) p.set("open", id); else p.delete("open"); return p; }, { replace });
    return {
      open: (id: string) => { pushed.current = true; put(id, false); }, /** The same window goes on with another one. */ move: (id: string) => put(id, true),
      close: () => { if (pushed.current) { pushed.current = false; history.back(); } else put(null, true); },
    };
  }, [setSp]);
  return { id: sp.get("open"), ...to };
}
