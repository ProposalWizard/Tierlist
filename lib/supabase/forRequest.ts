/**
 * lib/supabase/forRequest.ts: whose request is this? For the career save routes only
 * (app/api/star/career/**), which the website AND the phone app use (card C4).
 *
 *  - The website: the login is in its cookies, exactly as before.
 *  - The phone app (lib/app/backup.ts): no cookies, the same Supabase login in an
 *    "Authorization: Bearer" header. Supabase checks it on every request, and the
 *    database's own rules still apply: it opens that player's saves and no others.
 */
import { createClient as createPlain } from "@supabase/supabase-js";
import { createClient } from "./server";

type Db = Awaited<ReturnType<typeof createClient>>;

export async function createClientFor(req: Request): Promise<Db> {
  const jwt = /^Bearer\s+(\S+)$/i.exec(req.headers.get("authorization") ?? "")?.[1];
  if (!jwt) return createClient();
  const db = createPlain(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers: { Authorization: `Bearer ${jwt}` }, fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
  });
  const ask = db.auth.getUser.bind(db.auth);
  db.auth.getUser = () => ask(jwt);
  return db as unknown as Db;
}
