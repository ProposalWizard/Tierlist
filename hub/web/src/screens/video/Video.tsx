/** One video: what it is, then its four parts. */
import { ClipboardList, Film, PenLine, Send } from "lucide-react";
import { lazy, Suspense } from "react";
import { useParams, useSearchParams } from "wouter";
import { Answer, Tabs, Top, Wait } from "../../kit";
import { useQ } from "../../lib/hub";
import { useTitle } from "../../lib/title";
import type { VideoPart } from "./part";
import css from "./video.module.css";
const PARTS = { script: lazy(() => import("../script/ScriptTab")), board: lazy(() => import("../boards/VideoBoard")), review: lazy(() => import("../review/Review")), post: lazy(() => import("../post/PostTab")) };
type Part = keyof typeof PARTS;
const NAMES = [{ value: "script", label: "Script", icon: PenLine }, { value: "board", label: "Whiteboard", icon: ClipboardList }, { value: "review", label: "Review", icon: Film }, { value: "post", label: "Post", icon: Send }] as const;
export default function Video() {
  const { id = "" } = useParams<{ id: string }>(), [search, setSearch] = useSearchParams(), q = useQ("video.get", { id }), part = (Object.hasOwn(PARTS, search.get("tab") ?? "") ? search.get("tab") : "script") as Part, P = PARTS[part];
  useTitle(q.data?.video.title); const go: VideoPart["go"] = (p) => setSearch({ tab: p }, { replace: true });
  return <Answer of={q} lines={6}>{(data) => <><Top back={{ href: "/plan", label: "Plan" }} title={data.video.title} /><Tabs className={css.tabs} value={part} onValue={go} label="Parts of this video" options={NAMES.map((n) => ({ ...n, count: n.value === "review" ? data.video.openNotes : null }))} /><div className={css.part}><Suspense fallback={<Wait />}><P data={data} go={go} /></Suspense></div></>}</Answer>;
}
