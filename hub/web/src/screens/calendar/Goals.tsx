/** How the week looks against what each account should get, and the days with nothing. */
import { Link } from "wouter";
import { kindCount, type Kind } from "../../../../shared/lists";
import type { Goal } from "../../../../shared/post";
import type { Account } from "../../../../shared/types";
import { PlatformMark } from "../../kit";
import { useSpace, useWhen } from "../../lib/me";
import { andList } from "../post/say";
import css from "./calendar.module.css";

/** "of 5 shorts", "of 1 long video" */
const of = (k: Kind, n: number) => `of ${kindCount(k, n)}`;
export function Goals({ goals, accounts, quiet, over }: { goals: Goal[]; accounts: readonly Account[]; /** Days ahead when nothing goes out. */ quiet: string[]; /** The week is behind us. */ over: boolean }) {
  const when = useWhen(), { may } = useSpace(), rows = accounts.flatMap((a) => { const mine = goals.filter((g) => g.accountId === a.id); return mine.length ? [{ a, mine }] : []; });
  if (!rows.length && !quiet.length && !may.edit) return null;
  return (
    <section className={css.goals}>
      <h2>Goal for the week</h2>
      {quiet.length > 0 && <p>{quiet.length === 7 ? "No post set for this week yet." : `No post set yet for ${andList(quiet.map((d) => (d === when.today ? "today" : when.date(d))))}.`}</p>}
      {rows.length > 0 ? (
        <ul>{rows.map(({ a, mine }) => (
          <li key={a.id}>
            <span className={css.gname}><PlatformMark platform={a.platform} /><b>{a.name}</b></span>
            {mine.map((g) => { const soon = over ? 0 : g.soon, all = Math.max(g.want, g.have + soon); return (
              <span key={g.kind} className={css.goal}>
                <span className={g.have >= g.want ? css.good : undefined}><b className="nums">{g.have}</b> {of(g.kind, g.want)}{soon > 0 && <span className="dim">, {soon} planned</span>}</span>
                <span className={css.gbar} aria-hidden><i data-full={g.have >= g.want || undefined} style={{ width: `${(g.have / all) * 100}%` }} /><i data-soon style={{ width: `${(soon / all) * 100}%` }} /></span>
              </span>); })}
          </li>))}</ul>
      ) : may.edit && <p className="dim">No account has a weekly goal yet. <Link href="/accounts">Set them under Accounts</Link></p>}
    </section>
  );
}
