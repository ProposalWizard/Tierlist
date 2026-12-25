/** This profile: its name, colour and time zone, how much of the day's free allowance is gone, and putting it away. */
import { useMemo, useState } from "react";
import { useLocation } from "wouter";
import { Button, Dialog, Field, Input, Pick } from "../../kit";
import { cache, changeBook, useBook, useQ } from "../../lib/hub";
import { useMe, useSpace, useWhen } from "../../lib/me";
import { ColourPick } from "../../shell/Shell";
import { Allowance, nearlyGone } from "./Allowance";
import { AutoText, Part, reason, useKeep } from "./bits";
import css from "./settings.module.css";

const zoneName = (z: string) => z.replace(/_/g, " ").replace(/^(\w+)\/(.+)$/, (_m, land: string, place: string) => `${place.split("/").reverse().join(", ")} (${land})`);
export default function Profile() {
  const { person, spaces } = useMe(), { name } = useSpace(), used = useQ("usage", {}, { every: 60_000 }), hot = nearlyGone(used.data);
  return <><Part title="This profile">{hot && <Allowance of={used} />}<Basics />{!hot && <Allowance of={used} />}</Part>{person.admin && <>{spaces.length > 1 && <Part small title={`Put ${name} away`} sub={`${name} closes for everyone and stops posting. Nothing is thrown out, and you can bring it back.`} action={<Away />} />}<Closed /></>}</>;
}

function Basics() {
  const space = useSpace(), keep = useKeep(), [picked, setPicked] = useState<{ colour?: string; tz?: string }>({}), tz = picked.tz ?? space.tz;
  const set = (a: { colour?: string; tz?: string }) => { setPicked({ ...picked, ...a }); void keep(changeBook("space.update", { id: space.id, ...a })).then(() => setPicked({})); };
  const zones = useMemo(() => { const all = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : []; return [...new Set([...all, space.tz])].map((z) => ({ value: z, label: zoneName(z) })).sort((a, b) => a.label.localeCompare(b.label)); }, [space.tz]);
  const now = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit" }).format(Date.now());
  return (
    <>
      <AutoText label="Name" value={space.name} maxLength={40} check={(v) => (v ? null : "Give it a name.")} onSave={(v) => reason((failed) => changeBook("space.update", { id: space.id, name: v }, { failed }))} className={css.narrow} />
      <div><p className={css.lab}>Colour</p><ColourPick value={picked.colour ?? space.colour} onValue={(colour) => set({ colour })} /></div>
      <Field label="Time zone" help={`It is ${now} there now. The calendar goes by this.`} className={css.narrow}><Pick value={tz} onValue={(z) => z && set({ tz: z })} options={zones} /></Field>
    </>
  );
}

function Away() {
  const space = useSpace(), next = useMe().spaces.find((s) => s.id !== space.id), [, go] = useLocation(), [open, setOpen] = useState(false), [typed, setTyped] = useState(""), [why, setWhy] = useState<string | null>(null), [busy, setBusy] = useState(false);
  const away = async () => { if (typed.trim().toLowerCase() !== space.name.toLowerCase()) { setWhy(`Type ${space.name} to be sure.`); return; } setBusy(true); const r = await changeBook("space.archive", { id: space.id, name: typed }, { says: `${space.name} was put away`, failed: setWhy }); setBusy(false); if (r) { go(next ? `~/${next.handle}/plan` : "~/"); void cache.refetchQueries({ queryKey: ["me"] }); } };
  return (
    <>
      <Button danger onClick={() => setOpen(true)}>Put it away</Button>
      {open && <Dialog title={`Put ${space.name} away?`} onClose={() => setOpen(false)} onSubmit={() => void away()} foot={<><Button onClick={() => setOpen(false)}>Cancel</Button><Button go danger submit busy={busy}>Put it away</Button></>}>
        <p>Everyone in it is shut out, its keys stop working and nothing goes out any more.</p>
        <Field label={`Type ${space.name} to be sure`} error={why}><Input autoFocus value={typed} onValue={(v) => { setTyped(v); setWhy(null); }} autoCapitalize="none" autoCorrect="off" spellCheck={false} bad={!!why} /></Field>
      </Dialog>}
    </>
  );
}

/** Profiles that were put away before. */
function Closed() {
  const q = useBook("space.closed", {}), when = useWhen(), [, go] = useLocation(), [busy, setBusy] = useState(""); if (!q.data?.length) return null;
  const back = async (id: string, name: string) => { setBusy(id); const s = await changeBook("space.open", { id }, { says: `${name} is back` }); if (s) { await cache.refetchQueries({ queryKey: ["me"] }); go(`~/${s.handle}/plan`); } setBusy(""); };
  return <Part small title="Put away before"><ul className={css.rows}>{q.data.map((s) => <li key={s.id}><i className={css.dot} style={{ background: s.colour }} aria-hidden>{s.name[0]}</i><span><b>{s.name}</b><small>Put away {when.ago(s.archivedAt)}</small></span><Button small busy={busy === s.id} onClick={() => void back(s.id, s.name)}>Bring it back</Button></li>)}</ul></Part>;
}
