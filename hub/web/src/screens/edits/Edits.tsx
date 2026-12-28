/** Edits: every cut that waits for somebody. Tap one to watch it, leave notes on a moment and say yes. A yes takes it to Ready to upload. */
import { Upload as UploadIcon } from "lucide-react";
import { Suspense, useCallback, useEffect, useLayoutEffect, useState } from "react";
import { Answer, Button, cx, Empty, FilterBar, KindPick, Top, useFilters, Who } from "../../kit";
import { keepList } from "../../lib/back";
import { useQ } from "../../lib/hub";
import { useSpace, useWhen } from "../../lib/me";
import { useNarrow } from "../../lib/narrow";
import { useTitle } from "../../lib/title";
import { useMissing } from "../../lib/upload";
import { many } from "../../lib/words";
import { pickFiles, useDrop } from "../library/files";
import { Over } from "../library/Over";
import { linesOf } from "../library/list";
import { FilmCard, isWide, Wall } from "../library/Wall";
import { soon } from "../video/soon";
import lib from "../library/library.module.css";
import css from "./edits.module.css";
import type { Cut } from "./list";
import { endRound, useCuts } from "./walk";

const Upload = soon(() => import("../library/Upload").then((m) => ({ default: m.Upload })));
const NAMES = { look: "Needs a look", fix: "Notes to fix" } as const;
export default function Edits() { useTitle("Edits"); const space = useSpace(); return <Page key={space.id} />; }

/** Where someone was when they opened a cut. */
let left: { space: string; y: number } | null = null;
const wide = (c: Cut & { id: string }) => isWide(c.r);

function Page() {
  const space = useSpace(), { may } = space, when = useWhen(), narrow = useNarrow(), fl = useFilters({ q: "", kind: "" }), { f } = fl, q = useQ("library.list", { edits: true }), cards = useQ("videos.list", {}), cuts = useCuts(), [files, setFiles] = useState<File[] | null>(null), [back] = useState(() => (left?.space === space.id ? left : null));
  useMissing(space.id, q.data ?? NONE, { on: may.edit, most: true });
  useEffect(() => { keepList("/edits"); endRound(); }, []);
  useLayoutEffect(() => () => { left = /^\/[^/]+\/video\//.test(location.pathname) ? { space: space.id, y: scrollY } : null; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (back) requestAnimationFrame(() => scrollTo(0, back.y)); }, [back]);
  const over = useDrop(may.edit && !files ? setFiles : null), pick = useCallback(async () => { void Upload.get().catch(() => {}); const l = await pickFiles(); if (l.length) setFiles(l); }, []);
  const word = f.q.trim().toLowerCase(), rows = (cuts ?? []).filter((c) => (!f.kind || c.v.kind === f.kind) && (!word || `${c.v.code} ${c.v.title}`.toLowerCase().includes(word))).map((c) => ({ ...c, id: c.r.id }));
  /** When it is for. A cut that came in after the yes says what goes out in the meantime. */
  const due = useCallback((c: Cut): { say: string; warn: boolean } | null => {
    const { v } = c, low = (s: string) => s.replace(/^(To|Yes)/, (x) => x.toLowerCase()), soon = Date.now() + 86_400_000; if (v.stage === "posted") return { say: "An older one is out", warn: true };
    if (v.nextPostAt != null && v.postState) return { say: v.postState === "draft" ? `For ${low(when.at(v.nextPostAt))}` : `An older one goes out ${low(when.at(v.nextPostAt))}`, warn: v.nextPostAt < soon };
    return v.planDate ? { say: `${v.planDate < when.today ? "Was for" : "For"} ${low(when.day(v.planDate))}`, warn: v.planDate <= when.today } : null;
  }, [when]);
  const under = useCallback((c: Cut, w: number) => 9 + 21 * linesOf(`${c.v.code} ${c.v.title}`, w, 9, narrow ? 3 : 2) + 27 + 22 * linesOf([`Version ${c.r.n}`, c.v.latest!.notes && many(c.v.latest!.notes, "note"), due(c)?.say].filter(Boolean).join("   "), w, 7.4), [due, narrow]);
  return (
    <>
      <Top title="Edits">{may.edit && !!cuts?.length && <Button go icon={UploadIcon} onClick={() => void pick()}>Add a cut</Button>}</Top>
      {(cuts?.length ?? 0) > 12 && <FilterBar of={fl} search="Search cuts" items={[{ label: "Format", key: "kind", show: <KindPick aria-label="Format" empty="Any format" value={(f.kind || null) as never} onValue={(v) => fl.set({ kind: v ?? "" })} /> }]} />}
      <Answer of={{ ...q, data: cuts ?? undefined, error: q.error ?? cards.error, refetch: (async () => { await cards.refetch(); return q.refetch(); }) as never }} lines={8}>{(all) => (
        !all.length ? <Empty title="Nothing to look at" action={may.edit && <Button go icon={UploadIcon} onClick={() => void pick()}>Add a cut</Button>}>A new cut shows here by itself. Watch it, leave notes, say yes.</Empty>
        : !rows.length ? <Empty title="No cut fits this" action={<Button onClick={fl.clear}>Show all</Button>}>{word ? "Titles and numbers were searched." : "Pick another format."}</Empty>
        : (["look", "fix"] as const).map((k) => { const l = rows.filter((c) => c.does === k); return l.length > 0 && (
          <section key={k} className={css.group} aria-label={NAMES[k]}>
            <h2>{NAMES[k]} <span>{l.length}</span></h2>
            <Wall rows={l} wide={wide} under={under} narrow={narrow}>{(c, at) => { const d = due(c), { v, r } = c; return (
              <FilmCard key={r.id} id={r.id} at={at} v={v} file={r} href={`/video/${v.id}?tab=review`} label={`${v.code} ${v.title}, version ${r.n}${v.latest!.notes ? `, ${many(v.latest!.notes, "note")}` : ""}`}>
                <span className={lib.by}><Who id={r.by} label={r.label} /><span>{when.dayOf(r.at) === when.today ? when.clock(r.at) : when.day(when.dayOf(r.at))}</span></span>
                <span className={css.about}><span>Version {r.n}</span>{v.latest!.notes > 0 && <b className={css.warn}>{many(v.latest!.notes, "note")}</b>}{d && <span className={cx(d.warn && css.warn)}>{d.say}</span>}</span>
              </FilmCard>); }}</Wall>
          </section>); })
      )}</Answer>
      {over && <Over />}
      {files && <Suspense><Upload files={files} onClose={() => setFiles(null)} /></Suspense>}
    </>
  );
}
const NONE: never[] = [];
