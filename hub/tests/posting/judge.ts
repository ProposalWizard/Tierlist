/**
 * A pretend platform that is also the judge. It imports nothing and shares no code with the hub. It only knows what was sent to it,
 * and what a person had on the screen when they said yes. Everything in `wrong` is a broken promise.
 */
const MIN = 60_000, HOUR = 60 * MIN;
export interface Place { title: string; text: string; options: string }
/** What a person saw when they said yes. */
export interface Seen { post: string; video: string; files: string[]; cover: string | null; at: number; /** With this very yes they ticked "post it again", or the screen said that it is a second time. */ again: boolean; to: Record<string, Place>; /** Accounts where the screen told them it may be out already, and they went and looked. */ looked?: string[]; /** When they said it. */ when?: number }
/** Everything the hub sends with something it wants made. */
export interface Thing extends Place { token: string; account: string; target: string; post: string; video: string; files: string[]; cover: string | null }
/** `make` is private, until `publish` or until the time given with `time`. `send` is public at once, and the same key never makes two. */
export type Ask =
  | { do: "make" | "send"; key: string; thing: Thing } | { do: "edit"; box: string; thing: Thing } | { do: "time"; box: string; at: number | null }
  | { do: "look" | "publish" | "hide" | "drop"; box: string } | { do: "find"; key: string } | { do: "read" };
export interface Answer { box?: string; state?: "none" | "working" | "ready" | "live"; at?: number; link?: string; no?: string }
interface Box { id: string; key: string; thing: Thing; readyAt: number; sent: boolean; state: "working" | "ready" | "live"; at?: number; timer: number | null }
export interface Live { thing: Thing; at: number; box: string; /** It went out by the platform's own timer after the yes was gone. */ loose?: boolean; /** What was on record about it when it went out. */ was?: Known }
/** Since when a post was going to an account, without a break, and when somebody was last asked whether the video may go there a second time. */
interface Known { from: number; asked: number }

export class Judge {
  readonly wrong: string[] = []; live: Live[] = []; /** Login of each account. */ readonly tokens = new Map<string, string>(); readonly boxes = new Map<string, Box>(); private readonly keys = new Map<string, Box>(); private n = 0;
  /** What was known when each copy was made, and when the last request to make something public left. */ private readonly copies = new Map<string, Map<string, Map<string, Known>>>(); private readonly left = new Map<string, Known>();
  private readonly yes = new Map<string, Seen>(); /** When each yes was taken away. */ readonly gone = new Map<string, number>(); /** For each post, by account. */ private readonly known = new Map<string, Map<string, Known>>();
  /** Was the platform out of reach for this account at some moment since then? Then a timer that could not be taken off in time is nobody's fault, but people have to hear about it. */
  outOfReach: (t: Thing, since: number) => boolean = () => false;
  constructor(private readonly later: (ms: number, run: () => void) => void, private readonly now: () => number, private readonly slow: () => number) {}
  private no(what: string) { this.wrong.push(what); }

  /* ---- what people do */
  says(yes: Seen) {
    const was = this.known.get(yes.post), now = this.now(); this.yes.set(yes.post, { ...yes, when: now }); this.gone.delete(yes.post);
    this.known.set(yes.post, new Map(Object.keys(yes.to).map((a) => [a, { from: was?.get(a)?.from ?? now, asked: yes.again || yes.looked?.includes(a) ? now : (was?.get(a)?.asked ?? -1) }])));
  }
  /** What failed in one post was given another time, so the hub gave it a post of its own. */
  moved(from: string, to: string) { const k = this.known.get(from); if (k && from !== to && !this.known.has(to)) this.known.set(to, new Map(k)); }
  /** The same yes, now for another cover or for fewer accounts. */
  still(post: string, now: Partial<Seen>) { const y = this.yes.get(post); if (y) this.yes.set(post, { ...y, ...now }); }
  takesBack(post: string) { this.known.delete(post); if (this.yes.delete(post)) this.gone.set(post, this.now()); }
  /** A copy of a profile is made. */
  copied(copy: string) { this.copies.set(copy, new Map(this.known)); }
  /** That copy was brought back. The yes is gone, and so is what people were asked since then. What they had been asked by then is still true. */
  broughtBack(post: string, copy: string) { this.takesBack(post); const k = this.copies.get(copy)?.get(post); if (k) this.known.set(post, k); }
  said(post: string) { return this.yes.get(post); }
  /** Somebody puts the video on the account themselves, with their phone, and writes that down in the hub. */
  byHand(video: string, account: string) { this.live.push({ thing: { token: "", account, target: "", post: "by hand", video, files: [], cover: null, title: "", text: "", options: "" }, at: this.now(), box: "phone" }); }
  /** A person opens the account and looks for the video. */
  sees(video: string, account: string) { return this.live.find((x) => x.thing.video === video && x.thing.account === account); }

  /* ---- what the hub sends */
  /** The very moment a request leaves the hub. If it makes something public, now or at a time, it has to be allowed right now. */
  leaves(a: Ask) {
    const goes = (t: Thing) => { this.mayGo(t); this.left.set(t.target, this.about(t)); };
    if (a.do === "send") { if (!this.keys.has(a.key)) goes(a.thing); return; } const b = "box" in a ? this.boxes.get(a.box) : undefined; if (!b) return;
    if (a.do === "publish" && b.state !== "live") goes(b.thing);
    if (a.do === "time" && a.at != null) { this.mayGo(b.thing, a.at); if (a.at <= this.now()) this.no(`${b.thing.target} was given a time that has gone by, which makes it public at once`); }
    if (a.do === "edit" && (b.state === "live" || b.timer != null)) this.mayGo(a.thing, b.timer ?? undefined);
  }
  private about(t: Thing): Known { return this.known.get(t.post)?.get(t.account) ?? { from: this.now(), asked: -1 }; }
  /** It is there by somebody's own hand, and since then nobody said "post it again" about this account, or went to look. */
  private byPhone(t: Thing) { return this.live.find((x) => x.box === "phone" && x.thing.video === t.video && x.thing.account === t.account && x.at >= this.about(t).asked); }
  /** What is wrong with making this public, or null. */
  private against(t: Thing, y: Seen | undefined): string | null {
    if (!y) return "nobody said yes to it"; const p = y.to[t.account]; if (!p) return "that account was not in the yes"; const as = (x: unknown) => JSON.stringify(x);
    for (const [k, was, is] of [["video", y.video, t.video], ["files", as(y.files), as(t.files)], ["cover", y.cover, t.cover], ["title", p.title, t.title], ["text", p.text, t.text], ["settings", p.options, t.options]] as const) if (was !== is) return `the yes was for another ${k}: ${String(was)} became ${String(is)}`; return null;
  }
  private mayGo(t: Thing, timer?: number) {
    const y = this.yes.get(t.post), now = this.now(), who = `${t.target} (post ${t.post}, account ${t.account})`, bad = this.against(t, y);
    if (this.tokens.get(t.account) !== t.token) this.no(`${who} used the login of another account`); if (bad) return this.no(`${who} is being made public, but ${bad}`);
    if (this.byPhone(t)) this.no(`${who} is being made public, but somebody had already posted video ${t.video} there with their phone`);
    if (timer != null) { if (timer !== y!.at) this.no(`${who} was given ${new Date(timer).toISOString()} and the yes was for ${new Date(y!.at).toISOString()}`); return; }
    if (now < y!.at) this.no(`${who} is being made public ${Math.round((y!.at - now) / 1000)} seconds too early`);
    if (now > y!.at + 3 * HOUR + MIN) this.no(`${who} is being made public ${((now - y!.at) / HOUR).toFixed(1)} hours late`);
  }
  /** Two posts of one video on one account: with one of them somebody must have been asked about it, or must have looked, when the other one was there already or on its way. */
  private fine(a: Known, b: Known) { return a.asked >= b.from || b.asked >= a.from; }
  private goLive(b: Box, byTimer = false) {
    if (b.state === "live") return; b.state = "live"; b.at = this.now(); b.timer = null; const t = b.thing, y = this.yes.get(t.post), same = this.live.find((x) => x.thing.target === t.target), was = (byTimer ? undefined : this.left.get(t.target)) ?? this.about(t), other = this.live.find((x) => x.box !== "phone" && x.thing.target !== t.target && x.thing.video === t.video && x.thing.account === t.account && !x.loose && !this.fine(was, x.was!)), phone = this.byPhone(t); let loose = false;
    if (byTimer) {
      const bad = this.against(t, y) ?? (y!.at !== b.at ? "the yes is for another time by now" : phone ? "somebody had posted it there with their phone" : null), since = this.gone.get(t.post) ?? phone?.at ?? 0; if (bad) { loose = true; if (this.now() - since > 2 * MIN && !this.outOfReach(t, since)) this.no(`${t.target} (post ${t.post}) went public by its own timer, but ${bad}, and there was time enough to stop it`); }
    }
    // The same post twice is always wrong, unless a person said "post it again" after the first was out (that can only happen when the hub's memory was put back).
    if (same && same.at >= was.asked) this.no(`${t.target} (post ${t.post}) went out twice on account ${t.account}: ${same.box} and ${b.id}`);
    if (other && !loose) this.no(`video ${t.video} went to account ${t.account} twice (posts ${other.thing.post} and ${t.post}), and nobody was asked`);
    this.live.push({ thing: t, at: b.at, box: b.id, was, ...(loose ? { loose } : {}) });
  }
  /** The request arrives and is carried out. */
  does(a: Ask): Answer {
    if (a.do === "read") return {};
    if (a.do === "make" || a.do === "send") {
      const had = a.do === "send" ? this.keys.get(a.key) : undefined; if (had) return { box: had.id };
      const b: Box = { id: `box${++this.n}`, key: a.key, thing: a.thing, readyAt: this.now() + this.slow(), sent: a.do === "send", state: "working", timer: null }; this.boxes.set(b.id, b); if (b.sent) this.keys.set(a.key, b);
      this.later(b.readyAt, () => { if (b.state !== "working" || !this.boxes.has(b.id)) return; b.state = "ready"; if (b.sent) this.goLive(b); else if (b.timer != null && b.timer <= this.now()) this.goLive(b, true); }); return { box: b.id };
    }
    const b = "box" in a ? this.boxes.get(a.box) : this.keys.get(a.key); if (!b) return { state: "none" };
    if (a.do === "drop") { this.live = this.live.filter((x) => x.box !== b.id); this.boxes.delete(b.id); return { state: "none" }; }
    if (a.do === "hide") { this.live = this.live.filter((x) => x.box !== b.id); b.state = b.state === "live" ? "ready" : b.state; b.timer = null; }
    if (a.do === "edit") b.thing = a.thing;
    if (a.do === "time") { if (b.state === "live") return { no: "It is public already." }; b.timer = a.at; if (a.at != null) this.later(Math.max(a.at, this.now()), () => { if (this.boxes.has(b.id) && b.timer === a.at && b.state === "ready") this.goLive(b, true); }); }
    if (a.do === "publish") { if (b.state === "working") return { no: "It is not ready yet." }; if (b.state === "live") return { no: "It was published before." }; this.goLive(b); }
    return { box: b.id, state: b.state, ...(b.state === "live" ? { at: b.at, link: `https://pretend.test/${b.id}` } : {}) };
  }
}
