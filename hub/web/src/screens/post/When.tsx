/** When it goes out: a day, a time, and the next good times one tap away. */
import { useEffect, useRef, useState } from "react";
import { isClock, isDay } from "../../../../shared/time";
import type { Slot } from "../../../../shared/post";
import { Button, ClockInput, DayInput, Field } from "../../kit";
import { useWhen } from "../../lib/me";
import css from "./post.module.css";

/** What was picked. `now` means as soon as the button is pressed. */
export interface Time { day: string | null; clock: string | null; now?: boolean }
export const sameTime = (a: Time, b: Time) => !!a.now === !!b.now && (!!a.now || (a.day === b.day && a.clock === b.clock));
/** "London", from "Europe/London" */
export const placeOf = (tz: string) => tz.split("/").at(-1)!.replaceAll("_", " ");
export function When({ value, onValue, slots, bad, noNow }: { value: Time; onValue: (t: Time) => void; slots: Slot[]; /** The time can't be used. */ bad?: boolean; /** Leaves out "Now". */ noNow?: boolean }) {
  const { tz, today, day: dayWord, moment, clock: clockAt } = useWhen(), [text, setText] = useState<{ day: string | null; clock: string | null }>({ day: value.day, clock: value.clock }), timer = useRef(0), mine = useRef(text);
  useEffect(() => { if (timer.current) return; mine.current = { day: value.day, clock: value.clock }; setText(mine.current); }, [value.day, value.clock]);
  // A half-typed year is a real date to the browser ("0002"), so nothing is taken until it makes sense and the typing stops.
  const send = () => { clearTimeout(timer.current); timer.current = 0; const t = mine.current; if (t.day && t.clock && isDay(t.day) && isClock(t.clock) && t.day >= "2020" && t.day < "2100" && (value.now || t.day !== value.day || t.clock !== value.clock)) onValue({ ...t }); }, last = useRef(send); last.current = send;
  useEffect(() => () => { if (timer.current) last.current(); }, []);
  const put = (p: Partial<{ day: string | null; clock: string | null }>) => { mine.current = { ...mine.current, ...p }; setText(mine.current); clearTimeout(timer.current); timer.current = window.setTimeout(() => last.current(), 500); };
  // One night a year the clocks go forward, and an hour of it is not there.
  const real = !value.now && value.day && value.clock ? clockAt(moment(value.day, value.clock)) : value.clock;
  return (
    <div className={css.when}>
      <div className={css.dayclock} data-off={value.now || undefined}>
        <Field label="Day"><DayInput value={text.day} min={today} bad={bad} onValue={(day) => put({ day })} onBlur={() => timer.current && last.current()} /></Field>
        <Field label={`Time, ${placeOf(tz)}`}><ClockInput value={text.clock} bad={bad} onValue={(clock) => put({ clock })} onBlur={() => timer.current && last.current()} /></Field>
      </div>
      {real !== value.clock && <p className="dim s" role="status">The clocks go forward that night, so {value.clock} is {real}.</p>}
      <div className={css.slots} role="group" aria-label="Good times">
        {!noNow && <Button small on={!!value.now} onClick={() => onValue(value.now ? { day: value.day, clock: value.clock } : { ...value, now: true })}>Now</Button>}
        {slots.map((s) => <Button small key={s.at} on={!value.now && s.day === value.day && s.clock === value.clock} onClick={() => { clearTimeout(timer.current); timer.current = 0; onValue({ day: s.day, clock: s.clock }); }}>{dayWord(s.day)} {s.clock}</Button>)}
      </div>
    </div>
  );
}
