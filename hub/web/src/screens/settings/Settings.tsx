/** Settings: a short list of parts on the left, the open part on the right. On a phone the list comes first. */
import { BookOpen, ChevronRight, KeyRound, ListOrdered, MessagesSquare, Send, SlidersHorizontal, UserRound, UsersRound, type LucideIcon } from "lucide-react";
import { Suspense, useEffect, type ComponentType } from "react";
import { Link, useSearchParams } from "wouter";
import { Back, Empty, Wait } from "../../kit";
import { Boundary } from "../../kit/boundary";
import { useBook } from "../../lib/hub";
import { useMe, usePeople, useSpace } from "../../lib/me";
import { soon } from "../../lib/soon";
import { useTitle } from "../../lib/title";
import { and } from "./bits";
import css from "./settings.module.css";
import { You } from "./You";

const page = (get: () => Promise<{ default: ComponentType }>) => soon(get);
const People = page(() => import("./People")), Chats = page(() => import("./Chats")), Lists = page(() => import("./Lists")), Rulebooks = page(() => import("./Rulebooks")), Messages = page(() => import("./Messages")), Profile = page(() => import("./Profile")), Apps = page(() => import("./Apps"));

interface PartInfo { id: string; label: string; icon: LucideIcon; is: ComponentType; for?: "edit" | "own" | "admin" }
const YOU: PartInfo = { id: "you", label: "You", icon: UserRound, is: You };
const HERE: PartInfo[] = [
  { id: "people", label: "People", icon: UsersRound, is: People }, { id: "chats", label: "Claude and other chats", icon: MessagesSquare, is: Chats }, { id: "lists", label: "Lists", icon: ListOrdered, is: Lists, for: "edit" },
  { id: "rulebooks", label: "Rulebooks", icon: BookOpen, is: Rulebooks }, { id: "messages", label: "Messages out", icon: Send, is: Messages, for: "own" }, { id: "space", label: "This profile", icon: SlidersHorizontal, is: Profile, for: "own" },
];
const HUB: PartInfo = { id: "apps", label: "App keys", icon: KeyRound, is: Apps, for: "admin" };

/** Says who can open it, by name. */
function Ask({ hub }: { hub: boolean }) {
  const { name } = useSpace(), { list } = usePeople(), q = useBook("hub.about", {}), who = hub ? q.data?.admins ?? [] : list.filter((p) => p.role === "owner").map((p) => p.name);
  return <>{who.length ? `Ask ${and(who, "or")}.` : `Ask someone who runs ${hub ? "the hub" : name}.`}</>;
}

export default function Settings() {
  const { may, name } = useSpace(), { person } = useMe(), [params] = useSearchParams(), tab = params.get("tab"), can = (p: PartInfo) => !p.for || (p.for === "admin" ? person.admin : may[p.for]), all = [YOU, ...HERE, HUB], asked = all.find((p) => p.id === tab), open = asked && can(asked) ? asked : null, shown = open ?? (tab ? null : YOU);
  useTitle(open?.label ?? "Settings"); const P = shown?.is;
  // The other parts are fetched once this one is up, so a tap shows them at once.
  useEffect(() => { const t = setTimeout(() => { for (const p of [People, Chats, Lists, Rulebooks, Messages, Profile, Apps]) void p.get().catch(() => null); }, 500); return () => clearTimeout(t); }, []);
  const row = (p: PartInfo) => can(p) && <Link key={p.id} href={`/settings?tab=${p.id}`} aria-current={p === shown ? "page" : undefined}><p.icon aria-hidden /><span>{p.label}</span><ChevronRight aria-hidden /></Link>;
  return (
    <div className={css.page} data-open={tab ? "" : undefined}>
      <div className={css.list}><h1>Settings</h1><nav aria-label="Settings">{row(YOU)}<p>{name}</p>{HERE.map(row)}{can(HUB) && <><p>The whole hub</p>{row(HUB)}</>}</nav></div>
      <div className={css.body}><div className={css.back}><Back href="/settings" label="Settings" /></div><Boundary of={shown?.id ?? ""}><Suspense fallback={<Wait lines={6} />}>{P ? <P key={shown!.id} /> : <Empty title={asked ? "That part isn't yours to open" : "There is no such part"}>{asked ? <Ask hub={asked === HUB} /> : "Pick one from the list."}</Empty>}</Suspense></Boundary></div>
    </div>
  );
}
