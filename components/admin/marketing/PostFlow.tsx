"use client";
/**
 * Marketing → Post (Mikey, 29 Nov 2026): the guided way to post a video, built like Mikey's Brain page: pick the video
 * from cards, check the words for each app, choose where it goes, when, send, then watch every account go live.
 * Same system underneath as Publish (the queue publish_posts, the 5-minute timer); the words come from the Library.
 *   1 Video   2 Words   3 Where   4 When   5 Send   6 Live
 * Facebook can be left to you (a personal profile cannot be posted to by an app) and TikTok is copy-only.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { sizeLabel } from "@/lib/marketing/uploadClient";
import type { MediaItem } from "@/lib/marketing/r2";
import { APP_NAMES, TAG_ADVICE, WORD_APPS, fileLabel, fullCaption, hashtagCount, matchesSearch, tagState, titleFor, type VideoDetails, type WordApp } from "@/lib/publish/library";
import { SPACES, SPACE_NAMES, spaceOf, type AccountView, type Platform, type PublishPost, type Space } from "@/lib/publish/types";
import VideoThumb from "./VideoThumb";
import { uploadForPublish } from "./uploadForPublish";
import "./marketing.css";
import "./suite.css";

type Video = MediaItem & { source?: "own" | "kib"; cover?: boolean };
type Data = { accounts: AccountView[]; posts: PublishPost[]; videos: Video[]; details?: Record<string, VideoDetails>; error?: string; storage?: string; storageError?: string };
type Words = { titles: { youtube: string; facebook: string }; captions: Record<WordApp, string>; tags: Record<WordApp, string> };

const POST_APPS: Platform[] = ["instagram", "facebook", "youtube"];
const NAMES: Record<Platform, string> = { instagram: "Instagram", facebook: "Facebook", youtube: "YouTube" };
const LIMIT: Record<WordApp, number> = { instagram: 2200, facebook: 2200, youtube: 5000, tiktok: 2200 };
const STEPS = ["Video", "Words", "Where", "When", "Send", "Live"];
const blank = (): Words => ({ titles: { youtube: "", facebook: "" }, captions: { instagram: "", facebook: "", youtube: "", tiktok: "" }, tags: { instagram: "", facebook: "", youtube: "", tiktok: "" } });
const fromDetails = (d: VideoDetails): Words => ({
  titles: { youtube: titleFor(d, "youtube") || d.name, facebook: titleFor(d, "facebook") || d.name },
  captions: { instagram: d.captions.instagram ?? "", facebook: d.captions.facebook ?? "", youtube: d.captions.youtube ?? "", tiktok: d.captions.tiktok ?? "" },
  tags: { instagram: d.tags.instagram ?? "", facebook: d.tags.facebook ?? "", youtube: d.tags.youtube ?? "", tiktok: d.tags.tiktok ?? "" },
});
const clock = (iso: string) => new Date(iso).toLocaleString([], { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const STAGE: Record<string, string> = { pending: "Waiting", processing: "Processing", done: "Live", failed: "Failed" };

async function getJson(url: string): Promise<Record<string, unknown>> {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 20_000);
  try {
    const r = await fetch(url, { cache: "no-store", signal: ctl.signal }); const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error((j as { error?: string }).error || `Failed (${r.status}).`);
    return j as Record<string, unknown>;
  } catch (e) { throw new Error((e as Error).name === "AbortError" ? "That took too long to answer. Trying again." : (e as Error).message); }
  finally { clearTimeout(t); }
}

export default function PostFlow() {
  const [space, setSpaceRaw] = useState<Space>("football");
  const [urlRead, setUrlRead] = useState(false);
  const [data, setData] = useState<Data | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [video, setVideo] = useState("");
  const [words, setWords] = useState<Words>(blank());
  const [fromLib, setFromLib] = useState<boolean | null>(null);
  const [tab, setTab] = useState<WordApp>("instagram");
  const [picked, setPicked] = useState<Record<Platform, boolean>>({ instagram: true, facebook: true, youtube: true });
  const [fbHand, setFbHand] = useState(true);
  const [later, setLater] = useState(false);
  const [at, setAt] = useState("");
  const [openStep, setOpenStep] = useState<number | null>(null);
  const [sent, setSent] = useState<{ id: string; apps: Platform[]; hand: { facebook: boolean; title: string; fbCaption: string; ttCaption: string } } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [up, setUp] = useState<number | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const filled = useRef<string | null>(null);

  // The address (?space=…&video=…) is read once the page is on screen, so the server's page and the browser's first draw match.
  useEffect(() => {
    const p = new URLSearchParams(window.location.search); const sp = spaceOf(p.get("space"));
    setSpaceRaw(sp); setFbHand(sp === "football"); setVideo(p.get("video") ?? ""); setUrlRead(true);
  }, []);
  const setSpace = (s: Space) => { setSpaceRaw(s); setFbHand(s === "football"); startAgain(); setData(null); try { const u = new URL(window.location.href); u.searchParams.set("space", s); u.searchParams.delete("video"); window.history.replaceState(null, "", u.toString()); } catch { /* ignore */ } };

  const load = useCallback(async () => {
    if (!urlRead) return;
    try { const j = await getJson(`/api/admin/publish?space=${space}`); setData(j as unknown as Data); setErr((j.error as string) ?? null); }
    catch (e) { setErr((e as Error).message); }
  }, [space, urlRead]);
  useEffect(() => { load(); }, [load]);

  // While the post is on its way, look at just the queue every 10 seconds (a check that gets no answer for 20 seconds stops and says so).
  const mine = sent ? data?.posts?.find((p) => p.id === sent.id) : undefined;
  const inFlight = !!mine && (mine.status === "scheduled" || mine.status === "posting");
  const refreshPosts = useCallback(async () => {
    try { const j = await getJson(`/api/admin/publish?space=${space}&lite=1`); setData((d) => (d ? { ...d, posts: (j.posts as PublishPost[]) ?? d.posts, accounts: (j.accounts as AccountView[]) ?? d.accounts } : d)); setErr(null); }
    catch (e) { setErr((e as Error).message); }
  }, [space]);
  useEffect(() => { if (!inFlight) return; const t = setInterval(refreshPosts, 10_000); return () => clearInterval(t); }, [inFlight, refreshPosts]);

  // Picking a video fills the words from the Library.
  useEffect(() => {
    if (!video || !data || filled.current === video) return;
    filled.current = video;
    const d = data.details?.[video]; setFromLib(!!d); setWords(d ? fromDetails(d) : blank());
  }, [video, data]);

  const accountOf = (p: Platform) => data?.accounts?.find((a) => a.platform === p);
  const ready = (p: Platform) => !!accountOf(p)?.connected;
  const sendApps = POST_APPS.filter((p) => picked[p] && ready(p) && !(p === "facebook" && fbHand));
  const vid = (data?.videos ?? []).find((v) => v.key === video);
  const vidName = data?.details?.[video]?.name || (vid ? vid.name : video ? fileLabel(video) : "");
  const playHref = video ? `/api/admin/publish/play?space=${space}&key=${encodeURIComponent(video)}` : "";
  const posterHref = vid?.cover ? `/api/admin/publish/cover?space=${space}&key=${encodeURIComponent(video)}` : undefined;

  const wordsOk = sendApps.length > 0 && sendApps.every((p) => !!words.captions[p].trim() && (p !== "youtube" || !!words.titles.youtube.trim()));
  // A step only ticks once every step before it is done (so Where and When are not ticked before a video is picked).
  const d0 = !!video, d1 = d0 && wordsOk, d2 = d1 && sendApps.length > 0, d3 = d2 && (!later || !!at), d4 = !!sent, d5 = d4 && !!mine && mine.status === "done";
  const done = [d0, d1, d2, d3, d4, d5];
  const firstOpen = done.findIndex((x) => !x);
  const current = firstOpen === -1 ? 5 : firstOpen;
  const doneCount = done.filter(Boolean).length;

  const videos = useMemo(() => (data?.videos ?? []).filter((v) => matchesSearch(q, [data?.details?.[v.key]?.name, data?.details?.[v.key]?.series, v.name])), [data, q]);

  const set = (k: "captions" | "tags", app: WordApp, v: string) => setWords((w) => ({ ...w, [k]: { ...w[k], [app]: v } }));
  const copy = async (text: string, what: string) => { try { await navigator.clipboard.writeText(text); setNote(`${what} copied.`); } catch { setNote("Your browser would not copy. Select the text and copy it by hand."); } };
  const startAgain = () => { setVideo(""); setWords(blank()); setFromLib(null); filled.current = null; setPicked({ instagram: true, facebook: true, youtube: true }); setLater(false); setAt(""); setOpenStep(null); setSent(null); setNote(null); setTab("instagram"); };
  const choose = (key: string) => { filled.current = null; setSent(null); setVideo(key); setOpenStep(null); setNote(null); };
  const upload = async (f: File | undefined) => {
    if (!f) return; setErr(null); setUp(0);
    try { const key = await uploadForPublish(f, space, (x) => setUp(x)); await load(); choose(key); }
    catch (e) { setErr((e as Error).message); } finally { setUp(null); }
  };

  const capFor = (app: WordApp) => fullCaption({ captions: { [app]: words.captions[app] }, tags: { [app]: words.tags[app] } }, app);
  const saveToLibrary = async () => {
    setBusy("save"); setErr(null);
    const base = data?.details?.[video];
    const details = { name: base?.name || vidName, why: base?.why ?? "", series: base?.series ?? "", len_label: base?.len_label ?? "", made_on: base?.made_on ?? null, titles: { youtube: words.titles.youtube, facebook: words.titles.facebook }, captions: words.captions, tags: words.tags };
    try {
      const r = await fetch("/api/admin/marketing/library", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ space, video_key: video, details }) });
      const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || `Could not save (${r.status}).`);
      await load(); filled.current = video; setNote("Saved to the Library: next time these words come ready.");
    } catch (e) { setErr((e as Error).message); } finally { setBusy(null); }
  };
  const send = async () => {
    setBusy("send"); setErr(null);
    const captions: Record<string, string> = {}; for (const p of sendApps) captions[p] = capFor(p);
    try {
      const r = await fetch("/api/admin/publish", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ space, video_key: video, title: words.titles.youtube || words.titles.facebook || vidName, platforms: sendApps, captions, scheduled_at: later && at ? new Date(at).toISOString() : new Date().toISOString() }) });
      const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || `Could not queue it (${r.status}).`);
      setSent({ id: j.post.id, apps: sendApps, hand: { facebook: fbHand, title: words.titles.facebook || words.titles.youtube || vidName, fbCaption: capFor("facebook"), ttCaption: capFor("tiktok") } });
      setOpenStep(null); await refreshPosts();
      if (!later) fetch("/api/admin/publish/tick", { method: "POST" }).then(() => refreshPosts()).catch(() => undefined);
    } catch (e) { setErr((e as Error).message); } finally { setBusy(null); }
  };
  const patch = async (action: string) => {
    if (!sent) return; setBusy(action); setErr(null);
    try { const r = await fetch(`/api/admin/publish/${sent.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }) }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || `Failed (${r.status}).`); await refreshPosts(); if (action === "retry") fetch("/api/admin/publish/tick", { method: "POST" }).then(() => refreshPosts()).catch(() => undefined); }
    catch (e) { setErr((e as Error).message); } finally { setBusy(null); }
  };
  const checkNow = async () => { setBusy("check"); try { await fetch("/api/admin/publish/tick?fresh=1", { method: "POST" }); await refreshPosts(); } catch (e) { setErr((e as Error).message); } finally { setBusy(null); } };

  const summary = [
    vidName, sendApps.length ? sendApps.map((p) => NAMES[p]).join(", ") + (wordsOk ? "" : " · words missing") : "No captions yet",
    [fbHand ? "Facebook by hand" : "", sendApps.map((p) => NAMES[p]).join(", ")].filter(Boolean).join(" · "), later && at ? clock(new Date(at).toISOString()) : "Now",
    sent ? "Sent" : "", mine ? ({ done: "Posted", posting: "Posting", scheduled: "Scheduled", failed: "Failed", partial: "Partly posted", cancelled: "Taken back" } as Record<string, string>)[mine.status] ?? "" : "",
  ];
  const isOpen = (i: number) => i === current || openStep === i;
  const locked = (i: number) => i > current;
  const stepHead = (i: number, title: string) => (
    <div className="pf-head" onClick={() => { if (!locked(i) && done[i] && i !== current) setOpenStep(openStep === i ? null : i); }}>
      <span className="pf-num" data-state={done[i] ? "done" : i === current ? "now" : "lock"}>{done[i] ? "✓" : i + 1}</span>
      <b>{title}</b>{!isOpen(i) && <small>{summary[i]}</small>}
    </div>
  );
  const poll = (p: Platform) => mine?.results?.[p];

  return (
    <div className="mk-up">
      <div className="mk-chips" role="tablist" aria-label="Which accounts">
        {SPACES.map((s) => <button key={s} className="bc-pill" role="tab" aria-pressed={space === s} onClick={() => setSpace(s)}>{SPACE_NAMES[s]}</button>)}
      </div>
      {err && <div className="mk-problems" role="alert"><p>{err}</p></div>}
      <div className="pf-prog" aria-label={`${doneCount} of 6 steps done`}><i style={{ width: `${Math.round((doneCount / 6) * 100)}%` }} /></div>

      <div className="pf-layout">
        <aside className="pf-side">
          {video ? <video className="pf-video" key={video} src={playHref} poster={posterHref} controls playsInline preload="metadata" /> : <div className="pf-video pf-empty">Pick a video and it plays here</div>}
          {video && <small className="pf-cap">{vidName}{vid ? ` · ${sizeLabel(vid.size)}` : ""}</small>}
        </aside>

        <div className="pf-steps">
          {/* 1 Video */}
          <section className="pf-step" data-open={isOpen(0)} data-lock={locked(0)}>
            {stepHead(0, STEPS[0])}
            {isOpen(0) && (
              <div className="pf-body">
                <div className="mk-chips">
                  <label className="bc-btn" aria-disabled={up !== null}>{up !== null ? `Uploading… ${Math.round(up * 100)}%` : "⬆ Upload a video"}
                    <input type="file" accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm" hidden disabled={up !== null} onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ""; }} />
                  </label>
                  <Link className="bc-pill" href={`/admin/marketing/library?space=${space}`}>Open the Library</Link>
                </div>
                <label className="mk-field"><span>Search</span><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name or series" /></label>
                {!data && !err && <p className="mk-empty">Loading…</p>}
                {data && videos.length === 0 && <p className="mk-empty">{data.videos.length ? "No video matches." : "No videos here yet. Upload one."}</p>}
                <div className="pf-picker">
                  {videos.map((v) => (
                    <button key={v.key} className="pf-pick" aria-current={video === v.key} onClick={() => choose(v.key)}>
                      <VideoThumb space={space} vkey={v.key} cover={!!v.cover} />
                      <b>{data?.details?.[v.key]?.name || v.name}</b>
                      <small>{sizeLabel(v.size)}{data?.details?.[v.key] ? " · words ready" : " · no words yet"}</small>
                    </button>
                  ))}
                </div>
                {video && <video className="pf-video pf-inline" key={"i" + video} src={playHref} poster={posterHref} controls playsInline preload="metadata" />}
              </div>
            )}
          </section>

          {/* 2 Words */}
          <section className="pf-step" data-open={isOpen(1)} data-lock={locked(1)}>
            {stepHead(1, STEPS[1])}
            {isOpen(1) && (
              <div className="pf-body">
                {video && <video className="pf-video pf-inline" key={"w" + video} src={playHref} poster={posterHref} controls playsInline preload="metadata" />}
                {fromLib === true && <div className="mk-store" data-on="true"><span>Filled in from the Library. Change anything before you send.</span></div>}
                {fromLib === false && <div className="mk-problems"><p>No saved words for this video yet. Write them below, then press "Save these words to the Library".</p></div>}
                <div className="mk-chips" role="tablist" aria-label="Which app's words">
                  {WORD_APPS.map((a) => {
                    const has = !!words.captions[a].trim();
                    return <button key={a} className="bc-pill" role="tab" aria-pressed={tab === a} onClick={() => setTab(a)}>{has ? "✓ " : ""}{APP_NAMES[a]}{a === "tiktok" ? " (by hand)" : a === "facebook" && fbHand ? " (by hand)" : ""}</button>;
                  })}
                </div>
                {(tab === "youtube" || tab === "facebook") && (
                  <label className="mk-field"><span>{APP_NAMES[tab]} title <em className="pf-count">{words.titles[tab].length}/100</em></span>
                    <input value={words.titles[tab]} maxLength={100} onChange={(e) => setWords((w) => ({ ...w, titles: { ...w.titles, [tab]: e.target.value } }))} /></label>
                )}
                <label className="mk-field"><span>{APP_NAMES[tab]} caption <em className="pf-count">{words.captions[tab].length}/{LIMIT[tab]}</em></span>
                  <textarea rows={5} maxLength={LIMIT[tab]} value={words.captions[tab]} onChange={(e) => set("captions", tab, e.target.value)} /></label>
                <label className="mk-field"><span>{APP_NAMES[tab]} hashtags <em className="pf-count" data-state={tagState(tab, words.tags[tab])}>{hashtagCount(words.tags[tab])} · aim for {TAG_ADVICE[tab].min === TAG_ADVICE[tab].max ? TAG_ADVICE[tab].min : `${TAG_ADVICE[tab].min} to ${TAG_ADVICE[tab].max}`}</em></span>
                  <textarea rows={2} value={words.tags[tab]} onChange={(e) => set("tags", tab, e.target.value)} placeholder="#football #knowitball" /></label>
                <p className="mk-plain">{TAG_ADVICE[tab].note}{tab === "tiktok" ? " TikTok is not posted from here: copy these when you post it yourself." : ""}</p>
                <div className="mk-chips">
                  <button className="bc-pill" aria-pressed={false} onClick={() => copy(capFor(tab), `${APP_NAMES[tab]} caption`)}>Copy caption + hashtags</button>
                  <button className="bc-pill" aria-pressed={false} disabled={busy !== null || !video} onClick={saveToLibrary}>{busy === "save" ? "Saving…" : "Save these words to the Library"}</button>
                </div>
                {note && <div className="mk-store" data-on="true" role="status"><span>{note}</span></div>}
                {!wordsOk && sendApps.length > 0 && <p className="mk-plain">Still needed: {sendApps.filter((p) => !words.captions[p].trim()).map((p) => `${NAMES[p]} caption`).concat(sendApps.includes("youtube") && !words.titles.youtube.trim() ? ["YouTube title"] : []).join(", ")}.</p>}
              </div>
            )}
          </section>

          {/* 3 Where */}
          <section className="pf-step" data-open={isOpen(2)} data-lock={locked(2)}>
            {stepHead(2, STEPS[2])}
            {isOpen(2) && (
              <div className="pf-body">
                {POST_APPS.map((p) => {
                  const a = accountOf(p), hold = p === "facebook" && fbHand;
                  return (
                    <div key={p} className="pf-row">
                      <span className="pf-app"><b>{NAMES[p]}</b><small>{hold ? "You post it by hand" : a?.connected ? a.name || a.id : "Not connected"}</small></span>
                      {!a?.connected && !hold ? <Link className="bc-pill" href={`/admin/marketing/publish?space=${space}`}>Connect</Link>
                        : <button className="bc-pill" aria-pressed={picked[p] && !hold} disabled={hold} onClick={() => setPicked((x) => ({ ...x, [p]: !x[p] }))}>{picked[p] && !hold ? "✓ Posting here" : "Off"}</button>}
                    </div>
                  );
                })}
                <div className="pf-row">
                  <span className="pf-app"><b>Facebook by hand</b><small>Meta lets no app post to a personal profile. You get the video and caption to post yourself.</small></span>
                  <button className="bc-pill" aria-pressed={fbHand} onClick={() => setFbHand(!fbHand)}>{fbHand ? "✓ By hand" : "Off"}</button>
                </div>
                <div className="pf-row"><span className="pf-app"><b>TikTok</b><small>Not posted from here. Copy its caption in the Words step.</small></span></div>
                {sendApps.length === 0 && <p className="mk-plain">Switch at least one app on.</p>}
              </div>
            )}
          </section>

          {/* 4 When */}
          <section className="pf-step" data-open={isOpen(3)} data-lock={locked(3)}>
            {stepHead(3, STEPS[3])}
            {isOpen(3) && (
              <div className="pf-body">
                <div className="mk-chips">
                  <button className="bc-pill" aria-pressed={!later} onClick={() => setLater(false)}>Now</button>
                  <button className="bc-pill" aria-pressed={later} onClick={() => setLater(true)}>Later</button>
                  {later && <input type="datetime-local" value={at} onChange={(e) => setAt(e.target.value)} />}
                </div>
                <p className="mk-plain">Posts go out within 5 minutes of their time. Instagram takes a few more minutes to process a Reel.</p>
              </div>
            )}
          </section>

          {/* 5 Send */}
          <section className="pf-step" data-open={isOpen(4)} data-lock={locked(4)}>
            {stepHead(4, STEPS[4])}
            {isOpen(4) && (
              <div className="pf-body">
                <p className="pf-sum"><b>{vidName}</b><br />{sendApps.map((p) => NAMES[p]).join(" · ")}{fbHand ? " · Facebook by hand" : ""}<br />{later && at ? clock(new Date(at).toISOString()) : "Now"}</p>
                <div className="mk-chips">
                  <button className="bc-btn" data-main="true" disabled={busy !== null || !done[0] || !done[1] || !done[2] || !done[3]} onClick={send}>{busy === "send" ? "Sending…" : later ? "Schedule post" : "Post now"}</button>
                  <button className="bc-pill" aria-pressed={false} disabled={busy !== null} onClick={startAgain}>Start again</button>
                </div>
              </div>
            )}
          </section>

          {/* 6 Live */}
          <section className="pf-step" data-open={isOpen(5) || !!sent} data-lock={!sent}>
            {stepHead(5, STEPS[5])}
            {sent && (
              <div className="pf-body">
                <p className="mk-plain">{mine ? ({ done: "Everything is live.", posting: "On its way. This checks every 10 seconds.", scheduled: mine ? `Waits for ${clock(mine.scheduled_at)}.` : "", failed: "Something failed: see below.", partial: "Some of it is live.", cancelled: "You took it back. Nothing was posted." } as Record<string, string>)[mine.status] : "Checking…"}</p>
                {sent.apps.map((p) => {
                  const r = poll(p); const st = mine?.status === "cancelled" ? "Taken back" : r ? STAGE[r.stage] ?? r.stage : mine?.status === "scheduled" ? "Scheduled" : "Waiting";
                  return (
                    <div key={p} className="pf-row">
                      <span className="pf-app"><b>{NAMES[p]}</b><small>{accountOf(p)?.name || ""}{r?.stage === "processing" ? " · Instagram is processing it" : ""}{r?.error ? ` · ${r.error}` : ""}</small></span>
                      <span className="pf-live" data-state={r?.stage === "done" ? "done" : r?.stage === "failed" ? "failed" : "wait"}>{st}{r?.stage === "done" && r.link ? <> · <a href={r.link} target="_blank" rel="noreferrer">open</a></> : null}</span>
                    </div>
                  );
                })}
                <div className="mk-chips">
                  {mine?.status === "scheduled" && <button className="bc-pill" aria-pressed={false} disabled={busy !== null} onClick={() => patch("cancel")}>Take it back</button>}
                  {mine?.status === "scheduled" && <button className="bc-pill" aria-pressed={false} disabled={busy !== null} onClick={() => patch("now")}>Post now</button>}
                  {(mine?.status === "failed" || mine?.status === "partial") && <button className="bc-pill" aria-pressed={false} disabled={busy !== null} onClick={() => patch("retry")}>Try again</button>}
                  <button className="bc-pill" aria-pressed={false} disabled={busy !== null} onClick={checkNow}>{busy === "check" ? "Checking…" : "↻ Check now"}</button>
                  <button className="bc-pill" aria-pressed={false} onClick={startAgain}>Post another video</button>
                </div>
                {sent.hand.facebook && (
                  <div className="mk-store" data-on="true"><b>Facebook is yours</b><span>Open the video, save it, post it as a Reel on your profile and paste the caption.</span>
                    <div className="mk-chips"><a className="bc-btn" href={playHref} target="_blank" rel="noreferrer">Open the video</a>
                      <button className="bc-pill" aria-pressed={false} onClick={() => copy(sent.hand.fbCaption, "Caption")}>Copy the caption</button>
                      {sent.hand.title && <button className="bc-pill" aria-pressed={false} onClick={() => copy(sent.hand.title, "Title")}>Copy the title</button>}</div></div>
                )}
                {sent.hand.ttCaption && (
                  <div className="mk-store" data-on="true"><b>TikTok is yours too</b><span>Add the video in TikTok (with the GTA or trending sound if you like) and paste this.</span>
                    <div className="mk-chips"><button className="bc-pill" aria-pressed={false} onClick={() => copy(sent.hand.ttCaption, "TikTok caption")}>Copy the TikTok caption</button></div></div>
                )}
                {note && <div className="mk-store" data-on="true" role="status"><span>{note}</span></div>}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
