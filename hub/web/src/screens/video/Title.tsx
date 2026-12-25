/** A title that is changed where it stands: press it and type. Enter saves, Escape puts it back. */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import css from "./video.module.css";

/** `save` gives false when it didn't work: the title then goes back to what it was. */
export function Title({ value, save, label, readOnly, max = 200, code }: { value: string; save: (v: string) => Promise<unknown> | void; label: string; readOnly?: boolean; max?: number; /** Stands in front of it and can't be typed over: a video's number. */ code?: string }) {
  const [v, setV] = useState(value), now = useRef(value), typing = useRef(false), undo = useRef(false), box = useRef<HTMLTextAreaElement>(null), all = useRef<HTMLHeadingElement>(null), num = useRef<HTMLSpanElement>(null);
  now.current = value;
  // Somebody else's new title shows at once, unless this one is being typed. Only looking at it, with the cursor in it, is not typing.
  useEffect(() => { if (!typing.current) setV(value); }, [value]);
  // The first line starts where the number ends, whatever the size of the letters.
  useLayoutEffect(() => { const n = num.current; if (!n) return; const fit = () => all.current?.style.setProperty("--w", `${n.offsetWidth}px`), o = new ResizeObserver(fit); o.observe(n); fit(); return () => o.disconnect(); }, [code, readOnly]);
  const look = { ref: all, className: css.title, "data-long": value.length > 70 || undefined, "data-code": code && "" }, front = code && <span ref={num} className={css.code}>{code}</span>;
  if (readOnly) return <h1 {...look}>{front}<span className={css.said}>{value}</span></h1>;
  const done = () => { const t = v.replace(/\s+/g, " ").trim(), mine = typing.current && !undo.current && t && t !== value; typing.current = undo.current = false; setV(mine ? t : value); if (mine) void Promise.resolve(save(t)).then((r) => { if (r === null || r === false) setV(now.current); }); };
  return (
    <h1 {...look} data-words={v}>
      {front}
      <textarea ref={box} rows={1} value={v} maxLength={max} aria-label={label} enterKeyHint="done" spellCheck onBlur={done} onChange={(e) => { typing.current = true; setV(e.target.value.replace(/[\r\n]+/g, " ")); }}
        onKeyDown={(e) => { if (e.nativeEvent.isComposing) return; if (e.key === "Enter") { e.preventDefault(); box.current?.blur(); } else if (e.key === "Escape") { e.stopPropagation(); undo.current = true; box.current?.blur(); } }} />
    </h1>
  );
}
