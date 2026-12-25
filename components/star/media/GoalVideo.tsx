"use client";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { GoalTrack } from "@/lib/star/goalClip/track";
import { recordedOrStandIn } from "@/lib/star/media/standIn";
import { makeEdit, editDuration, clipFileName, type ClipStyle } from "@/lib/star/goalClip/edit";
import type { ClipCredit } from "@/lib/star/goalClip/render";
import { saveVideo, videoSupported, type EncodedClip } from "@/lib/star/goalClip/encode";
import { makeVideo, keptVideo, posterFor, workerReady, videosOnPage, startLive, warmLive } from "@/lib/star/goalClip/makeVideo";
import { goalVideoKey } from "@/lib/star/goalClip/premake";
import { isColdStyle } from "@/lib/star/goalClip/editCold";
import { useAnimationsLook } from "@/lib/star/animLook";
import { useLeoUpdate, useGoalVideos2d } from "@/lib/star/leoUpdate";
import { withFlat } from "@/lib/star/goalClip/render2d";
import { smoothRecorded } from "@/lib/star/goalClip/smooth";
import { synthTrack, type SynthGoal } from "@/lib/star/goalClip/synth";
import { planAudio, mixAudio } from "@/lib/star/goalClip/audio";
import { useClipSound, setClipSoundOn } from "@/lib/star/goalClip/sound";
import { audioContext } from "@/lib/star/audioOut";
import { FavouriteForClips } from "../FavouriteGoalStar";

/**
 * A REAL GOAL VIDEO IN A POST (Leo, 7 Oct 2026: "it makes it look like theres
 * videos but you cant play them").
 *
 * Shows a still of the goal from this post's camera with a play button; one
 * tap makes the video on the phone (lib/star/goalClip/encode.ts — a few
 * seconds, with a progress ring) and plays it, looping, like a feed does.
 * Save puts the file in the phone's share menu (Save Video on an iPhone) or
 * downloads it.
 *
 * Sound (Leo, 8 Oct 2026): crowd, kick, net and a commentator line, mixed on
 * the phone (lib/star/goalClip/audio.ts) and put inside the file when the
 * browser can, so a saved video has it too. A browser that can make the
 * pictures but not the sound plays the same mix alongside the video. The
 * speaker button mutes every goal video and is remembered on this device.
 *
 * It is drawn from the goal's recording, so every play — and every save — is
 * the same goal, frame for frame. A post whose recording is not on this
 * device shows `fallback` instead: a picture, never a fake play button.
 */

/** Videos made this session, with their playable link, so scrolling back (or
 *  a second post of the same goals) never makes one twice. */
const made = new Map<string, { clip: EncodedClip; url: string }>();
/** Videos being made right now: a second post of the same goals waits for it. */
const making = new Map<string, Promise<EncodedClip | null>>();
/**
 * Videos are made in the background, ONE AT A TIME, as soon as a post comes
 * near the screen (Leo, 8 Oct 2026: "ideally you shouldnt even have to
 * download it to play it in social media, it should just naturally do that
 * and quickly"). By the time you scroll to it, it is usually made and plays
 * by itself, like a real feed. One at a time so a long feed never makes ten
 * at once and slows the phone.
 */
// Your own match's videos go first, always (Leo, 8 Oct 2026: "I never want to
// have to wait for my highlights to load because the highlights of some
// random games are being loaded first"). A priority job jumps every waiting
// ordinary one; ordinary jobs only start when no priority job is waiting.
// Priority 2 = the match highlights and your goals; 1 = other posts of your
// match (recorded goals); 0 = everything else.
type QueuedJob = { run: () => Promise<unknown>; priority: number };
const waiting: QueuedJob[] = [];
let busy = false;
// Posts on the page that are owed a video at a priority, made or not yet
// queued. A job only starts when nothing on the page outranks it: a recorded
// goal still loading from the device must not let another match's made goal
// (ready instantly) slip in first. Played 8 Oct 2026, that is what happened.
const owed = new Map<symbol, number>();
const outranked = (p: number) => Array.from(owed.values()).some(q => q > p);
function owe(p: number): () => void {
  if (p <= 0) return () => {};
  const t = Symbol("owed");
  owed.set(t, p);
  // Never hold the queue for ever if a video cannot be made at all.
  const timer = setTimeout(() => { owed.delete(t); pump(); }, 45_000);
  return () => { clearTimeout(timer); if (owed.delete(t)) pump(); };
}
function pump(): void {
  if (busy || !waiting.length) return;
  let i = 0;
  for (let k = 1; k < waiting.length; k++) if (waiting[k].priority > waiting[i].priority) i = k;
  if (outranked(waiting[i].priority)) return;
  const next = waiting.splice(i, 1)[0];
  busy = true;
  next.run().finally(() => { busy = false; pump(); });
}
function inTurn<T>(job: () => Promise<T>, priority = 0): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    waiting.push({ priority, run: () => job().then(resolve, reject) });
    pump();
  });
}

/** Every goal video on screen. One plays at a time, like a feed. */
const onScreen = new Set<HTMLVideoElement>();

function keep(key: string, clip: EncodedClip): { clip: EncodedClip; url: string } {
  const hit = made.get(key);
  if (hit) return hit;
  const entry = { clip, url: URL.createObjectURL(clip.blob) };
  made.set(key, entry);
  return entry;
}

/**
 * Plays a mix next to a video whose file has no sound, kept in step with it
 * (it restarts from the video's time on play, a seek or the loop). Only one
 * runs at a time, like the videos.
 */
let side: { video: HTMLVideoElement; src: AudioBufferSourceNode; gain: GainNode; startedAt: number; offset: number } | null = null;

function stopSide(video?: HTMLVideoElement): void {
  if (!side || (video && side.video !== video)) return;
  try { side.src.stop(); } catch { /* already stopped */ }
  side = null;
}

function syncSide(video: HTMLVideoElement, buffer: AudioBuffer, audible: boolean): void {
  const c = audioContext();
  if (!c) return;
  if (video.paused) { stopSide(video); return; }
  const want = video.currentTime % Math.max(0.001, buffer.duration);
  if (side && side.video === video) {
    side.gain.gain.value = audible ? 1 : 0;
    const at = side.offset + (c.currentTime - side.startedAt);
    if (Math.abs(at - want) < 0.25) return;
  }
  stopSide();
  if (c.state === "suspended") c.resume().catch(() => { /* needs a tap */ });
  const src = c.createBufferSource();
  src.buffer = buffer;
  const gain = c.createGain();
  gain.gain.value = audible ? 1 : 0;
  src.connect(gain); gain.connect(c.destination);
  src.start(0, want);
  side = { video, src, gain, startedAt: c.currentTime, offset: want };
}

function mmss(s: number): string {
  const t = Math.max(0, Math.round(s));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
}

export interface GoalVideoProps {
  clipIds: string[];
  /** Goals from a match you did not play: made on the phone (goalClip/synth.ts). */
  synth?: SynthGoal[];
  /** Football Twitter: a made goal for each recording, played when this phone lacks it (lib/star/media/standIn.ts). */
  standIn?: SynthGoal[];
  style: ClipStyle;
  /** Which of the poster's cuts (edit.ts makeEdit). */
  variant?: number;
  credit?: ClipCredit;
  /** Read out and used as the share text. */
  title: string;
  /** A small label on the still ("GOAL", "HIGHLIGHTS"). */
  badge?: string;
  /** Drawn when this device has none of the recordings. */
  fallback: React.ReactNode;
  /** Start making (and playing) the video as soon as it is on screen. */
  autoStart?: boolean;
  /** Your own match: made at once, ahead of any other match's videos. */
  /** 2 = highlights / your goals, 1 = your match, 0 = the rest. */
  priority?: number;
  /** Full screen, edge to edge, no buttons (the shop's For You highlights, Harry 12 Oct 2026):
   *  the video covers its box, loops, and only a thin progress line shows it playing. */
  fill?: boolean;
  /** Leo's 24 Oct update "goalVideoNow": play a goal at once, live, while its file is made. */
  live?: boolean;
  /** Better goal videos ("betterVideos"): the post's own TikTok caption lines [hook, reaction, replay]. */
  captions?: string[];
}

type Status = "idle" | "making" | "ready" | "unsupported" | "failed";

export default function GoalVideo({ clipIds, synth, standIn, style, variant = 0, credit, title, badge, fallback, autoStart = false, priority = 0, fill = false, live = false, captions }: GoalVideoProps) {
  const [played, setPlayed] = useState(0);
  const [tracks, setTracks] = useState<GoalTrack[] | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [progress, setProgress] = useState(0);
  const [url, setUrl] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const saveAsked = useRef(false);
  const soundOn = useClipSound();
  // The browser refused to start this video with sound (no tap yet): it plays
  // muted, and the speaker shows muted until it is tapped.
  const [blocked, setBlocked] = useState(false);
  const audible = soundOn && !blocked;
  // Near the screen (start making it) and on it (play it).
  const wrapRef = useRef<HTMLDivElement>(null);
  // FULL SCREEN (Leo, 31 Oct 2026: "add fullscreen button to videos, obvs").
  // The frame moves into a black cover over the whole page (works everywhere,
  // iPhone included); where the browser allows it, the page goes truly full
  // screen too. Esc, the cross, or leaving full screen closes it.
  const [full, setFull] = useState(false);
  const fullRef = useRef<HTMLDivElement>(null);
  // The feed's posts are drawn with content-visibility, which traps a fixed
  // cover inside the post (seen on a phone without page full screen). So
  // while full, the cover itself is lifted to the end of <body>, and put
  // back before React touches it again. Moved, not re-made: the live
  // player's canvas keeps playing.
  useLayoutEffect(() => {
    const el = fullRef.current;
    if (!full || !el) return;
    const home = el.parentNode;
    const next = el.nextSibling;
    document.body.appendChild(el);
    return () => { if (home && home.isConnected) home.insertBefore(el, next && next.parentNode === home ? next : null); else el.remove(); };
  }, [full]);
  useEffect(() => {
    if (!full) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setFull(false); };
    const onFs = () => { if (!document.fullscreenElement) setFull(false); };
    window.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onFs);
    const el = fullRef.current;
    if (el && el.requestFullscreen && !document.fullscreenElement) el.requestFullscreen().catch(() => { /* the cover is enough */ });
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onFs);
      if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
    };
  }, [full]);
  const [near, setNear] = useState(false);
  const [onView, setOnView] = useState(false);
  // Tapped: show how far it has got, and play it the moment it is made.
  const [wanted, setWanted] = useState(false);
  // The men's moves follow Settings → Look → Animations, like the match.
  const moves = useAnimationsLook();
  const synthKey = (synth ?? []).map(g => g.seed).join(",");
  // Hold the queue for this video until it is made (or cannot be).
  const release = useRef<(() => void) | null>(null);
  if (release.current === null && priority > 0) release.current = owe(priority);
  useEffect(() => () => { release.current?.(); }, []);
  // The same name premake.ts uses, so a video made at full time is found here.
  // Leo's update "smoothGoals": a real goal eased like the made-up ones (goalClip/smooth.ts). Off = as before.
  const smooth = useLeoUpdate("smoothGoals");
  // Leo's update "betterVideos": more cameras, TikTok edits, fan phones, reels (goalClip/editBetter.ts). Off = as before.
  const better = useLeoUpdate("betterVideos");
  const capKey = (captions ?? []).join("/");
  // Leo's update "videos2d" with 2D picked: the same video drawn from above (goalClip/render2d.ts). Off = as before.
  const flat = useGoalVideos2d();
  const key = goalVideoKey(style, variant, moves, clipIds, synth, credit?.handle, smooth, better, captions, flat);

  useEffect(() => {
    let live = true;
    const madeTracks = (synth ?? []).map(synthTrack).filter((t): t is GoalTrack => !!t);
    if (!clipIds.length) {
      setTracks(madeTracks);
      return () => { live = false; };
    }
    // Recorded goals and made ones together, in the order they were scored.
    const merge = (rec: GoalTrack[]) => [...rec, ...madeTracks].sort((a, b) => a.meta.minute - b.meta.minute);
    recordedOrStandIn(clipIds, standIn).then(t => { if (live) setTracks(merge(t)); }).catch(() => { if (live) setTracks(merge([])); });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clipIds.join(","), synthKey]);

  // A cold edit's style (switch part "coldEdits", editCold.ts) is only given out with that part on.
  const edit = useMemo(() => (tracks && tracks.length ? withFlat(makeEdit(smooth ? smoothRecorded(tracks) : tracks, style, moves, variant, better || isColdStyle(style) ? { better, captions } : undefined), flat) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tracks, style, moves, variant, smooth, better, capKey, flat]);

  // Can this browser make the video at all? If not, the post is its plain
  // picture (`fallback`): no play button that cannot play.
  const [canPlay, setCanPlay] = useState<boolean | null>(null);
  useEffect(() => {
    if (!edit) return;
    let live = true;
    videoSupported(edit.w, edit.h, edit.fps).then(ok => { if (live) setCanPlay(ok); });
    return () => { live = false; };
  }, [edit]);

  // A video made earlier this session is ready straight away. Its link lives
  // as long as the cache does (the session), so it is never revoked here.
  useEffect(() => {
    const hit = made.get(key);
    if (!hit) return;
    setUrl(hit.url);
    setStatus("ready");
  }, [key]);

  // The still: one frame, drawn in the video worker (makeVideo.ts) and only
  // copied onto this canvas here, so it never holds the feed up.
  useEffect(() => {
    if (!edit || status === "ready") return;
    let live = true;
    void posterFor(key, edit, credit).then(img => {
      const c = canvasRef.current;
      if (!live || !c || !img) return;
      c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height);
    });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [edit, status, key]);

  // Made before on this phone (kept in IndexedDB): ready at once, no queue.
  const [keptChecked, setKeptChecked] = useState(false);
  useEffect(() => {
    if (!edit || made.has(key)) { setKeptChecked(true); return; }
    let live = true;
    setKeptChecked(false);
    void keptVideo(key).then(v => {
      if (!live) return;
      if (v) {
        const entry = keep(key, { ...v, audio: null });
        setUrl(entry.url);
        setStatus("ready");
        // A file without its own sound plays the mix alongside it.
        if (!v.hasAudio) void mixAudio(planAudio(edit, undefined, credit)).then(a => { entry.clip.audio = a; }).catch(() => { /* silent */ });
      }
      setKeptChecked(true);
    });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [edit, key]);

  const start = async (quiet = false) => {
    if (!quiet) setWanted(true);
    if (!edit || status === "making" || status === "ready") return;
    if (canPlay === false) { setStatus("unsupported"); return; }
    // Made already for another post of the same goals: no second wait.
    const hit = made.get(key);
    if (hit) { setUrl(hit.url); setStatus("ready"); return; }
    setStatus("making");
    setProgress(0);
    try {
      let job = making.get(key);
      if (!job) {
        const e = edit;
        // Made in the worker when the phone allows (makeVideo.ts); kept once made.
        const make = () => mixAudio(planAudio(e, undefined, credit))
          .catch(() => null)
          .then(audio => makeVideo(key, e, { credit, onProgress: setProgress, audio }));
        // A tap skips the queue; a post merely near the screen waits its turn.
        job = quiet ? inTurn(make, priority) : make();
        making.set(key, job);
        job.then(() => making.delete(key), () => making.delete(key));
      }
      const out = await job;
      if (!out) { setStatus("unsupported"); return; }
      setUrl(keep(key, out).url);
      setStatus("ready");
      // Saving needs a fresh tap once the file exists (a phone's share menu
      // only opens straight from a tap).
      if (saveAsked.current) { saveAsked.current = false; setNote("Ready — tap Save video."); }
    } catch {
      setStatus("failed");
    }
  };

  // ── THE LIVE PLAYER (Leo, 24 Oct 2026: "I don't EVER wanna wait more than
  // a few seconds … for MY GOALS OR TEAM HIGHLIGHTS"). Tapped before the file
  // is made: the goal plays at once, drawn live from the recording in the
  // player worker (makeVideo.ts startLive), with its sound; the moment the
  // file is made it takes over from the same second.
  const [liveState, setLiveState] = useState<"off" | "starting" | "playing">("off");
  /** The post's video has played to its end and waits for "Watch again". */
  const [ended, setEnded] = useState(false);
  const [liveGen, setLiveGen] = useState(0);
  const liveCanvasRef = useRef<HTMLCanvasElement>(null);
  const liveStop = useRef<(() => void) | null>(null);
  const liveT = useRef(0);
  const liveSound = useRef<{ src: AudioBufferSourceNode; gain: GainNode } | null>(null);
  const seekTo = useRef<number | null>(null);
  const stopLiveNow = () => {
    liveStop.current?.(); liveStop.current = null;
    if (liveSound.current) { try { liveSound.current.src.stop(); } catch { /* done */ } liveSound.current = null; }
  };
  // One live session at a time; it ends only when it is no longer wanted
  // (scrolled away, the file is ready, unmounted), never because a check
  // finished meanwhile (that cancelled it half-started: 9 s on a slow phone).
  const liveSession = useRef(0);
  useEffect(() => {
    // Playing live needs only the player worker, not the file encoder (canPlay).
    const want = live && wanted && !fill && status !== "ready" && !!edit && canPlay !== false && onView && !ended;
    if (!want) {
      if (liveState !== "off") {
        liveSession.current++;
        stopLiveNow();
        if (status === "ready") seekTo.current = liveT.current;
        setLiveState("off");
        setLiveGen(g => g + 1);
      }
      return;
    }
    if (liveState !== "off" || !liveCanvasRef.current || !edit) return;
    const session = ++liveSession.current;
    const current = () => liveSession.current === session;
    setLiveState("starting");
    const startedAt = performance.now();
    const e = edit;
    void startLive(liveCanvasRef.current, e, credit, () => {
      if (!current()) return;
      setLiveState("playing");
      // Its sound, from the same second (mixed on the page, played alongside).
      void mixAudio(planAudio(e, undefined, credit)).then(buf => {
        const c = audioContext();
        if (!buf || !c || !current() || !liveStop.current) return;
        if (c.state === "suspended") c.resume().catch(() => { /* needs a tap */ });
        const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
        const gain = c.createGain(); gain.gain.value = audible ? 1 : 0;
        src.connect(gain); gain.connect(c.destination);
        src.start(0, ((performance.now() - startedAt) / 1000) % Math.max(0.01, buf.duration));
        liveSound.current = { src, gain };
      }).catch(() => { /* silent */ });
    }, t => {
      if (!current()) return;
      // The live player loops: the clock going back means it played once.
      if (t < liveT.current - 0.5) { liveT.current = 0; setEnded(true); return; }
      liveT.current = t;
    }).then(stop => {
      if (!current()) { stop?.(); return; }
      if (!stop) { setLiveState("off"); return; }
      liveStop.current = stop;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wanted, status, edit, canPlay, onView, liveGen, live, ended]);
  useEffect(() => { if (liveSound.current) liveSound.current.gain.gain.value = audible ? 1 : 0; }, [audible]);
  // Your goals, your match's highlights and a replay you opened: the live
  // player is readied for them as soon as they are on the page.
  useEffect(() => {
    if (live && edit && canPlay && !fill && (priority > 0 || autoStart) && status !== "ready") warmLive(key, edit, credit);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [edit, canPlay, key, live]);
  useEffect(() => () => { liveSession.current++; stopLiveNow(); }, []);

  useEffect(() => {
    // Opened to watch (a replay): wanted at once, so the live player starts
    // without waiting for the file encoder's check.
    if (autoStart && !fill) setWanted(true);
    if (autoStart && edit && canPlay && status === "idle") void start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStart, edit, canPlay]);

  // Watch where the post is: within a screen or so → make it; mostly on
  // screen → play it; off screen → pause it.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof IntersectionObserver === "undefined") { setNear(true); setOnView(true); return; }
    const nearObs = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) setNear(true); }, { rootMargin: "700px 0px" });
    const viewObs = new IntersectionObserver(es => { for (const e of es) setOnView(e.intersectionRatio >= 0.55); }, { threshold: [0, 0.55, 1] });
    nearObs.observe(el);
    viewObs.observe(el);
    return () => { nearObs.disconnect(); viewObs.disconnect(); };
  }, [edit, canPlay]);

  // Made in the worker: start as soon as the post is drawn (the feed only
  // draws posts near the screen, FeedWindow.tsx). Made on the page (no
  // worker): only once it is on screen, so scrolling past never makes one.
  const [offPage, setOffPage] = useState<boolean | null>(null);
  useEffect(() => { let live = true; void workerReady().then(ok => { if (live) setOffPage(ok && !videosOnPage()); }); return () => { live = false; }; }, []);
  useEffect(() => {
    if (!keptChecked || offPage === null) return;
    const go = offPage ? true : (onView || (priority > 0 && near));
    if (go && edit && canPlay && status === "idle") void start(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [near, onView, priority, edit, canPlay, status, keptChecked, offPage]);

  useEffect(() => {
    // Its own job is queued (inTurn) or done: stop holding the others back.
    if (status === "making" || status === "ready" || status === "failed" || status === "unsupported" || canPlay === false || (tracks && !tracks.length)) {
      // Once queued, the queue's own order keeps it ahead of lower ones.
      release.current?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, canPlay, tracks]);

  const clip = made.get(key)?.clip ?? null;

  useEffect(() => {
    const v = videoRef.current;
    if (status !== "ready" || !v) return;
    // In the feed a video plays only once you press play (Mikey, 13 Oct
    // 2026: "they should only start when I press play"); it is still made in
    // the background so it starts at once. The full-screen viewer (fill)
    // plays what is on screen. Scrolled away, it pauses.
    const go = fill ? (onView || wanted || autoStart) : ((wanted && onView) || autoStart);
    if (!go) { if (!v.paused) v.pause(); return; }
    // Played to the end: scrolled back to, it waits under "Watch again".
    if (!fill && v.ended) return;
    v.muted = !(clip?.hasAudio && soundOn && !blocked);
    v.play().catch(() => {
      // Sound before a tap is not allowed here: play muted, show it muted.
      if (!v.muted) { setBlocked(true); v.muted = true; v.play().catch(() => { /* the tap does */ }); }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, url, onView, wanted]);

  // The speaker: the file's own sound, or the mix played alongside it.
  useEffect(() => {
    const v = videoRef.current;
    if (!v || status !== "ready" || !clip) return;
    if (clip.hasAudio) { v.muted = !audible; return; }
    if (!clip.audio) return;
    const buf = clip.audio;
    const tick = () => syncSide(v, buf, audible);
    tick();
    const evs = ["play", "pause", "seeked", "timeupdate", "ended"] as const;
    evs.forEach(n => v.addEventListener(n, tick));
    return () => { evs.forEach(n => v.removeEventListener(n, tick)); stopSide(v); };
  }, [status, clip, audible]);

  const toggleSound = () => {
    const v = videoRef.current;
    if (blocked) {
      // The tap itself unlocks sound: turn it on, whatever the setting said.
      setBlocked(false);
      setClipSoundOn(true);
      if (v && clip?.hasAudio) { v.muted = false; void v.play().catch(() => { /* still blocked */ }); }
      audioContext()?.resume().catch(() => { /* still blocked */ });
      return;
    }
    const next = !soundOn;
    setClipSoundOn(next);
    if (next) audioContext()?.resume().catch(() => { /* still blocked */ });
    if (v && clip?.hasAudio) v.muted = !next;
  };

  // Known to the feed while it is on screen, so starting this one pauses the rest.
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    onScreen.add(v);
    return () => { onScreen.delete(v); };
  }, [status, url]);

  if (tracks === null) {
    return <div className="aspect-video w-full animate-pulse rounded-xl border border-white/10 bg-white/5" />;
  }
  if (!edit || canPlay === false) return <>{fallback}</>;

  const tall = style === "fan" || style === "tiktok";
  const dur = editDuration(edit);
  const save = async () => {
    const hit = made.get(key);
    if (!hit) { saveAsked.current = true; setNote("Making the video first…"); void start(); return; }
    const r = await saveVideo(hit.clip, clipFileName(edit.tracks, hit.clip.ext, edit.style), title);
    setNote(r === "shared" ? "Sent to your share menu." : r === "downloaded" ? "Saved to your downloads." : null);
  };

  if (fill) {
    return (
      <div ref={wrapRef} className="relative h-full w-full overflow-hidden bg-black" data-goal-video data-goal-video-fill data-clip-style={style} data-goal-video-status={status}>
        {status === "ready" && url ? (
          <video ref={videoRef} src={url} className="absolute inset-0 h-full w-full object-cover" playsInline muted loop
            onTimeUpdate={(ev) => { const v = ev.currentTarget; setPlayed(v.duration ? v.currentTime / v.duration : 0); }}
            onPlay={(ev) => { const me = ev.currentTarget; onScreen.forEach(v => { if (v !== me && !v.paused) v.pause(); }); }}
            onPause={(ev) => stopSide(ev.currentTarget)}
            data-goal-video-playing />
        ) : (
          <canvas ref={canvasRef} width={edit.w} height={edit.h} className="absolute inset-0 h-full w-full" style={{ objectFit: "cover" }} />
        )}
        {status === "making" && (
          <div className="absolute inset-x-0 top-1/2 grid -translate-y-1/2 place-items-center">
            <div className="h-1 w-24 overflow-hidden rounded-full bg-white/25"><div className="h-full bg-white" style={{ width: `${Math.round(progress * 100)}%` }} /></div>
          </div>
        )}
        {/* the thin progress line along the bottom, like TikTok's */}
        <div className="absolute inset-x-0 bottom-0 h-[3px] bg-white/25" data-goal-video-progress>
          <div className="h-full bg-white" style={{ width: `${Math.round(played * 1000) / 10}%`, transition: played > 0.02 ? "width .26s linear" : "none" }} />
        </div>
      </div>
    );
  }

  return (
    <div ref={wrapRef} className={tall ? "w-[64%] max-w-[260px]" : "w-full"} data-goal-video data-clip-style={style} data-goal-video-status={status}>
      {/* A placeholder keeps the post's height while the frame is full screen. */}
      {full && <div className="rounded-xl bg-black" style={{ aspectRatio: `${edit.w} / ${edit.h}` }} />}
      <div ref={fullRef} className={full ? "fixed inset-0 z-[300] flex items-center justify-center bg-black" : "contents"} data-goal-video-full={full ? "on" : "off"}>
      <div
        className={full ? "relative overflow-hidden bg-black" : "relative overflow-hidden rounded-xl border border-white/15 bg-black"}
        style={full
          ? { aspectRatio: `${edit.w} / ${edit.h}`, width: `min(100vw, calc(100dvh * ${edit.w} / ${edit.h}))` }
          : { aspectRatio: `${edit.w} / ${edit.h}` }}
      >
        {status === "ready" && url ? (
          <video
            ref={videoRef}
            src={url}
            className="block h-full w-full"
            playsInline
            muted
            onEnded={() => setEnded(true)}
            onLoadedMetadata={(ev) => { if (seekTo.current !== null) { ev.currentTarget.currentTime = seekTo.current; seekTo.current = null; } }}
            onClick={() => { const v = videoRef.current; if (v) { if (v.paused) { setWanted(true); void v.play(); } else v.pause(); } }}
            onPlay={(ev) => { const me = ev.currentTarget; onScreen.forEach(v => { if (v !== me && !v.paused) v.pause(); }); }}
            onPause={(ev) => stopSide(ev.currentTarget)}
            data-goal-video-playing
          />
        ) : null}
        {/* Plays once, then waits (Mikey's phone test, 17 Nov 2026: "the video
            should stop once it's finished and then you can say again"). */}
        {ended && !fill && (
          <button
            onClick={() => { const v = videoRef.current; setEnded(false); if (status === "ready" && v) { v.currentTime = 0; void v.play(); } }}
            className="absolute inset-0 z-10 grid place-items-center bg-black/35"
            aria-label="Watch again"
            data-goal-video-again
          >
            <span className="flex items-center gap-2 rounded-full bg-black/65 px-4 py-2.5 text-[14px] font-black text-white ring-2 ring-white/80">↻ Watch again</span>
          </button>
        )}
        {status === "ready" && url && !wanted && !autoStart && (
          <button
            onClick={() => setWanted(true)}
            className="absolute inset-0 grid place-items-center bg-black/25"
            aria-label="Play the goal"
            data-goal-video-press-play
          >
            <span className="grid h-14 w-14 place-items-center rounded-full bg-black/60 ring-2 ring-white/80 text-[22px] text-white">▶</span>
          </button>
        )}
        {status === "ready" && url ? null : (
          <>
            <canvas ref={canvasRef} width={edit.w} height={edit.h} className="block h-full w-full" />
            {/* The live player draws here (in its worker) until the file is made. */}
            <canvas
              key={liveGen}
              ref={liveCanvasRef}
              width={edit.w}
              height={edit.h}
              className="absolute inset-0 h-full w-full"
              style={{ visibility: liveState === "playing" ? "visible" : "hidden" }}
              data-goal-video-live={liveState}
            />
            {liveState === "playing" ? null : <>
            {badge && (
              <div className="absolute right-2 top-2 rounded bg-red-600 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-white">
                {badge}
              </div>
            )}
            <button
              onClick={() => void start()}
              disabled={status === "making" && wanted}
              className="absolute inset-0 grid place-items-center"
              aria-label={status === "making" ? "Making the video" : "Play the goal"}
              data-goal-video-play
            >
              {status === "making" && wanted ? (
                <div className="grid place-items-center rounded-full bg-black/55 p-2">
                  <svg width="44" height="44" viewBox="0 0 44 44" aria-hidden>
                    <circle cx="22" cy="22" r="18" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="4" />
                    <circle
                      cx="22" cy="22" r="18" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round"
                      strokeDasharray={`${Math.max(2, progress * 113)} 113`} transform="rotate(-90 22 22)"
                    />
                  </svg>
                  <div className="mt-0.5 text-[10px] font-black uppercase tracking-wider text-white">{Math.round(progress * 100)}%</div>
                </div>
              ) : (
                <div className="grid h-12 w-12 place-items-center rounded-full bg-black/55 ring-2 ring-white/80">
                  <div className="ml-1 h-0 w-0 border-y-[9px] border-l-[14px] border-y-transparent border-l-white" />
                </div>
              )}
            </button>
            </>}
          </>
        )}
      </div>
      {full && (
        <div className="absolute right-3 top-3 flex items-center gap-2" style={{ top: "max(12px, env(safe-area-inset-top))" }}>
          {status === "ready" && clip && (clip.hasAudio || clip.audio) && (
            <button onClick={toggleSound} className="grid h-10 w-10 place-items-center rounded-full bg-white/15 text-white" aria-label={audible ? "Mute" : "Sound on"}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />
                {audible ? <><path d="M16 9a4 4 0 0 1 0 6" /><path d="M18.5 6.5a7.5 7.5 0 0 1 0 11" /></> : <><path d="m16.5 9.5 5 5" /><path d="m21.5 9.5-5 5" /></>}
              </svg>
            </button>
          )}
          <button onClick={() => setFull(false)} className="grid h-10 w-10 place-items-center rounded-full bg-white/15 text-[18px] font-black text-white" aria-label="Close full screen" data-goal-video-full-close>✕</button>
        </div>
      )}
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] font-bold text-white/80">
        {status === "ready" && clip && (clip.hasAudio || clip.audio) && (
          <button
            onClick={toggleSound}
            className="relative grid h-7 w-7 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
            aria-label={audible ? "Mute" : "Sound on"}
            data-goal-video-sound={audible ? "on" : "off"}
          >
            <span aria-hidden className="absolute -inset-1.5" />
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />
              {audible ? (
                <><path d="M16 9a4 4 0 0 1 0 6" /><path d="M18.5 6.5a7.5 7.5 0 0 1 0 11" /></>
              ) : (
                <><path d="m16.5 9.5 5 5" /><path d="m21.5 9.5-5 5" /></>
              )}
            </svg>
          </button>
        )}
        <button
          onClick={() => { setFull(true); if (status === "ready") setWanted(true); else if (!wanted) void start(); }}
          className="relative grid h-7 w-7 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
          aria-label="Full screen"
          data-goal-video-fullscreen
        >
          <span aria-hidden className="absolute -inset-1.5" />
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M4 9V4h5" /><path d="M20 9V4h-5" /><path d="M4 15v5h5" /><path d="M20 15v5h-5" />
          </svg>
        </button>
        <button onClick={save} className="flex items-center gap-1 whitespace-nowrap hover:text-white" data-goal-video-save>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M12 3v12" /><path d="m7 10 5 5 5-5" /><path d="M5 21h14" />
          </svg>
          Save video
        </button>
        <FavouriteForClips clipIds={clipIds} />
        {status === "unsupported" && <span className="text-amber-200">This browser can&apos;t make videos.</span>}
        {status === "failed" && <span className="text-amber-200">The video could not be made.</span>}
        {note && status !== "unsupported" && status !== "failed" && <span className="text-emerald-300">{note}</span>}
        <span className="ml-auto tabular-nums text-white/60">{mmss(dur)}</span>
      </div>
    </div>
  );
}
