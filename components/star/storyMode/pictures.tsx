"use client";
/**
 * THE STORY'S PICTURES: the cover, one a chapter, one an ending; and the plain light of a place, for the moment before
 * a picture is there and for a phone that cannot run 3D. Every picture is a still of the story's own 3D
 * (scripts/story-mode/places.mjs), public/star/story/*.webp.
 */
import { useEffect, useRef, useState } from "react";
import stills from "@/lib/star/storyMode/stills.json";
import type { StoryMood, StoryPlace } from "@/lib/star/storyMode/types";

/** The stills there are: place- is the score card's, wide- is what the place's scenes open on, for the wait before one (a name that is not here shows the plain light only). */
const HAVE = new Set<string>(stills);
/** The cover, the chapters and the endings are the places themselves. (Chapter 5 is Dad's van: until it is there, the car park it stands in.) */
const SAME: Record<string, string> = {
  cover: "wide-rec-rain", ch1: "place-rec-rain", ch2: "wide-training-ground-overcast", ch3: "wide-cage-night", ch4: "wide-tunnel-floodlit",
  ch5: "wide-car-park-night", ch6: "wide-rec-golden", ch7: "wide-office-indoor-warm", ch8: "wide-pitch-day",
  "end-each": "place-pitch-golden", "end-pair": "wide-rec-golden", "end-other": "wide-pitch-golden", "end-both": "wide-carwash-day", "end-telly": "wide-carwash-golden",
};
/** A place has two: upright, and for a wide screen (-w). */
const wide = () => typeof window !== "undefined" && window.innerWidth >= window.innerHeight;
export const pic = (word: string): string | null => { const name = SAME[word] ?? word; return HAVE.has(name) ? `/star/story/${name}${/^(place|wide)-/.test(name) && wide() ? "-w" : ""}.webp` : null; };
/** Fetched and ready to draw, before it is needed. */
export function fetchPicture(name: string) { const src = pic(name); if (!src || typeof Image === "undefined") return; const im = new Image(); im.src = src; void im.decode?.().catch(() => {}); kept.set(name, im); }
const kept = new Map<string, HTMLImageElement>();

/** The light of each mood, top to bottom: sky, far away, ground. */
const LIGHT: Record<StoryMood, string> = {
  rain: "linear-gradient(180deg, #56626b 0%, #7a868b 34%, #46544a 52%, #2b372c 100%)",
  overcast: "linear-gradient(180deg, #8b97a0 0%, #b3bab9 38%, #59655a 54%, #38443a 100%)",
  dawn: "linear-gradient(180deg, #34435f 0%, #8a7f8d 26%, #e3a877 44%, #4a4f55 56%, #23282f 100%)",
  day: "linear-gradient(180deg, #6fa7d6 0%, #cfe0e6 42%, #5c8a4e 54%, #355e33 100%)",
  golden: "linear-gradient(180deg, #7f97b3 0%, #f0c27f 36%, #f6dca0 46%, #78823f 56%, #3f4d27 100%)",
  night: "linear-gradient(180deg, #070c1a 0%, #14203a 40%, #1c2436 54%, #0a0d14 100%)",
  floodlit: "linear-gradient(180deg, #0a1020 0%, #32465e 36%, #2f5a35 54%, #17331d 100%)",
  "indoor-warm": "linear-gradient(180deg, #54402b 0%, #a9834f 42%, #6d4f32 62%, #2c1f15 100%)",
  "indoor-cool": "linear-gradient(180deg, #4b5a63 0%, #93a1a5 40%, #5b676b 62%, #262d31 100%)",
};
export const lightOf = (mood: StoryMood): string => LIGHT[mood] ?? LIGHT.overcast;

/** A still over its plain light: dark until it has decoded, never half drawn. */
/** `now`: it is a cut, there from the first frame, never faded in. */
export function Picture({ name, mood = "overcast", position, now }: { name: string; mood?: StoryMood; position?: string; now?: boolean }) {
  const src = pic(name);
  const [ready, setReady] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let on = true;
    const done = () => { if (on) setReady(true); };
    const show = () => { (el.decode ? el.decode() : Promise.resolve()).then(done, done); };
    if (el.complete && el.naturalWidth) show(); else el.onload = show;
    return () => { on = false; };
  }, [src]);
  return (
    <div className="sty-fill" style={{ background: lightOf(mood) }} aria-hidden>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src && <img ref={ref} src={src} alt="" decoding="async" draggable={false} className="sty-pic" onError={(e) => { e.currentTarget.hidden = true; }} data-ready={ready || now ? "" : undefined} data-now={now ? "" : undefined} style={position ? { objectPosition: position } : undefined} />}
    </div>
  );
}

/** Each chapter's place and light, for its picture. */
export const CHAPTER_MOOD: Record<number, { place: StoryPlace; mood: StoryMood }> = {
  1: { place: "rec", mood: "rain" }, 2: { place: "training-ground", mood: "overcast" }, 3: { place: "cage", mood: "night" }, 4: { place: "tunnel", mood: "floodlit" },
  5: { place: "van", mood: "rain" }, 6: { place: "rec", mood: "golden" }, 7: { place: "office", mood: "indoor-warm" }, 8: { place: "pitch", mood: "day" },
};
/** The five endings: the name, the hint while nobody has seen it, and its light. */
export const ENDINGS: { id: string; name: string; hint: string; mood: StoryMood }[] = [
  { id: "each", name: "Half each", hint: "Who's his nine?", mood: "golden" },
  { id: "pair", name: "The pair of you", hint: "Room for two, if he trusts you.", mood: "golden" },
  { id: "other", name: "The other end", hint: "He asked what you'd do.", mood: "golden" },
  { id: "both", name: "Both halves", hint: "Keep it.", mood: "day" },
  { id: "telly", name: "On the telly", hint: "Sign it. Then change your mind.", mood: "golden" },
];
