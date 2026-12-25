/**
 * WRITTEN TALK → LINES ON THE SCREEN (Harry, 25 Dec 2026: "the line first, alone").
 *
 * A story's words are written like a page of a book: what he says in quotes, what happens around it without:
 *     He's still holding the pen. "Sign it." He looks at the door.
 * This cuts such a text into lines in the order they were written: what he says is HIS line (a bubble by his head,
 * a subtitle on a computer), what happens is a caption with no name. "he says" and the like go: the screen shows who
 * is talking. Words somebody else in the scene says stay in the caption, quotes and all, so they are never put in his
 * mouth; words you say are your own bubble. Pure: no React. Test: tests/star/talkText.mts.
 */

/** say = the speaker's own words · you = yours · tell = what happens (a caption). */
export interface Piece { kind: "say" | "you" | "tell"; text: string; /** How it is said, when the words said so and it is not shown ("nodding", "and grins"): the body can do it. */ how?: string }

/** Who is talking: what the words may call him or her ("Den", "Den Marsh", "your dad", "the gaffer"). */
export interface Speaker { names?: string[]; she?: boolean; /** The names of everybody else in the story: they may be there too, and speak. */ others?: string[] }

const HERS = "woman|girl|mum|nan|grandma|gran|wife|sister|daughter|auntie|aunt|lady|nurse|landlady|mother";
const HIS = "man|lad|boy|dad|grandad|husband|brother|son|uncle|fella|feller|bloke|chap|vicar|goalie|goalkeeper|keeper|chairman|groundsman|father|gaffer|landlord|kit man";
const EITHER = "kid|ref|referee|physio|driver|steward|captain|manager|agent|reporter|doctor|teacher|tutor|chef|neighbour|coach|barber|lawyer|owner|cook|last one|other one|young one|old one|little one|next one";
/** Somebody with a life of his own begins this sentence: "The young lad looks at you." · "Your mum's got the biscuits open." */
const DOER = new RegExp(`^(?:(?:then|and|so|now|but|next) )?((?:the|your|an?|his|her|their|another|one of the|the other|some) (?:[\\w’'-]+ ){0,2}?(?:(${HERS})|(${HIS})|(?:${EITHER}))|some(?:body|one)|one of them)(?:['’]s)?(?= |$)`, "i");
/** …and what he does is ask, or point at, the man in the picture: the next words are the answer. */
const ASKS = /\b(?:asks|asked|tells|told|wants to know|says|shouts|shouted)\b/i;

/** Whose turn the words before a quote make it: the last person in them who does something. null = they do not say. */
function turnOf(narration: string, sp: Speaker): { him: boolean; she?: boolean } | null {
  let out: { him: boolean; she?: boolean } | null = null;
  for (const raw of narration.split(/(?<=[.!?…]["'’”]?)\s+/)) {
    const s = raw.trim(), named = [...(sp.names ?? []).map((n) => ({ n, him: true })), ...(sp.others ?? []).map((n) => ({ n, him: false }))]
      .filter((x) => x.n && s.toLowerCase().startsWith(x.n.toLowerCase()) && !/^[a-z0-9]/i.test(s.slice(x.n.length))).sort((a, b) => b.n.length - a.n.length)[0];
    const doer = named ? null : DOER.exec(s);
    if (!named && !doer) continue;
    const him = named ? named.him : isHim(doer![1], sp);
    out = ASKS.test(s) && !him ? null : { him, she: doer?.[2] ? true : doer?.[3] ? false : undefined };
  }
  return out;
}

/** What the words may call the person you talk to, so his words are known from somebody else's. */
export const CALLED: Record<string, string[]> = {
  manager: ["the gaffer", "your gaffer", "the manager", "your manager", "the boss"], dad: ["your dad", "dad"], mum: ["your mum", "mum"], brother: ["your brother"], sister: ["your sister"],
  partner: ["your partner", "your girlfriend", "your wife"], agent: ["your agent", "the agent"], chairman: ["the chairman", "the owner"], physio: ["the physio"], kitman: ["the kit man"], coach: ["the coach"],
  groundsman: ["the groundsman"], canteen: ["the chef", "the cook"], legend: ["the old man"], referee: ["the referee", "the ref"], tabloid: ["the reporter"], fan: ["the fan"],
};

const VERB = "says|said|asks|asked|shouts|shouted|goes|whispers|mutters|tells you|adds|calls|yells|repeats|offers|replies|answers|admits|reads|begins|starts|laughs|sighs|grins|calls out|says to you|says again|say|ask|whisper|mutter|shout|reply|answer|tell (?:him|her|them)|(?:tells|told|informs) (?:him|her|them|us|everybody|everyone|the [\\w'’-]+)";
const SAYING = new RegExp(`\\b(?:${VERB})\\b`, "i");
// (a name is known by its capital, so these are read with their capitals: "Then he says" is not a man called "Then he")
const WHO = "(?:[Hh]e|[Ss]he|[Tt]hey|[Yy]ou|I|[A-Z][\\w'’-]+(?: [A-Z][\\w'’-]+)?|(?:[Ss]ome|[Ee]very|[Nn]o|[Aa]ny)(?:body|one)|(?:[Oo]ne|[Bb]oth|[Aa]ll|[Tt]wo) of (?:them|you)|(?:[Tt]he|[Yy]our|[Mm]y|[Hh]is|[Hh]er|[Tt]heir|[Aa]n?|[Aa]nother|[Ss]ome|[Oo]ne of the) [\\w'’-]+(?: [\\w'’-]+)?)";
/** `he says, nodding at you.` · `says Den.` at the start of what follows a quote. */
const AFTER = new RegExp(`^,?\\s*(?:(${WHO})\\s+(?:${VERB})|(?:says|asks|goes)\\s+(${WHO}))\\b([^.!?…]*)([.!?…]*)\\s*`);
/** `Den says, "` · `The physio: "` just before a quote. */
const BEFORE = new RegExp(`(?:^|[.!?…]["'’”]?\\s+)([^.!?…"]{0,70}\\s)??(${WHO})\\s+(?:${VERB})\\b([^.!?…"]*)[:,]\\s*$`);
/** `Your dad: "` */
const BEFORE_NAME = new RegExp(`(?:^|[.!?…]["'’”]?\\s+)([^.!?…"]{0,70}\\s)??(${WHO}):\\s*$`);

/** The same, whoever it is: `says the woman behind the glass.` · `a voice from the back shouts.` Read when AFTER is not:
 *  whoever speaks is then somebody else, and never the man in the picture. */
const TURNED = new RegExp(`^,?\\s*(?:says|said|asks|asked|goes|shouts|shouted|calls|yells|whispers|mutters|adds|replies|answers)\\s+(?!(?:to|into|at|in|on|off|out|over|with|from|for|back|up|down|round|away|quiet|again|nothing|it|so|and|as|like|that|this)\\b)([^,.!?…"]+)([.!?…]*)\\s*`);
const NAMED = new RegExp(`^,?\\s*([a-z][^.,!?…"]{1,60}?)\\s+(?:${VERB})\\b([^.!?…]*)([.!?…]*)\\s*`);
/** `At the back an old man in a flat cap shouts, "` before a quote, when BEFORE cannot tell who. */
const LED = new RegExp(`(?:^|[.!?…]["'’”]?\\s+)([^.!?…"]{2,140}?)\\s+(?:${VERB})\\b[^.!?…"]{0,40}[:,]\\s*$`);

const clean = (s: string) => s.replace(/\s+/g, " ").trim();
const cap = (s: string) => s.replace(/^[a-z]/, (c) => c.toUpperCase());
/** Something read, not said: "A text from Den:", "He types underneath:", "The sign on the door says:". */
const WRITTEN = /\b(?:text|texts|message|messages|note|letter|card|sign|programme|types|writes|wrote|written|reads|email|headline|post|posts|caption|label|envelope|poster|banner|scarf)\b[^.!?"]*:$/i;
const stop = (s: string) => (/[.!?…)"'”’]$/.test(s) ? s : `${s.replace(/[,;:\s]+$/, "")}.`);
const words = (s: string) => (s.trim() ? s.trim().split(/\s+/).length : 0);

type Bit = { q: boolean; t: string };
/** Quotes and the words between them, in order. An unpaired quote mark: the rest is taken as speech. */
function bits(text: string): Bit[] {
  const out: Bit[] = [];
  let q = false, from = 0;
  const push = (end: number) => { const t = text.slice(from, end); if (t.trim()) out.push({ q, t: clean(t) }); };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c !== '"' && c !== "“" && c !== "”") continue;
    push(i); q = !q; from = i + 1;
  }
  push(text.length);
  return out;
}

/** Is this the man himself ("he", his name, "your dad")? */
function isHim(who: string, sp: Speaker): boolean {
  const w = who.trim().toLowerCase().replace(/\s+(?:again|then|now|too|quietly|slowly)$/, "");
  if (w === "he") return sp.she !== true;
  if (w === "she") return sp.she !== false;
  if (w === "they") return true;
  return (sp.names ?? []).some((n) => {
    const m = n.toLowerCase();
    if (!m) return false;
    // ("dad" is your dad; "her dad" and "the lad's mum" are somebody else's)
    return m === w || m.split(" ").includes(w) || (/^[A-Z]/.test(n) && w.split(" ").includes(m));
  });
}

/** One written text, cut into its lines. */
export function cutLines(text: string, sp: Speaker = {}): Piece[] {
  const src = clean(text.replace(/\n+/g, " "));
  if (!src) return [];
  const bs = bits(src);
  if (!bs.some((b) => b.q)) return [{ kind: "tell", text: src }];
  const out: Piece[] = [];
  /** A caption left open: words of somebody else, kept whole. */
  const tell = (t: string) => { const x = clean(t); if (!x) return; const last = out[out.length - 1]; if (last?.kind === "tell") last.text = clean(`${last.text} ${x}`).replace(/" ([.,;:!?])/g, '"$1'); else out.push({ kind: "tell", text: cap(x) }); };
  /** Two pieces of the same man's words with nothing left between them are one line. */
  const say = (kind: "say" | "you", t: string, joined: boolean) => {
    const x = clean(t);
    if (!x) return;
    const last = out[out.length - 1];
    if (joined && last?.kind === kind) {
      const open = /,$/.test(last.text);
      last.text = open && /^[a-z]/.test(x) ? `${last.text} ${x}` : `${stop(last.text)} ${cap(x)}`;
    } else out.push({ kind, text: x });
  };
  let joined = false;   // nothing was shown between the last quote and this one
  let other = false;    // the last words were somebody else's (what follows them at once is theirs too)
  let yours = false;    // "You say:" stood before this quote
  /** Somebody else has the floor ("The lad looks at the watch."): a bare quote, or "he says", is his until another man does something. */
  let floor: { she?: boolean } | null = null;
  const theirs = (who: string) => !!floor && /^(?:he|she|they)$/i.test(who.trim()) && !(floor.she !== undefined && /^(?:he|she)$/i.test(who.trim()) && (who.trim().toLowerCase() === "she") !== floor.she);
  for (let i = 0; i < bs.length; i++) {
    const b = bs[i];
    if (!b.q) {
      // what follows a quote may only say who said it
      const next = bs[i + 1], rest = b.t;
      if (!rest) continue;
      const turn = turnOf(rest, sp);
      if (turn) floor = turn.him ? null : { she: turn.she };
      if (next?.q) {
        // words that are read ("He writes underneath:", capitals after a colon), or a quoted bit inside a sentence ("You sign it under "He took it." and …")
        const inside = !/[.!?…,:;)"'’”]$/.test(rest), caps = /:$/.test(rest) && /[A-Z]{2}/.test(next.t) && !/[a-z]/.test(next.t);
        if (inside || caps || WRITTEN.test(rest)) { tell(`${rest} "${next.t}"`); joined = false; other = false; i++; continue; }
        const lead = BEFORE.exec(rest) ?? BEFORE_NAME.exec(rest);
        if (lead && (lead[3] !== undefined || !lead[1])) {
          const from = lead.index + (/^[.!?…]["'’”]?/.exec(lead[0])?.[0].length ?? 0);
          const who = lead[2], tail = clean(lead[3] ?? ""), intro = clean(lead[1] ?? "").replace(/[,;:]$/, "");
          const head = clean(rest.slice(0, from));
          if (head) { tell(head); joined = false; }
          if (/^(?:then|and|so|now|but|later|finally|next|again)$/i.test(who)) { if (words(head) || words(intro)) other = false; continue; }
          if (/^you$/i.test(who) || (isHim(who, sp) && !theirs(who))) {
            if (!/^you$/i.test(who)) floor = null;
            // "In the corridor he says," → the corridor is worth a caption, "Then he says," is not
            if (words(intro) > 1) { tell(stop(intro)); joined = false; }
            if (words(tail) >= 4) { tell(tailTell(who, tail)); joined = false; }
            yours = /^you$/i.test(who); other = false;
            continue;
          }
          // somebody else: his words stay in the caption
          tell(`${clean(rest.slice(from))} "${next.t}"`);
          other = true; joined = false; i++;
          continue;
        }
        const led = LED.exec(rest);
        // "He opens the door, which he doesn't do, and says," · "Den, passing, says,": the one who began the sentence
        const first = led && (/^(he|she)\b/i.exec(led[1])?.[1] ?? [...(sp.names ?? [])].sort((a, b) => b.length - a.length).find((n) => led[1].toLowerCase().startsWith(n.toLowerCase())));
        if (led && first && isHim(first, sp) && !theirs(first)) {
          floor = null; other = false; joined = false;
          tell(stop(rest.replace(new RegExp(`,?\\s*(?:and then |and |then )?(?:${VERB})\\b[^.!?…"]{0,40}[:,]\\s*$`), "")));
          continue;
        }
        if (led && !/\b(?:he|she|they|you|I|it)$/i.test(led[1]) && !isHim(led[1], sp)) {
          tell(`${rest} "${next.t}"`); other = true; joined = false; i++;
          continue;
        }
      }
      tell(next?.q ? rest.replace(/\s*:$/, ".") : rest); joined = false; other = false;
      continue;
    }
    // a quote: whose?
    const after = bs[i + 1] && !bs[i + 1].q ? AFTER.exec(bs[i + 1].t) : null;
    // ("…," he says · "…?" Den says. — but `"No worries." He asks the left back.` is a thing he does next, not how he said it)
    const bare = !!after && (/^\s*$/.test(after[3] ?? "") || /^\s*,/.test(after[3] ?? ""));
    const lower = !!after && (/^,?\s*[a-z]/.test(bs[i + 1].t) || !!after[2] || /,$/.test(b.t) || bare);
    if (after && lower) {
      const who = after[1] ?? after[2], tail = clean(after[3] ?? "").replace(/^,\s*/, ""), left = clean(bs[i + 1].t.slice(after[0].length));
      if (/^you$/i.test(who)) say("you", stop(b.t), joined && out[out.length - 1]?.kind === "you");
      else if (isHim(who, sp) && !theirs(who)) {
        floor = null;
        const more = bs[i + 2]?.q;
        say("say", more ? b.t : stop(b.t), joined);
        joined = true;
        // how he says it, when it is worth seeing: "He says it to the wall."
        if (words(tail) >= (more ? 6 : 3)) { tell(tailTell(who, tail)); joined = false; }
        else if (tail) out[out.length - 1].how = tail;
      } else { tell(`"${b.t}" ${clean(bs[i + 1].t.slice(0, after[0].length))}`); joined = false; other = !left; }
      bs[i + 1] = { q: false, t: left };
      continue;
    }
    // said by somebody the words above do not know ("says the woman behind the glass"): the quote and who said it stay together
    const far = bs[i + 1] && !bs[i + 1].q && !(after && lower) ? TURNED.exec(bs[i + 1].t) ?? (/[,!?…]$/.test(b.t) ? NAMED.exec(bs[i + 1].t) : null) : null;
    if (far) {
      const left = clean(bs[i + 1].t.slice(far[0].length));
      if (isHim(far[1], sp)) { floor = null; say("say", bs[i + 2]?.q ? b.t : stop(b.t), joined); joined = true; }
      else { tell(`"${b.t}" ${clean(bs[i + 1].t.slice(0, far[0].length))}`); joined = false; other = !left; }
      bs[i + 1] = { q: false, t: left.replace(/^,\s*/, "") };
      continue;
    }
    // a name or a sign in the middle of a sentence: `"TEN OUT OF TEN" goes in the window.`
    const nx = bs[i + 1];
    if (nx && !nx.q && /^[a-z]/.test(nx.t) && !/[.!?…,]$/.test(b.t)) { tell(`"${b.t}" ${nx.t}`); joined = false; i++; continue; }
    if (other || (floor && !yours)) { tell(`"${b.t}"`); joined = false; continue; }
    if (yours) { say("you", stop(b.t), false); yours = false; joined = false; continue; }
    say("say", b.t, joined && out[out.length - 1]?.kind === "say");
    joined = true;
  }
  return out.map((p) => ({ ...p, text: p.kind === "tell" ? p.text : p.text.replace(/,$/, ".") })).filter((p) => /[A-Za-z0-9\u00c0-\u024f…?!]/.test(p.text));
}

/** "…, nodding at you" → "says it nodding at you"; "…, and puts the keys down" → "puts the keys down". */
function saysIt(tail: string): string {
  const t = tail.replace(/^,\s*/, "");
  const m = /^(?:and|then|and then|who)\s+(.*)$/i.exec(t);
  return m ? m[1] : `says it ${t}`;
}

/** The caption for what came after "he says": a new sentence when it has its own doer ("but he rubs your name off"). */
function tailTell(who: string, tail: string): string {
  const own = /^,?\s*(?:(but)|and|then|so)\s+((?:he|she|they|you|it|the|your|his|her)\s.*)$/i.exec(tail);
  if (own) return stop(cap(own[1] ? `but ${own[2]}` : own[2]));
  return stop(cap(clean(`${who} ${saysIt(tail)}`)));
}

/** What you say with an answer: its words in quotes (all of it when it is only speech), or null when it is only
 *  something you do ("Walk off."), and what you do, when it says so. */
export function answerWords(label: string): { said: string | null; does: string | null } {
  const bs = bits(clean(label));
  const q = bs.filter((b) => b.q).map((b) => b.t);
  const n = bs.filter((b) => !b.q).map((b) => b.t).join(" ");
  if (!q.length) return { said: null, does: clean(label) || null };
  return { said: q.map((t, i) => (i < q.length - 1 ? stop(t) : t)).join(" ").replace(/,$/, "."), does: n && !SAYING.test(n) ? clean(n) : null };
}
