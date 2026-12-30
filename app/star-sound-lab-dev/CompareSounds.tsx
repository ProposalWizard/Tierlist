"use client";
/** NOW AGAINST NEW (card M52): every match sound twice, one tap each. Nothing here changes the match. */
import { useEffect, useState } from "react";
import { Btn, Note, Panel } from "@/components/admin/broadcast/BroadcastPage";
import { COMPARE_ASKED, COMPARE_SOUNDS, exportChoices, type CompareChoice, type CompareChoices, type ComparePair } from "@/lib/star/sfxCompare";

const KEY = "star-sound-compare-v1";

export default function CompareSounds({ play }: { play: (pair: ComparePair, side: CompareChoice) => Promise<boolean> }) {
  const [choices, setChoices] = useState<CompareChoices>({});
  const [last, setLast] = useState("");
  const [bad, setBad] = useState("");
  const [out, setOut] = useState<string | null>(null);
  useEffect(() => { try { setChoices(JSON.parse(localStorage.getItem(KEY) ?? "{}") as CompareChoices); } catch { /* start empty */ } }, []);
  const choose = (id: string, v: CompareChoice) => setChoices((c) => {
    const n = { ...c };
    if (n[id] === v) delete n[id]; else n[id] = v;
    try { localStorage.setItem(KEY, JSON.stringify(n)); } catch { /* private mode */ }
    return n;
  });
  const hear = async (pair: ComparePair, side: CompareChoice, k: string) => {
    setLast(k); setBad("");
    if (!(await play(pair, side))) setBad(k);
  };
  const done = COMPARE_ASKED.filter((s) => choices[s.id]).length;
  const copy = async () => {
    const text = exportChoices(choices);
    setOut(text);
    try { await navigator.clipboard.writeText(text); } catch { /* the box below has it */ }
  };
  return (
    <>
      <Note>Tap Now, then New, then choose. Both play equally loud. The match keeps its own sounds until you say so.</Note>
      <div className="sl-cmp">
        {COMPARE_SOUNDS.map((s) => {
          const asked = s.pairs.some((p) => p.next);
          return (
            <section key={s.id} className="sl-cmp-card" data-compare={s.id} data-done={choices[s.id] ? "true" : undefined}>
              <h3>{s.emoji} {s.label}{!asked && <em>Stays</em>}{choices[s.id] && <em>{choices[s.id] === "new" ? "New one" : "Keep"}</em>}</h3>
              <p>{s.about}</p>
              {s.pairs.map((p, i) => {
                const k = `${s.id}${i}`;
                return (
                  <div key={k} className="sl-cmp-pair">
                    {p.label && <b>{p.label}</b>}
                    <button data-last={last === `${k}now` ? "true" : undefined} onClick={() => hear(p, "now", `${k}now`)} aria-label={`Play ${s.label} ${p.label ?? ""} now`}>▶ Now</button>
                    {p.next && <button data-new="true" data-last={last === `${k}new` ? "true" : undefined} onClick={() => hear(p, "new", `${k}new`)} aria-label={`Play ${s.label} ${p.label ?? ""} new`}>▶ New</button>}
                    {bad.startsWith(k) && <i>This one would not load.</i>}
                  </div>
                );
              })}
              {asked && (
                <div className="sl-cmp-pick">
                  <button aria-pressed={choices[s.id] === "now"} onClick={() => choose(s.id, "now")}>Keep now</button>
                  <button aria-pressed={choices[s.id] === "new"} onClick={() => choose(s.id, "new")}>Use new</button>
                </div>
              )}
            </section>
          );
        })}
      </div>
      <Panel title="Your answers" note={`${done} of ${COMPARE_ASKED.length} chosen`}>
        <Note>Copies a short list to paste to us. We then swap the winners into the match.</Note>
        <div className="sl-row-btns"><Btn main onClick={copy}>Copy my answers</Btn></div>
        {out && <textarea readOnly value={out} rows={9} className="sl-input sl-export" />}
      </Panel>
    </>
  );
}
