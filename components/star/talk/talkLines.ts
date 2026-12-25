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
export interface Speaker { names?: string[]; she?: boolean }

const VERB = "says|said|asks|asked|shouts|shouted|goes|whispers|mutters|tells you|adds|calls|yells|repeats|offers|replies|answers|admits|reads|begins|starts|laughs|sighs|grins|calls out|says to you|says again|say|ask|whisper|mutter|shout|reply|answer|tell (?:him|her|them)";
const SAYING = new RegExp(`\\b(?:${VERB})\\b`, "i");
// (a name is known by its capital, so these are read with their capitals: "Then he says" is not a man called "Then he")
const WHO = "(?:[Hh]e|[Ss]he|[Tt]hey|[Yy]ou|I|[A-Z][\\w'’-]+(?: [A-Z][\\w'’-]+)?|(?:[Tt]he|[Yy]our|[Hh]is|[Hh]er|[Tt]heir|[Aa]|[Aa]nother|[Oo]ne of the) [\\w'’-]+(?: [\\w'’-]+)?)";
/** `he says, nodding at you.` · `says Den.` at the start of what follows a quote. */
const AFTER = new RegExp(`^,?\\s*(?:(${WHO})\\s+(?:${VERB})|(?:says|asks|goes)\\s+(${WHO}))\\b([^.!?…]*)([.!?…]*)\\s*`);
/** `Den says, "` · `The physio: "` just before a quote. */
const BEFORE = new RegExp(`(?:^|[.!?…]["'’”]?\\s+)([^.!?…"]{0,70}\\s)??(${WHO})(?:\\s+(?:${VERB})\\b([^.!?…"]*))?[:,]\\s*$`);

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
  const w = who.trim().toLowerCase();
  if (w === "he") return sp.she !== true;
  if (w === "she") return sp.she !== false;
  if (w === "they") return true;
  return (sp.names ?? []).some((n) => { const m = n.toLowerCase(); return !!m && (m === w || m.split(" ").includes(w) || w.split(" ").includes(m)); });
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
  for (let i = 0; i < bs.length; i++) {
    const b = bs[i];
    if (!b.q) {
      // what follows a quote may only say who said it
      const next = bs[i + 1], rest = b.t;
      if (!rest) continue;
      if (next?.q) {
        // words that are read ("He writes underneath:", capitals after a colon), or a quoted bit inside a sentence ("You sign it under "He took it." and …")
        const inside = !/[.!?…,:;)"'’”]$/.test(rest), caps = /:$/.test(rest) && /[A-Z]{2}/.test(next.t) && !/[a-z]/.test(next.t);
        if (inside || caps || WRITTEN.test(rest)) { tell(`${rest} "${next.t}"`); joined = false; other = false; i++; continue; }
        const lead = BEFORE.exec(rest);
        if (lead && (lead[3] !== undefined || (/:\s*$/.test(rest) && !lead[1]))) {
          const from = lead.index + (/^[.!?…]["'’”]?/.exec(lead[0])?.[0].length ?? 0);
          const who = lead[2], tail = clean(lead[3] ?? ""), intro = clean(lead[1] ?? "").replace(/[,;:]$/, "");
          const head = clean(rest.slice(0, from));
          if (head) { tell(head); joined = false; }
          if (/^(?:then|and|so|now|but|later|finally|next|again)$/i.test(who)) { if (words(head) || words(intro)) other = false; continue; }
          if (/^you$/i.test(who) || isHim(who, sp)) {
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
      else if (isHim(who, sp)) {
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
    // a name or a sign in the middle of a sentence: `"TEN OUT OF TEN" goes in the window.`
    const nx = bs[i + 1];
    if (nx && !nx.q && /^[a-z]/.test(nx.t) && !/[.!?…,]$/.test(b.t)) { tell(`"${b.t}" ${nx.t}`); joined = false; i++; continue; }
    if (other) { tell(`"${b.t}"`); joined = false; continue; }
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
