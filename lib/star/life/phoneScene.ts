/**
 * WHICH PHONE SCENE A STORY BEAT IS (job P, Harry 28 Nov 2026: "Why is the phone stuff a screen? It
 * should be clear messages on the 3D phone, or him taking a phone call with a transcript on screen /
 * FaceTime. Also the 3D phone needs to be bigger to read, especially on messages.")
 *
 * Every phone beat plays on the 3D phone in your hand (components/star/life/StoryPhone.tsx), in the 3D
 * place you are in. This file only decides WHICH phone scene a beat is, from the beat's own words and
 * tags (nothing in a story changes):
 *  - "text":  the messages app; his lines arrive as bubbles, your replies are bubbles you tap;
 *  - "call":  it rings, you answer, the phone goes to your ear, the talk shows as a transcript;
 *  - "video": a FaceTime: his live 3D picture on the phone's screen (places.ts isVideoCall);
 *  - "feed":  a post on the feed app, found while scrolling;
 *  - "radio": the radio app, already playing (a phone-in, the radio in the car);
 *  - null:    not a phone beat (a talk in person, a letter, a parcel): the 3D place shows it.
 * tests/star/lifePhone.mts fails if any phone beat would fall back to a flat card.
 */
import { isVideoCall } from "./places";

export type PhoneScene = "text" | "call" | "video" | "feed" | "radio";

/** The bits of a beat this reads (an ArcBeat's event, or a live one). */
export interface PhoneBeatWords {
  template: string;
  /** The beat's stage word (job H): "3d" | "phone" | "screen". */
  stage?: string;
  place: string;
  setup: string[];
  /** The first thing said (the talk's first node), if it has a talk. */
  firstSay?: string[];
  /** The speaker's role (dad, agent, …): a video call is only from someone close. */
  role?: string;
}

const RADIO = /\bradio\b|phone-in/i;
const CALL = /\brings?\b|\bringing\b|\brung\b|on the phone|on speaker|phone goes|your phone goes|calls you|\byou ring\b|a deep voice|line three/i;
const FEED = /\bpost(s|ed)?\b|\bfeed\b|website|online|screenshot|fan account|going round|trending|\bliked\b|\bclip\b|everywhere|on every phone|photo of you/i;
const TEXT = /\btext(s|ed)?\b|\bmessages?\b|group chat|voice note|whatsapp|sent (you )?a photo|sends? (you )?(a|three) photos?|photo comes|a photo from/i;

/** Beats tagged "phone" that are really in person or on paper (read by eye, 28 Nov 2026): the 3D place
 *  shows these, not the phone. Each is a letter, a parcel, a note, or someone in the room with you. */
const NOT_PHONE = new Set<string>([
  // someone in the room with you, a paper on a desk
  "nit-1-photo", "lik-1-like", "gch-1", "fbk-2-tuesday", "fld-1-water", "job-3", "snr-2-later", "sst-2-later",
  // the radio clip leads to a talk in the lounge; a letter at reception
  "com-1-lounge", "stw-2-letter",
  // post through the door: postcards, letters, cards
  "cg-2-postcard", "cg-3-shoebox", "wr-4-letter", "whp-2-christening", "sw-3-till",
]);

/** Beats whose words fool the rules above, put right by hand (id → scene). */
const BY_HAND: Record<string, PhoneScene> = {
  "oop-3-radio": "radio", // the gaffer's phone-in: you listen
  "wnd-1-call": "call", // a number you don't know (the national team office): not a FaceTime
  "sno-4-retires": "text", // your agent forwards the scout's note
};

/** The phone scene for a beat, or null when it is not a phone beat. `id` is the beat's id. */
export function phoneSceneFor(w: PhoneBeatWords, id = ""): PhoneScene | null {
  if (BY_HAND[id]) return BY_HAND[id];
  if (NOT_PHONE.has(id)) return null;
  const setup = w.setup.join(" ");
  const said = (w.firstSay ?? []).join(" ");
  const words = `${setup} ${said}`;
  if (w.template === "phone-call") {
    if (RADIO.test(words) && !/\brings? (you|me)\b/i.test(setup)) return "radio";
    return isVideoCall("phone-call", w.place, w.role ?? "", setup) ? "video" : "call";
  }
  if (w.template === "feed-post") return "feed";
  if (w.template === "text-thread") {
    // a "text-thread" that is a letter, a parcel or a note through the door, with no phone in it
    if (!TEXT.test(words) && !CALL.test(words) && !FEED.test(words) && /\bletter\b|\bparcel\b|\bnote\b|\benvelope\b|\bpostcard\b/i.test(setup)) return null;
    return "text";
  }
  if (w.stage !== "phone") return null;
  // a talk-scene the stage tags put on the phone: which phone, from its words; none = in person
  if (RADIO.test(setup) && !CALL.test(setup)) return "radio";
  if (CALL.test(setup)) return "call";
  if (TEXT.test(setup)) return "text";
  if (FEED.test(setup)) return "feed";
  if (CALL.test(said)) return "call";
  return null;
}

/** For a live beat: its event and (for a talk) the node being said. */
export function phoneSceneOfEvent(e: { id?: string; template: string; place: string; setup: string[]; talk?: { start: string; nodes: Record<string, { say?: string[] }> } }, stage: string | undefined, role: string, beatId: string): PhoneScene | null {
  const first = e.talk ? e.talk.nodes[e.talk.start]?.say : undefined;
  return phoneSceneFor({ template: e.template, stage, place: e.place, setup: e.setup, firstSay: first, role }, beatId);
}

// ── The words, as messages ──

export interface PhoneMsg { who: "them" | "you" | "sys"; text: string; key: string }

/** A beat's lines as the phone shows them: each quote is one of their messages; the words around it
 *  (the scene: "A text from Priya. Then another.") are small grey lines in the thread. A bare name
 *  before a quote ("Priya:") is dropped: the name is the thread's. Nothing else is changed. */
export function toMessages(lines: string[], key: string): PhoneMsg[] {
  const out: PhoneMsg[] = [];
  lines.forEach((line, i) => {
    const parts = line.split(/("[^"]+"|“[^”]+”)/g).map((s) => s.trim()).filter(Boolean);
    parts.forEach((p, j) => {
      const k = `${key}.${i}.${j}`;
      if (/^["“]/.test(p) && /["”]$/.test(p) && p.length > 2) { out.push({ who: "them", text: p.slice(1, -1).trim(), key: k }); return; }
      const t = p.replace(/[:,]\s*$/, "").trim();
      if (!t || /^[A-Z][\w'.-]*$/.test(t)) return;
      out.push({ who: "sys", text: t, key: k });
    });
  });
  return out;
}

/** Your reply as a message: a quoted line is a bubble you send; anything else ("Laugh.") is what you do. */
export function yourMessage(label: string, key: string): PhoneMsg {
  const m = label.trim().match(/^["“]([\s\S]*)["”]$/);
  return m ? { who: "you", text: m[1].trim(), key } : { who: "sys", text: label.trim(), key };
}

/** What the phone's top bar says for each scene. */
export const PHONE_APP: Record<PhoneScene, string> = { text: "Messages", call: "Phone", video: "Video call", feed: "Feed", radio: "Radio" };
