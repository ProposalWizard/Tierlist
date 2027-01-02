/**
 * lib/adminAnswer.ts — the memory behind lib/useIsAdmin.ts.
 *
 * Only a YES is remembered between page loads. A "no" used to be kept for 10
 * minutes, so one answer given while the login was out of date hid the admin
 * button and the team's games until a refresh (Mikey, 1 Jan 2027).
 *  - An UNSURE no (the server saw no login, or could not read the roles) is
 *    asked again after a moment, twice at most.
 *  - Any no is asked again when the login refreshes or the account changes.
 * No browser and no Supabase in here, so tests/star/adminAnswer.mts can run it.
 */
export interface Answer { isAdmin: boolean; isTester: boolean }
export const NOBODY: Answer = { isAdmin: false, isTester: false };

/** What the server said. `sure` false = it could not really tell. */
export interface Reply extends Answer { sure: boolean }

export const KEEP_KEY = "kib-admin-check";
export const KEEP_MS = 10 * 60_000;
export const RETRY_MS = [2_000, 10_000];

export interface AnswerDeps {
  /** The signed-in account's id, or null for signed out and guests. */
  userId: () => Promise<string | null>;
  fetchReply: () => Promise<Reply>;
  store: () => Pick<Storage, "getItem" | "setItem" | "removeItem">;
  now: () => number;
  later: (fn: () => void, ms: number) => void;
}

const isYes = (a: Answer) => a.isAdmin || a.isTester;

export function createAdminAnswer(deps: AnswerDeps) {
  let who: string | null = null;
  let answer: Answer | null = null;
  let sure = false;
  let pending: Promise<Answer> | null = null;
  /** Goes up on every account change, so a late reply for the old one is dropped. */
  let round = 0;
  const listeners = new Set<(a: Answer) => void>();

  function set(a: Answer, isSure: boolean): Answer {
    answer = a; sure = isSure;
    listeners.forEach(f => f(a));
    return a;
  }
  function kept(id: string): Answer | null {
    try {
      const k = JSON.parse(deps.store().getItem(KEEP_KEY) ?? "null") as { id: string; at: number; a: Answer } | null;
      return k && k.id === id && deps.now() - k.at < KEEP_MS && isYes(k.a) ? k.a : null;
    } catch { return null; }
  }
  function keep(id: string, a: Answer) {
    try {
      if (isYes(a)) deps.store().setItem(KEEP_KEY, JSON.stringify({ id, at: deps.now(), a }));
      else deps.store().removeItem(KEEP_KEY);
    } catch { /* private mode */ }
  }

  async function check(id: string, tries: number): Promise<Answer> {
    const mine = round;
    let r: Reply;
    try { r = await deps.fetchReply(); } catch { r = { ...NOBODY, sure: false }; }
    if (mine !== round) return answer ?? NOBODY;
    const a: Answer = { isAdmin: r.isAdmin, isTester: r.isAdmin || r.isTester };
    if (r.sure || isYes(a)) keep(id, a);
    set(a, r.sure);
    if (!r.sure && !isYes(a) && tries < RETRY_MS.length) {
      deps.later(() => { if (mine === round && !sure) void check(id, tries + 1); }, RETRY_MS[tries]);
    }
    return a;
  }

  /** Start again for this account (null = signed out). */
  function begin(id: string | null): Promise<Answer> {
    round++;
    who = id;
    if (!id) return Promise.resolve(set(NOBODY, true));
    const hit = kept(id);
    if (hit) return Promise.resolve(set(hit, true));
    return check(id, 0);
  }

  return {
    current: () => answer,
    ask(): Promise<Answer> {
      if (answer) return Promise.resolve(answer);
      if (!pending) {
        const mine = round;
        pending = deps.userId()
          .then(id => (mine === round ? begin(id) : answer ?? NOBODY))
          .catch(() => NOBODY)
          .finally(() => { pending = null; });
      }
      return pending;
    },
    /** Supabase said something about the login. */
    onLogin(event: string, id: string | null) {
      if (answer === null) return; // the first ask is still on its way
      if (id !== who) { void begin(id); return; }
      // SIGNED_IN also fires each time the tab is looked at again, so on its
      // own it never re-asks after a sure answer.
      if (id && !isYes(answer) && (event === "TOKEN_REFRESHED" || !sure)) void begin(id);
    },
    subscribe(f: (a: Answer) => void) { listeners.add(f); return () => { listeners.delete(f); }; },
  };
}
