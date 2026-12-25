/** The picture, the line under it, and the buttons. Always on a dark ground, so colours in the video look the way they are. */
import { Download, Keyboard, LoaderCircle, Maximize, MessageSquarePlus, Minimize, PanelRight, Pause, Play, Repeat, RotateCw, StepBack, StepForward, Volume2, VolumeX, X } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { readDrawing, type Shape } from "../../../../shared/notes";
import { clip } from "../../../../shared/time";
import type { VersionView } from "../../../../shared/types";
import { Button, ButtonLink, cx, IconButton, Menu } from "../../kit";
import { filmOf } from "../../lib/frames";
import { RATES, useClock, useDeck, type Deck } from "./deck";
import { Drawn, Hand, useSize } from "./Marks";
import css from "./review.module.css";
import { setDraft, useDraft, useRoom } from "./room";
import { Timeline } from "./Timeline";
import { PickVersion } from "./Versions";

/** The links to a file change every day. The one a player started with is kept, or it would stop in the middle and load again. */
const first = new Map<string, string>();
export function steady(f: { id: string; url: string }): string { const was = first.get(f.id), ends = Number(new URL(was ?? f.url, location.origin).searchParams.get("e") ?? 0) * 1000; if (was && ends > Date.now() + 60_000) return was; first.set(f.id, f.url); return f.url; }
export const shapeOf = (v: Pick<VersionView, "width" | "height">, kind: string) => (v.width && v.height ? v.width / v.height : kind === "long" ? 16 / 9 : kind === "static" ? 4 / 5 : 9 / 16);

/** One film in the deck, with its poster until the first picture is there. */
function Film({ version, deck, side = 0, start = 0, onShape }: { version: VersionView; deck: Deck; side?: 0 | 1; start?: number; onShape?: (r: number) => void }) {
  const el = useRef<HTMLVideoElement>(null), f = version.urls[0]!, url = steady(f), [seen, setSeen] = useState(false), begin = useRef(start); begin.current = start;
  useEffect(() => {
    const v = el.current!, off = deck.attach(side, v, begin.current), shown = () => setSeen(true); let on = true; setSeen(v.readyState >= 2); v.addEventListener("loadeddata", shown); void filmOf(url).then((film) => { if (on) deck.know(side, film); });
    return () => { on = false; off(); v.removeEventListener("loadeddata", shown); };
  }, [deck, side, url]);
  return <><video ref={el} src={url} preload="auto" playsInline disablePictureInPicture disableRemotePlayback onLoadedMetadata={(e) => { const v = e.currentTarget; if (v.videoWidth) onShape?.(v.videoWidth / v.videoHeight); }} />{!seen && version.poster && <img src={version.poster} alt="" />}</>;
}

export interface Screen { full: boolean; onFull: () => void; /** The notes beside the picture in full screen. */ side: boolean; onSide: () => void }
export function Player({ start, screen, ratio, onShape, other, onOther, onKeys, children }: { start: number; screen: Screen; ratio: number; onShape: (r: number) => void; /** A second version beside it. */ other: VersionView | null; onOther: (id: string | null) => void; onKeys: () => void; /** Under the buttons. */ children?: ReactNode }) {
  const room = useRoom(), { deck, version, versions, picked, tool, ink, video } = room, s = useDeck(deck), draft = useDraft(video.id), [box, size] = useSize<HTMLDivElement>(), [wide, setWide] = useState<number | null>(null), [bar, { w: across }] = useSize<HTMLDivElement>();
  // The extras leave the bar one after another when it gets narrow. What is left out is in the menu or on the keyboard.
  const short = room.phone || across < 690, tight = room.phone || across < 512, tiny = across < 345;
  const mine = draft.shapes.length > 0 || draft.x !== null, own: { shapes: readonly Shape[]; x: number | null; y: number | null } = mine ? draft : picked ? { shapes: readDrawing(picked.drawing)?.shapes ?? [], x: picked.x, y: picked.y } : { shapes: [], x: null, y: null };
  const press = () => { if (!tool && !s.broken) deck.toggle(); }, cap = (v: VersionView, i: 0 | 1) => (
    <div className={css.cap}><PickVersion versions={versions} value={v.id} onPick={(id) => (i ? (id === version.id ? undefined : onOther(id)) : id === other?.id ? undefined : room.open(id))} /><span>{!s.muted && s.heard === i ? <em className="s"><Volume2 aria-hidden />You hear this one</em> : <Button small bare icon={VolumeX} onMouseDown={(e) => e.preventDefault()} onClick={() => { deck.hear(i); if (s.muted) deck.mute(false); }}>Hear this one</Button>}{i === 1 && <Quick icon={X} label="Stop comparing (Esc)" onClick={() => onOther(null)} />}</span></div>);
  return (
    <section className={css.player} aria-label="Player" data-low>
      <div className={css.face} data-dark>
        <div className={cx(css.stage, !!other && css.two)}>
          {other && <div key="other" className={css.half}>{cap(other, 1)}<div className={css.fit}><div className={css.picture} style={{ "--ratio": wide ?? shapeOf(other, video.kind) } as CSSProperties} onClick={press}><Film key={other.id} version={other} deck={deck} side={1} onShape={setWide} /></div></div></div>}
          <div key="own" className={css.half}>
            {other && cap(version, 0)}
            <div className={css.fit}>
              <div ref={box} className={css.picture} style={{ "--ratio": ratio } as CSSProperties} onClick={press}>
                <Film key={version.id} version={version} deck={deck} start={start} onShape={onShape} />
                {(own.shapes.length > 0 || own.x !== null) && (!s.playing || mine) && <Drawn {...own} w={size.w} h={size.h} />}
                {tool && <Hand tool={tool} ink={ink} draft={draft} onDraft={(p) => { deck.pause(); setDraft(video.id, p); }} w={size.w} h={size.h} />}
              </div>
              {s.stalled && !s.broken && <span className={css.spin} role="status" aria-label="Loading"><LoaderCircle aria-hidden /></span>}
              {s.broken && <Broken version={version} why={s.broken} onAgain={() => deck.retry()} />}
            </div>
          </div>
        </div>
        <div className={css.under}>
        <Timeline />
        <div ref={bar} className={css.bar}>
          <span className={cx(css.keys, css.first)}>
            {!tiny && <Quick icon={StepBack} label="One picture back ( , )" onClick={() => deck.step(-1)} />}<Quick big icon={s.playing || s.back ? Pause : Play} label={s.playing || s.back ? "Stop (space)" : "Play (space)"} onClick={() => deck.toggle()} />{!tiny && <Quick icon={StepForward} label="One picture on ( . )" onClick={() => deck.step(1)} />}
            <Now deck={deck} />
          </span>
          <span className={css.keys}>
            {!tight && <Quick icon={Repeat} label={s.loop ? "Stop repeating" : s.part ? "Repeat this part" : "Repeat"} on={s.loop} onClick={() => deck.loop()} />}
            <Menu end items={[{ heading: "Speed" }, ...RATES.map((r) => ({ label: `${r}x`, on: r === s.rate, onPick: () => deck.rate(r) })), tight && "line", tight && { label: s.part ? "Repeat this part" : "Repeat", icon: Repeat, on: s.loop, onPick: () => deck.loop() }]} button={(p) => <Button bare className={cx(css.quick, css.rate)} title="Speed" aria-label={`Speed: ${s.rate}x`} {...p}>{s.rate}x</Button>} />
            <Quick icon={s.muted ? VolumeX : Volume2} label={s.muted ? "Sound on" : "Sound off"} onClick={() => deck.mute()} />
            {!short && <input className={css.vol} type="range" min={0} max={1} step={0.05} value={s.muted ? 0 : s.volume} aria-label="How loud" title="How loud" onChange={(e) => deck.volume(Number(e.target.value))} style={{ "--at": s.muted ? 0 : s.volume } as CSSProperties} />}
            {!tight && <Quick icon={Keyboard} label="Keys" onClick={onKeys} />}
            {screen.full && room.phone && <Quick icon={MessageSquarePlus} label="Write a note" onClick={room.start} />}{screen.full && !room.phone && <Quick icon={PanelRight} label={screen.side ? "Hide the notes" : "Show the notes"} on={screen.side} onClick={screen.onSide} />}
            <Quick icon={screen.full ? Minimize : Maximize} label={screen.full ? "Leave full screen (F)" : "Full screen (F)"} onClick={screen.onFull} />
          </span>
        </div>
        {children}
        </div>
      </div>
    </section>
  );
}
/** A button on the player. A click with the mouse leaves the keyboard where it was, so space still plays and stops. */
export function Quick({ big, className, ...p }: Parameters<typeof IconButton>[0] & { big?: boolean }) { return <IconButton {...p} className={cx(css.quick, big && css.big, className)} onMouseDown={(e) => e.preventDefault()} />; }

/** 0:03.4 / 0:14, and which picture it is once the video stands still. */
function Now({ deck }: { deck: Deck }) {
  const s = useDeck(deck), t = useRef<HTMLElement>(null), f = useRef<HTMLSpanElement>(null), run = s.playing || s.back;
  useClock(deck, (now) => { if (t.current) t.current.textContent = clip(now, true); if (f.current) { const n = run ? null : deck.frame(now); f.current.textContent = n ? `picture ${n}` : ""; } });
  return <span className={cx(css.now, "nums")}><b ref={t} /><span> / {clip(s.seconds)}</span><span ref={f} className={css.frame} /></span>;
}
function Broken({ version, why, onAgain }: { version: VersionView; why: "kind" | "line"; onAgain: () => void }) {
  const f = version.urls[0]!, apple = /quicktime/.test(f.type) || /\.mov$/i.test(f.name);
  return <div className={css.broken}>{why === "line" ? <><p>The connection dropped. It carries on by itself when you're back.</p><Button icon={RotateCw} onClick={onAgain}>Try again</Button></> : <><p>{apple ? "This browser can't play this kind of file. It is an iPhone or editing kind (.mov). Watch it in Safari, or upload an MP4 (H.264)." : "This browser can't play this file. Upload an MP4 (H.264) and it plays everywhere."}</p><ButtonLink icon={Download} href={f.download} download>Download it</ButtonLink></>}</div>;
}
/** On a phone the box to write in is a button until you press it. */
export function WriteBar({ onStart }: { onStart: () => void }) {
  const { deck, video, still } = useRoom(), t = useRef<HTMLSpanElement>(null), d = useDraft(video.id), words = (now: number) => (d.text ? "Carry on with your note" : still ? "Write a note" : `Write a note at ${clip(now, true)}`);
  useClock(deck, (now) => { if (t.current) t.current.textContent = words(now); });
  return <button type="button" className={css.writebar} onClick={onStart}><MessageSquarePlus aria-hidden /><span ref={t}>{words(deck.time)}</span></button>;
}
