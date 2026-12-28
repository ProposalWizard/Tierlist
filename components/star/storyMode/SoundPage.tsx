"use client";
/** /star-story-mode-dev?page=sound: every sound of story mode to listen to, and scenes heard as they play (the real
 *  player and the real storySound, with only the words to look at). */
import { useCallback, useEffect, useRef, useState } from "react";
import { BroadcastPage, Btn, Label, Panel, PanelGrid } from "@/components/admin/broadcast/BroadcastPage";
import raw from "@/lib/star/storyMode/book.json";
import type { StoryBook } from "@/lib/star/storyMode/types";
import { startStory } from "@/lib/star/storyMode/run";
import { STORY_FILES } from "@/lib/star/storyMode/soundFiles";
import { whereHeard } from "@/lib/star/storyMode/sound";
import { sfxUrl } from "@/lib/star/sfx";
import { readSeconds } from "../talk/talkText";
import { StoryPlayer, type StageLike, type StoryView } from "./player";
import { stopStorySound, storySound } from "./storySound";

const book = raw as unknown as StoryBook;
/** What to hear first, and what to listen for. */
const FIRST: [string, string][] = [
  ["story-each", "The whole tune: piano asks, clarinet answers, then both. Can you hum it after one go? Do the two fit at the end?"],
  ["story-rain-open", "Is it rain on grass, or just hiss? It is under the whole first scene."],
  ["story-pub", "Low talk made without any voices. Does it sound like people?"],
  ["story-left-foot", "A crowd singing two words. Can you tell which two?"],
  ["story-van-stops", "Brakes, then a van standing there. It stops the first scene dead."],
];
const SCENES: [string, string, string[], Record<string, string | number | boolean>][] = [
  ["Scene 1 as it plays", "rec-late", ["rec-late", "rec-half"], {}],
  ["The first lie", "call", ["call"], {}],
  ["The chip shop, and the two halves clash", "chippy", ["chippy"], {}],
  ["The empty cage", "cage-empty", ["cage-empty"], {}],
  ["The window goes down an inch", "box", ["box"], { marvClub: "city" }],
];

const deaf: StageLike = new Proxy({}, { get: (_, k) => (k === "open" ? async () => {} : () => {}) }) as StageLike;

export default function SoundPage() {
  const [on, setOn] = useState(""), [view, setView] = useState<StoryView | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null), player = useRef<StoryPlayer | null>(null), timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const stop = useCallback(() => {
    audio.current?.pause(); audio.current = null;
    player.current?.stop(); player.current = null;
    timers.current.forEach(clearTimeout); timers.current = [];
    stopStorySound(); setOn(""); setView(null);
  }, []);
  useEffect(() => stop, [stop]);

  const file = (name: string) => {
    const same = on === name; stop(); if (same) return;
    const a = new Audio(sfxUrl(name)); audio.current = a; a.loop = STORY_FILES[name].kind === "place" || !!STORY_FILES[name].loop;
    a.onended = () => setOn(""); void a.play().catch(() => setOn("")); setOn(name);
  };
  const scene = ([title, id, only, flags]: (typeof SCENES)[number]) => {
    const same = on === title; stop(); if (same) return;
    setOn(title);
    const sound = storySound(); let line = "";
    const later = (s: number, f: () => void) => { timers.current.push(setTimeout(f, s * 1000)); };
    const p = new StoryPlayer({
      book, stage: deaf, sound,
      onView: (v) => {
        if (player.current !== p) return;
        if (v.scene && !only.includes(v.scene.id)) { later(0, stop); return; }
        sound.view(v); setView(v);
        if (v.line && !v.answers && v.line.id !== line) { line = v.line.id; later(readSeconds(v.line.text), () => p.advance()); }
        if (v.answers) { const a = v.answers[0].id; later(1.5, () => p.pick(a)); }
        if (v.match) { const m = v.match.match; later(1.5, () => sound.hit()); later(8, () => p.matchDone(Object.fromEntries(m.moments.map((x) => [x.id, true])))); }
      },
      onChapterEnd: stop, onEnding: stop,
    });
    player.current = p;
    p.play({ ...startStory(book, book.scenes[id].chapter), scene: id, flags });
  };

  const row = (name: string, note?: string) => (
    <div key={name} className="flex items-start gap-3 border-t border-white/10 py-2">
      <Btn main={on === name} onClick={() => file(name)}>{on === name ? "Stop" : "Play"}</Btn>
      <div className="min-w-0 flex-1 text-sm"><b>{STORY_FILES[name].label}</b> <span className="opacity-60">{STORY_FILES[name].secs.toFixed(1)} s</span><div className="opacity-70">{note ?? whereHeard(name)}</div></div>
    </div>
  );
  const group = (kind: string) => Object.keys(STORY_FILES).filter((k) => STORY_FILES[k].kind === kind);
  return (
    <BroadcastPage title="Story mode: the sound" sub={`${Object.keys(STORY_FILES).length} sounds. Nobody has listened to them yet: they were measured, not heard.`}>
      <PanelGrid>
        <Panel title="Heard as it plays">
          <div className="flex flex-wrap gap-2">{SCENES.map((s) => <Btn key={s[0]} main={on === s[0]} onClick={() => scene(s)}>{on === s[0] ? "Stop" : s[0]}</Btn>)}</div>
          {view && <div data-now className="mt-3 min-h-[96px] rounded-lg bg-black/40 p-3 text-sm">
            <Label>{view.match ? "The match is on" : view.title ? "HALF EACH" : view.line?.name || " "}</Label>
            <div className="mt-1 text-base">{view.line?.text ?? "…"}</div>
          </div>}
        </Panel>
        <Panel title="Listen to these five first">{FIRST.map(([f, w]) => row(f, w))}</Panel>
        <Panel title="Places">{group("place").map((f) => row(f))}</Panel>
        <Panel title="Music">{group("music").map((f) => row(f))}</Panel>
        <Panel title="Things">{group("thing").map((f) => row(f))}</Panel>
      </PanelGrid>
    </BroadcastPage>
  );
}
