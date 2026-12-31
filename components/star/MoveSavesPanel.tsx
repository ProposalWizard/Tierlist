"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  packSaves, unpackSaves, applySaves, codeSizeLabel, BIG_CODE_CHARS, MAX_CODE_CHARS,
  type CheckedPack,
} from "@/lib/star/saveTransfer";
import { listSaveSlots, type SaveSlotSummary } from "@/lib/star/storage";
import { askCode } from "@/lib/star/myCareers/messages";
import { moveSavesWords } from "@/lib/star/moveSavesShown";
import SaveMessage, { GoldButton } from "./careers/SaveMessage";

/**
 * THE SAVE CODE, once called "Move my saves" (Harry, 3 Oct 2026).
 *
 * Signed-in players have the same saves on every browser, so this is only for
 * a game with no account: the packed phone app and play without signing in.
 * Hidden on the website until one of those is open (lib/star/moveSavesShown.ts,
 * card D9). Copy a code here, paste it there. The packing and every check on
 * a pasted code are in lib/star/saveTransfer.ts.
 *
 * Its own page behind Settings → Account and saves, in that page's look (careers/careers.css YOUR GROUND, .kst-code).
 */

interface Props {
  /** Whose saves: the signed-in account (or the dev sandbox's local scope). */
  scope: string;
  /** Saves were written; open this slot. */
  onImported: (openSlot: number) => void;
}

type Mode = "closed" | "copy" | "paste";

function slotLine(s: SaveSlotSummary): string {
  if (s.empty) return "Empty";
  const who = s.playerName ?? "";
  return s.signed
    ? `${who} · ${s.club} · Season ${s.season} · ★${s.starRating}`
    : `${who} · No club yet · ★${s.starRating}`;
}

export default function MoveSavesPanel({ scope, onImported }: Props) {
  const [mode, setMode] = useState<Mode>("closed");
  const words = moveSavesWords();

  // ── Copy ──
  const [code, setCode] = useState<{ text: string; slots: number } | null>(null);
  const [copyMsg, setCopyMsg] = useState<string | null>(null);
  const [showCodeBox, setShowCodeBox] = useState(false);
  const codeBoxRef = useRef<HTMLTextAreaElement>(null);

  // Built as soon as Copy opens, so the tap that copies can do it straight
  // away — iPhone only lets a page copy inside the tap itself.
  useEffect(() => {
    if (mode !== "copy") return;
    let live = true;
    setCode(null); setCopyMsg(null); setShowCodeBox(false);
    packSaves(scope).then(r => { if (live) setCode({ text: r.code, slots: r.slots }); }).catch(() => {
      if (live) setCopyMsg("Couldn't read the saves on this device.");
    });
    return () => { live = false; };
  }, [mode, scope]);

  const copyCode = () => {
    if (!code) return;
    const fallback = () => {
      setShowCodeBox(true);
      setCopyMsg("Copy didn't work here. The code is in the box: tap it, Select All, Copy.");
      setTimeout(() => { codeBoxRef.current?.focus(); codeBoxRef.current?.select(); }, 50);
    };
    try {
      if (!navigator.clipboard?.writeText) { fallback(); return; }
      navigator.clipboard.writeText(code.text).then(
        () => setCopyMsg("Copied. Now open the game where you want it, then Settings → Account and saves → Paste code."),
        fallback,
      );
    } catch { fallback(); }
  };

  const saveFile = async () => {
    if (!code) return;
    const name = `knowitball-saves-${new Date().toISOString().slice(0, 10)}.txt`;
    try {
      const file = new File([code.text], name, { type: "text/plain" });
      const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
      if (nav.canShare?.({ files: [file] })) {
        await nav.share({ files: [file], title: "Knowitball saves" });
        setCopyMsg("Choose \"Save to Files\". Then in the app: Paste code → Load from file.");
        return;
      }
    } catch (e) {
      if ((e as { name?: string })?.name === "AbortError") return;
    }
    try {
      const url = URL.createObjectURL(new Blob([code.text], { type: "text/plain" }));
      const a = document.createElement("a");
      a.href = url; a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      setCopyMsg(`Saved as ${name}. In the app: Paste code → Load from file.`);
    } catch {
      setCopyMsg("Couldn't save a file here. Use Copy code instead.");
    }
  };

  // ── Paste ──
  const [text, setText] = useState("");
  const [checking, setChecking] = useState(false);
  const [checked, setChecked] = useState<CheckedPack | null>(null);
  const [pasteMsg, setPasteMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const checkSeq = useRef(0);

  const runCheck = async (value: string) => {
    const seq = ++checkSeq.current;
    setChecked(null);
    if (!value.trim()) { setPasteMsg(null); return; }
    setChecking(true);
    const res = await unpackSaves(value);
    if (seq !== checkSeq.current) return;
    setChecking(false);
    if (res.ok) { setChecked(res.pack); setPasteMsg(null); }
    else setPasteMsg({ ok: false, text: res.reason });
  };

  const pasteFromClipboard = async () => {
    try {
      const t = await navigator.clipboard.readText();
      setText(t.length > 2000 ? `(${codeSizeLabel(t.length)} pasted)` : t);
      void runCheck(t);
    } catch {
      setPasteMsg({ ok: false, text: "Couldn't read the clipboard. Press and hold the box below, then Paste." });
    }
  };

  const loadFile = async (f: File | undefined) => {
    if (!f) return;
    if (f.size > MAX_CODE_CHARS) { setPasteMsg({ ok: false, text: "That file is too big to be a save code." }); return; }
    try {
      const t = await f.text();
      setText(`(${f.name})`);
      void runCheck(t);
    } catch {
      setPasteMsg({ ok: false, text: "Couldn't open that file." });
    }
  };

  // What this device holds now — read once per checked code, not per keystroke
  // (each read opens all three saves).
  const here = useMemo(() => (checked ? listSaveSlots(scope) : []), [checked, scope]);
  const replacing = checked ? checked.slots.filter(s => here.some(h => h.slot === s.slot && !h.empty)) : [];

  /** "Replace?" is on screen: some of the code's saves would go over one that is here. */
  const [asking, setAsking] = useState(false);
  const nums = replacing.map(s => s.slot), many = nums.length > 1;
  const which = many ? `Saves ${nums.slice(0, -1).join(", ")} and ${nums[nums.length - 1]}` : `Save ${nums[0]}`;

  const putSaves = () => {
    if (!checked) return;
    if (replacing.length && !asking) { setAsking(true); return; }
    setAsking(false);
    const out = applySaves(scope, checked);
    if (out.failed.length && !out.written.length) {
      setPasteMsg({ ok: false, text: "This device is out of space, so nothing was moved." });
      return;
    }
    setPasteMsg({
      ok: true,
      text: out.failed.length
        ? `Moved ${out.written.map(s => `save ${s}`).join(", ")}. Save ${out.failed.join(", ")} didn't fit — this device is out of space.`
        : `Moved ${out.written.length} save${out.written.length > 1 ? "s" : ""}.`,
    });
    setChecked(null); setText("");
    onImported(out.openSlot);
  };

  const tab = (m: Mode, label: string) => (
    <button type="button" role="radio" aria-checked={mode === m} onClick={() => setMode(mode === m ? "closed" : m)}>{label}</button>
  );

  const big = !!code && code.text.length > BIG_CODE_CHARS;
  /** The button most people should press is the gold one: Copy, or Save as file for a big code. */
  const two = (gold: boolean, label: string, onClick: () => void, name?: string) => gold
    ? <GoldButton small id={name} onClick={onClick}>{label}</GoldButton>
    : <button type="button" className="kst-quiet" data-yc-do={name} onClick={onClick}>{label}</button>;

  return (
    <section className="kst-code" data-move-saves>
      <h2 className="mm-display">{words.title}</h2>
      <p>{words.note}</p>
      <span className="kst-pick" role="radiogroup" aria-label={words.title}>
        {tab("copy", "Copy code")}
        {tab("paste", "Paste code")}
      </span>

      {mode === "copy" && (
        <div className="kst-code-part" data-move-copy>
          {!code && !copyMsg && <p>Packing your saves…</p>}
          {code && code.slots === 0 && <p>No saves on this device yet.</p>}
          {code && code.slots > 0 && (
            <>
              <b>{code.slots} save{code.slots > 1 ? "s" : ""} · {codeSizeLabel(code.text.length)}</b>
              <div className="kst-code-two">
                {two(!big, "Copy", copyCode, "copy-code")}
                {two(big, "Save as file", () => void saveFile(), "save-file")}
              </div>
              {big && <p>This code is big. A file is safer than the clipboard.</p>}
            </>
          )}
          {copyMsg && <p className="kst-code-ok" role="status" data-move-copy-msg>{copyMsg}</p>}
          {showCodeBox && code && (
            <textarea ref={codeBoxRef} readOnly rows={3} aria-label="Your save code" value={code.text} onFocus={e => e.currentTarget.select()} />
          )}
        </div>
      )}

      {mode === "paste" && (
        <div className="kst-code-part" data-move-paste>
          <textarea
            value={text}
            onChange={e => { setText(e.target.value); void runCheck(e.target.value); }}
            rows={3}
            aria-label="Save code"
            placeholder="Paste the save code here"
            data-move-paste-box
          />
          <div className="kst-code-two">
            {two(!checked, "Paste", () => void pasteFromClipboard(), "paste-code")}
            {two(false, "Load from file", () => fileRef.current?.click(), "load-file")}
            <input
              ref={fileRef}
              type="file"
              accept=".txt,.json,text/plain,application/json"
              hidden
              onChange={e => { void loadFile(e.target.files?.[0]); e.target.value = ""; }}
            />
          </div>

          {checking && <p>Checking the code…</p>}

          {checked && (
            <div data-move-preview>
              <b>In this code</b>
              <ul>
                {checked.slots.map(s => (
                  <li key={s.slot}>
                    <b>Save {s.slot}</b><span>{slotLine(s.summary)}</span>
                    {replacing.some(r => r.slot === s.slot) && (
                      <small>Replaces {slotLine(here.find(h => h.slot === s.slot) ?? { slot: s.slot, empty: true })}</small>
                    )}
                  </li>
                ))}
              </ul>
              <button type="button" className="kst-gold" onClick={putSaves} data-move-apply><span>Put {checked.slots.length > 1 ? "them" : "it"} on this device</span></button>
            </div>
          )}

          {pasteMsg && <p className={pasteMsg.ok ? "kst-code-ok" : "kst-code-bad"} role="status" data-move-paste-msg>{pasteMsg.text}</p>}
        </div>
      )}

      {asking && (
        <SaveMessage
          m={askCode(which.toLowerCase(), many)}
          onMain={putSaves}
          onQuiet={() => setAsking(false)}
        />
      )}
    </section>
  );
}
