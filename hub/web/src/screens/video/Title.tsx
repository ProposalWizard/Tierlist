/** A title that is changed where it stands: press it and type. Enter saves, Escape puts it back. */
import { useEffect, useRef, useState } from "react";
import css from "./video.module.css";

/** `save` gives false when it didn't work: the title then goes back to what it was. */
export function Title({ value, save, label, readOnly, max = 200 }: { value: string; save: (v: string) => Promise<unknown> | void; label: string; readOnly?: boolean; max?: number }) {
  const [v, setV] = useState(value), typing = useRef(false), undo = useRef(false), box = useRef<HTMLTextAreaElement>(null);
  // Somebody else's new title shows at once, unless this one is being typed.
  useEffect(() => { if (!typing.current) setV(value); }, [value]);
  if (readOnly) return <h1 className={css.title}><span>{value}</span></h1>;
  const done = () => { typing.current = false; const t = v.replace(/\s+/g, " ").trim(); if (undo.current || !t || t === value) { undo.current = false; setV(value); return; } setV(t); void Promise.resolve(save(t)).then((r) => { if (r === null || r === false) setV(value); }); };
  return (
    <h1 className={css.title} data-words={v}>
      <textarea ref={box} rows={1} value={v} maxLength={max} aria-label={label} enterKeyHint="done" spellCheck onFocus={() => { typing.current = true; }} onBlur={done} onChange={(e) => setV(e.target.value.replace(/[\r\n]+/g, " "))}
        onKeyDown={(e) => { if (e.nativeEvent.isComposing) return; if (e.key === "Enter") { e.preventDefault(); box.current?.blur(); } else if (e.key === "Escape") { e.stopPropagation(); undo.current = true; box.current?.blur(); } }} />
    </h1>
  );
}
