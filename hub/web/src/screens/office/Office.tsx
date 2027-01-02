/** The office: the hub as a place to walk round. Every screen and panel reads the hub's own videos, cuts, comments and job list. */
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Link } from "wouter";
import { Button, Dialog, Wait } from "../../kit";
import { useQ } from "../../lib/hub";
import { useMe, usePeople, useSpace, useWhen } from "../../lib/me";
import { inHand, officeOf, type Agent } from "./facts";
import { makeOffice, type Office as Scene } from "./scene";
import { AgentPanel, Jobs, Meeting, VideoPanel } from "./panels";
import css from "./office.module.css";

type Open = { video: string } | { agent: Agent } | { room: string } | { jobs: string } | { meet: true } | null;
type Facts = ReturnType<typeof officeOf>;

export default function OfficePage() {
  const v = useQ("videos.list", {}), r = useQ("results.data", {}), w = useQ("swipes.list", {});
  const { person } = useMe(), space = useSpace(), people = usePeople(), when = useWhen(), made = useRef<Facts | null>(null);
  // The walls are painted once, when everything is here. The panels read the live answers.
  if (!made.current && v.data && r.data && w.data) made.current = officeOf({ videos: v.data, rows: r.data.rows, swipes: w.data, me: person, others: people.list.filter((p) => p.id !== person.id), brand: space.name, today: when.today, now: Date.now(), dayOf: when.dayOf });
  return made.current ? <Floor facts={made.current} /> : <Wait lines={6} />;
}

function Floor({ facts }: { facts: Facts }) {
  const box = useRef<HTMLDivElement>(null), scene = useRef<Scene | null>(null), pad = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<Open>(null), [at, setAt] = useState("lobby"), [knob, setKnob] = useState([0, 0]), [bad, setBad] = useState(false);
  const busy = useRef(false); busy.current = !!open;
  const videos = useQ("videos.list", {}).data ?? [], when = useWhen(), { person } = useMe();
  useEffect(() => {
    let gone = false;
    makeOffice(box.current!, facts.data, {
      video: (x) => { if (x.go) setOpen({ video: x.go }); }, bot: (b) => setOpen(b.meet ? { meet: true } : b.pc ? { jobs: b.room ?? "boss" } : { agent: b as Agent }),
      room: (room) => setOpen({ room }), jump: () => setOpen({ room: "review" }), busy: () => busy.current, where: setAt,
    }).then((s) => { if (gone) s.dispose(); else scene.current = s; }).catch((e: unknown) => { console.error(e); setBad(true); });
    return () => { gone = true; scene.current?.dispose(); scene.current = null; };
  }, [facts]);
  useEffect(() => { scene.current?.pause(!!open); }, [open]);
  const stick = (e: PointerEvent) => {
    const r = pad.current!.getBoundingClientRect(); let x = (e.clientX - r.left - 56) / 42, y = (e.clientY - r.top - 56) / 42; const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; }
    setKnob([x * 33, y * 33]); scene.current?.stick(x, y);
  };
  const end = () => { setKnob([0, 0]); scene.current?.stick(0, 0); }, close = () => setOpen(null);
  const room = open && "room" in open ? facts.rooms[open.room] : null;
  return (
    <div className={css.wrap}>
      <div ref={box} className={css.gl}>{bad && <p className={css.bad}>This device could not start the 3D office. The other pages still work.</p>}</div>
      <div className={css.jump}>{Object.entries(facts.names).map(([k, l]) => <button key={k} type="button" aria-current={at === k} onClick={() => scene.current?.go(k)}>{l}</button>)}{facts.rooms[at] && <button type="button" className={css.desk} onClick={() => setOpen({ room: at })}>This room’s checks</button>}</div>
      <div ref={pad} className={css.pad} aria-label="Walk" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); stick(e); }} onPointerMove={(e) => { if (e.buttons) stick(e); }} onPointerUp={end} onPointerCancel={end}>
        <i style={{ transform: `translate(${knob[0]}px, ${knob[1]}px)` }} />
      </div>
      {open && "video" in open && <VideoPanel id={open.video} onClose={close} />}
      {open && "agent" in open && <AgentPanel agent={open.agent} list={inHand(videos, open.agent.kinds, open.agent.who, when.today, when.dayOf)} mine={open.agent.who === person.id} onClose={close} />}
      {open && "jobs" in open && <Jobs room={facts.names[open.jobs] ?? "Office"} onClose={close} />}
      {open && "meet" in open && <Meeting onClose={close} />}
      {open && "room" in open && <Dialog title={facts.names[open.room] ?? "Room"} onClose={close}>
        {!room ? <p>Nothing is counted for this room yet.</p> : <>
          <p className={css.score}>{Math.round((100 * room.checks.filter((c) => c[0]).length) / room.checks.length)}%</p>
          {room.checks.map(([ok, what]) => <p key={what} className={css.row}><b style={{ color: ok ? "#1c7a46" : "#b3362a" }}>{ok ? "✓" : "✗"}</b> {what}</p>)}
          {room.todo.length > 0 && <><h3 className={css.h}>Do next</h3>{room.todo.map((t) => <p key={t.what} className={css.row}><Link href={t.to} onClick={close}>{t.what} →</Link></p>)}</>}
        </>}
        <Button small onClick={() => setOpen({ jobs: open.room })}>Leave a job</Button>
      </Dialog>}
    </div>
  );
}
