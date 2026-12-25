/**
 * PLAYS THE STORY: takes the next thing from the book (lib/star/storyMode/run.ts), puts its words on the talk screen,
 * tells the 3D stage and the sound what to do, and waits for the right thing: a line read, a silence over, an answer, a
 * match. No React and no 3D in here, so a test can play the whole story in a second (tests/star/storyPlayerMode.mts).
 */
import type { ChoiceOption, FlagValue, StoryBook, StoryMatch, StoryScene, StoryState } from "@/lib/star/storyMode/types";
import { answer, played, step, type Beat } from "@/lib/star/storyMode/run";
import { STORY_PEOPLE } from "@/lib/star/storyMode/check";
import type { TalkAnswer, TalkLine } from "../talk/TalkUI";

export interface Dir { verb: string; args: string[] }
export interface Spoken { id: string; who: string; text: string; face?: string; how?: string; narr: boolean }

/** What stands behind the words: the 3D stage, or a plain picture. Everything is a request: it never throws, never blocks. */
export interface StageLike {
  /** Build the place, put everybody on their marks. `set`: how things already are when the picture comes. */
  open(scene: StoryScene, st: StoryState, set: Dir[]): Promise<void>;
  /** The picture is up: what moves may move. */
  begin(live: Dir[]): void;
  dir(d: Dir): void;
  /** Somebody says something (or a caption); null: the words are gone and the silence plays. */
  line(l: Spoken | null): void;
  /** Your answers are up. */
  choice(id: string, options: ChoiceOption[]): void;
  /** You answered: the others take it in. `to`: who spoke last. */
  answered(o: ChoiceOption, to: string | null): void;
  /** The scene that probably comes next, `left` lines from now: build it behind the picture. */
  next(scene: StoryScene, st: StoryState, left: number): void;
  /** A match is on: nothing to draw. */
  pause(on: boolean): void;
  /** Tests: let this many seconds go by at once. */
  skip?(seconds: number): void;
}
export interface SoundLike {
  scene(scene: StoryScene | null): void;
  play(name: string): void;
  /** [slow]: the bed drops until the next cut or the next scene. */
  hush(on: boolean): void;
  match(on: boolean): void;
}

export interface StoryView {
  scene: StoryScene | null;
  line: TalkLine | null;
  /** Who says it, and whether he is only heard (a phone, a telly). */
  speaker: string | null;
  heard: "phone" | "telly" | null;
  answers: TalkAnswer[] | null;
  clock: number | null;
  /** The picture is black (a cut between places, or the script's own [black]). */
  black: boolean;
  /** HALF EACH, once, before the first match. */
  title: boolean;
  /** A silence is playing: a tap goes on. */
  silence: boolean;
  match: { match: StoryMatch; flags: Record<string, FlagValue> } | null;
}
const EMPTY: StoryView = { scene: null, line: null, speaker: null, heard: null, answers: null, clock: null, black: true, title: false, silence: false, match: null };

/** Seconds and beats. */
export const TIMES = {
  /** Down to black between two places. */
  cut: 0.34,
  /** The place is seen before anybody talks: with a card on it, and without. */
  open: 1.7, openPlain: 0.75,
  /** HALF EACH stays up. */
  title: 3.6,
  /** The script's own [black]. */
  black: 1.1,
  /** Your answer lights up before you say it. */
  picked: 0.16,
  /** A slow phone is never stuck: the words come even if the place does not. */
  safety: 30,
} as const;

/**
 * The clock ran out and the script has no "say nothing" for it: what Jamie does when he dithers, always the easy thing.
 * The five that settle how the story ends or what he is (sign, whose nine, which club, the ref, the microphone) have no
 * clock at all: the game goes quiet and waits (6a, 25 Dec 2026).
 */
export const TIME_UP: Record<string, string> = {
  nerves: "yeah", office1: "better", sign: "sign", chips2: "mad", letter: "leave", cass: "after", cassno: "what", ellis: "deal",
  phone2: "paper", teamsheet: "back", q1: "team", press: "dodge", pen: "give", bonnet: "grand", fifth: "me", steps: "good", photo: "away",
};
export const NO_CLOCK = ["pen2", "club", "nine", "book", "mic"];
/** `setting`: this device's own choice for every talk in the game (lib/star/life/decision.ts readClock): Long is twice as long. */
export function clockFor(id: string, clock: number | undefined, options: ChoiceOption[], setting: "normal" | "long" | "off" = "normal"): number | null {
  if (!clock || setting === "off" || NO_CLOCK.includes(id)) return null;
  const late = TIME_UP[id];
  return options.some((o) => o.silent || o.id === late) ? clock * (setting === "long" ? 2 : 1) : null;
}

/** The answers as the talk screen shows them. */
export const answersOf = (options: ChoiceOption[]): TalkAnswer[] => options.map((o) => ({ id: o.id, text: o.silent ? "Say nothing" : o.text, silent: !!o.silent }));

export const nameOf = (who: string): string => STORY_PEOPLE[who]?.name ?? who;

/** Directions that say how things ARE when the picture comes; the rest happen in front of you. */
const SET = new Set(["cam", "pose", "hold", "look"]);
/** Directions the words wait for. */
const WAITS = new Set(["wait", "title", "black"]);
/** After one of these, the order matters: everything that follows happens live too. */
const MOVES = new Set(["move", "enter", "exit", "clip", "give"]);

/** The scene that comes next if you take the first answer each time, and how many lines are left before it. */
export function upcoming(book: StoryBook, from: StoryState): { scene: StoryScene; st: StoryState; left: number } | null {
  let st = from, left = 0;
  for (let i = 0; i < 400; i++) {
    const r = step(book, st); st = r.st;
    const b = r.beat;
    if (b.kind === "scene") return { scene: b.scene, st, left };
    if (b.kind === "line" || b.kind === "narr") left++;
    else if (b.kind === "choice") { left++; st = answer(book, st, b.options[0].id).st; }
    else if (b.kind === "play") st = played(book, st, Object.fromEntries(b.match.moments.map((m) => [m.id, true])));
    else if (b.kind === "ending" || b.kind === "chapter-end") return null;
  }
  return null;
}

export interface PlayerOptions {
  book: StoryBook;
  stage: StageLike;
  sound: SoundLike;
  onView(v: StoryView): void;
  /** The start of every scene: what is saved. */
  onScene?(start: StoryState): void;
  onChapterEnd(st: StoryState, next: number | null): void;
  onEnding(id: string, st: StoryState): void;
  /** This device's clock for every talk: Normal, Long or Off. */
  clock?(): "normal" | "long" | "off";
  /** Test pages: play by itself. */
  auto?: { pick(id: string, options: ChoiceOption[]): string; match(m: StoryMatch): Record<string, boolean> } | null;
  /** Tests: no real time. Silences are handed to the stage at once; `lines` false: a line waits for `next()`. */
  fast?: { lines: boolean } | null;
}

export class StoryPlayer {
  view: StoryView = EMPTY;
  st!: StoryState;
  /** What is waited for now, for the test page. */
  waiting: "nothing" | "place" | "line" | "answer" | "match" | "silence" = "nothing";
  private run = 0;
  private n = 0;
  private held: Beat | null = null;
  private lastLine: { line: TalkLine; speaker: string; heard: StoryView["heard"] } | null = null;
  private open = new Set<() => void>();
  private onRead: (() => void) | null = null;
  private onPick: ((id: string) => void) | null = null;
  private onPlayed: ((r: Record<string, boolean>) => void) | null = null;
  private onTap: (() => void) | null = null;

  constructor(readonly o: PlayerOptions) {}

  private set(p: Partial<StoryView>) { this.view = { ...this.view, ...p }; this.o.onView(this.view); }

  /** Play from here until the chapter, or the story, ends. */
  play(st: StoryState) {
    this.stop();
    this.view = EMPTY;
    this.o.onView(this.view);
    this.st = st;
    void this.loop(++this.run);
  }
  stop() {
    this.run++;
    this.waiting = "nothing"; this.held = null; this.lastLine = null;
    this.onRead = this.onPick = this.onPlayed = this.onTap = null;
    for (const f of Array.from(this.open)) f();
    this.open.clear();
  }

  // ── what the screen tells us ──
  /** The line has been read. */
  readonly advance = () => { const f = this.onRead; this.onRead = null; f?.(); };
  readonly pick = (id: string) => { const f = this.onPick; this.onPick = null; f?.(id); };
  readonly matchDone = (r: Record<string, boolean>) => { const f = this.onPlayed; this.onPlayed = null; f?.(r); };
  /** A tap (or Space) in a silence. */
  readonly tap = () => { this.onTap?.(); };

  // ── waiting ──
  private wait(seconds: number, skipAfter = Infinity): Promise<void> {
    if (this.o.fast) { this.o.stage.skip?.(seconds); return Promise.resolve(); }
    return new Promise((ok) => {
      const t0 = performance.now();
      const done = () => { clearTimeout(id); this.open.delete(done); if (this.onTap === tap) this.onTap = null; ok(); };
      const id = setTimeout(done, seconds * 1000);
      const tap = () => { if (performance.now() - t0 >= skipAfter * 1000) done(); };
      this.open.add(done);
      this.onTap = tap;
    });
  }
  private until<T>(arm: (ok: (v: T) => void) => void): Promise<T | null> {
    return new Promise((ok) => {
      const gone = () => { this.open.delete(gone); ok(null); };
      this.open.add(gone);
      arm((v) => { this.open.delete(gone); ok(v); });
    });
  }

  private pull(): Beat { const r = step(this.o.book, this.st); this.st = r.st; return r.beat; }

  private async loop(me: number) {
    while (me === this.run) {
      const b = this.held ?? this.pull();
      this.held = null;
      const more = await this.show(b, me);
      if (!more) return;
    }
  }

  /** One beat. False: the story stops here for now. */
  private async show(b: Beat, me: number): Promise<boolean> {
    const gone = () => me !== this.run;
    const { stage, sound, book } = this.o;
    switch (b.kind) {
      case "scene": {
        const start = { ...this.st, at: -1 };
        this.o.onScene?.(start);
        this.lastLine = null;
        this.waiting = "place";
        const was = this.view.scene;
        this.set({ line: null, speaker: null, heard: null, answers: null, clock: null, silence: false, title: false, black: true });
        if (was) { await this.wait(TIMES.cut); if (gone()) return false; }
        const set: Dir[] = [], live: Dir[] = [];
        let moved = false;
        for (;;) {
          const x = this.pull();
          if (x.kind !== "dir" || WAITS.has(x.verb)) { this.held = x; break; }
          if (MOVES.has(x.verb)) moved = true;
          (SET.has(x.verb) && !moved ? set : live).push({ verb: x.verb, args: x.args });
        }
        sound.hush(false);
        await this.until<true>((ok) => {
          const id = this.o.fast ? null : setTimeout(() => ok(true), TIMES.safety * 1000);
          stage.open(b.scene, start, set).catch(() => {}).then(() => { if (id) clearTimeout(id); ok(true); });
        });
        if (gone()) return false;
        this.waiting = "silence";
        this.set({ scene: b.scene, black: false });
        sound.scene(b.scene);
        for (const d of live) if (d.verb === "sound") sound.play(d.args[0]);
        stage.begin(live.filter((d) => d.verb !== "sound"));
        await this.wait(b.scene.card ? TIMES.open : TIMES.openPlain, 0.35);
        return !gone();
      }
      case "dir": {
        if (b.verb === "wait") {
          this.waiting = "silence";
          this.set({ line: null, speaker: null, heard: null, answers: null, silence: true });
          stage.line(null);
          const s = Number(b.args[0]) || 1;
          await this.wait(s, Math.min(0.6, s * 0.6));
          if (!gone()) this.view = { ...this.view, silence: false };
        } else if (b.verb === "title") {
          this.waiting = "silence";
          this.set({ line: null, speaker: null, title: true, silence: true });
          stage.line(null); sound.play("title");
          await this.wait(TIMES.title, 1.2);
          if (!gone()) this.set({ title: false, silence: false });
        } else if (b.verb === "black") {
          this.waiting = "silence";
          this.set({ line: null, speaker: null, answers: null, black: true, silence: false });
          stage.line(null);
          await this.wait(TIMES.black);
        } else if (b.verb === "sound") sound.play(b.args[0] ?? "");
        else {
          if (b.verb === "slow") sound.hush(true);
          stage.dir({ verb: b.verb, args: b.args });
        }
        return !gone();
      }
      case "line":
      case "narr": {
        const narr = b.kind === "narr";
        await this.say({ who: narr ? "narr" : b.who, text: b.text, face: narr ? undefined : b.face, how: narr ? undefined : b.how, narr });
        return !gone();
      }
      case "choice": {
        this.waiting = "answer";
        const clock = clockFor(b.id, b.clock, b.options, this.o.clock?.());
        // the last words stay up while you choose (they have been read, so the answers come at once)
        this.set({ line: this.lastLine?.line ?? null, speaker: this.lastLine?.speaker ?? null, heard: this.lastLine?.heard ?? null, answers: answersOf(b.options), clock, silence: false });
        stage.choice(b.id, b.options);
        const id = await this.answerTo(b.id, b.options, clock);
        if (id === null || gone()) return false;
        const o = b.options.find((x) => x.id === id) ?? b.options[0];
        const to = this.lastLine && !this.lastLine.line.you ? this.lastLine.speaker : null;
        const r = answer(book, this.st, o.id);
        this.st = r.st;
        this.waiting = "silence";
        await this.wait(TIMES.picked);
        if (gone()) return false;
        stage.answered(o, to);
        if (r.say) await this.say({ who: "you", text: r.say.text, face: r.say.face, narr: false });
        else {
          this.set({ line: null, speaker: null, heard: null, answers: null, clock: null, silence: true });
          stage.line(null);
          await this.wait(o.silent ? 1 : 0.5, 0.3);
        }
        return !gone();
      }
      case "play": {
        this.set({ line: null, speaker: null, heard: null, answers: null, clock: null, silence: false, black: true });
        await this.wait(TIMES.cut);
        if (gone()) return false;
        this.waiting = "match";
        stage.pause(true); sound.match(true);
        this.set({ match: { match: b.match, flags: this.st.flags } });
        const res = this.o.auto ? this.o.auto.match(b.match) : await this.until<Record<string, boolean>>((ok) => { this.onPlayed = ok; });
        if (!res || gone()) return false;
        this.st = played(book, this.st, res);
        stage.pause(false); sound.match(false);
        this.lastLine = null;
        this.set({ match: null });
        // back to the same place, unless the match was the end of it
        const x = this.pull();
        this.held = x;
        if (x.kind !== "scene" && x.kind !== "chapter-end" && x.kind !== "ending") { this.waiting = "silence"; this.set({ black: false }); await this.wait(0.6, 0.3); }
        return !gone();
      }
      case "chapter-end":
        this.waiting = "nothing";
        this.set({ line: null, speaker: null, answers: null, black: true });
        this.o.onChapterEnd(this.st, b.next ?? null);
        return false;
      case "ending":
        this.waiting = "nothing";
        this.set({ line: null, speaker: null, answers: null, black: true });
        this.o.onEnding(b.id, this.st);
        return false;
    }
  }

  private async say(l: { who: string; text: string; face?: string; how?: string; narr: boolean }) {
    this.waiting = "line";
    const { stage } = this.o;
    const id = `${this.view.scene?.id ?? "-"}:${this.n++}`;
    const heard = l.how === "phone" || l.how === "telly" ? l.how : null;
    const line: TalkLine = {
      id, who: l.who, text: l.text, you: l.who === "you", name: l.narr ? "" : `${heard === "telly" ? "📺 " : ""}${nameOf(l.who)}`,
      how: l.narr ? "narration" : l.how === "telly" ? "say" : (l.how as TalkLine["how"]) ?? "say",
    };
    this.lastLine = { line, speaker: l.who, heard };
    this.set({ line, speaker: l.who, heard, answers: null, clock: null, silence: false });
    stage.line({ id, ...l });
    const up = upcoming(this.o.book, this.st);
    if (up) stage.next(up.scene, up.st, up.left);
    if (this.o.fast?.lines) return;
    await this.until<true>((ok) => { this.onRead = () => ok(true); });
  }

  /** An answer from you, from the clock, or (test pages) by itself. */
  private async answerTo(id: string, options: ChoiceOption[], clock: number | null): Promise<string | null> {
    if (this.o.auto) { await this.wait(0.9, 0.1); return this.o.auto.pick(id, options); }
    return this.until<string>((ok) => {
      this.onPick = ok;
      const late = TIME_UP[id];
      if (clock === null || options.some((o) => o.silent) || !options.some((o) => o.id === late)) return;
      // the talk screen's clock only ever picks "say nothing"; this one is ours, and like it stops while the page is away
      let left = clock + 0.12, last = performance.now();
      const t = setInterval(() => {
        const now = performance.now(), dt = Math.min(0.25, (now - last) / 1000); last = now;
        if (this.onPick !== ok) { clearInterval(t); return; }
        if (typeof document === "undefined" || document.visibilityState !== "hidden") left -= dt;
        if (left <= 0) { clearInterval(t); this.pick(late); }
      }, 100);
    });
  }
}
