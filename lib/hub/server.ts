/**
 * Game hub: the hands (database and GitHub). Server only.
 * No new tables: jobs live in team_tasks; each person's connector key (hashed)
 * and "what I'm on" line live in their own account's app_metadata.
 */
import { createHash, randomBytes } from "node:crypto";
import { createServiceClient } from "@/lib/supabase/service";
import { BUNDLED_JOBS } from "@/lib/teamRoom/config";
import { fetchTeamJobs, type TeamJob } from "@/lib/teamRoom/jobs";
import { areaViews, type Change } from "./areas";
import { asPerson, type Now } from "./jobs";
import type { HubStore } from "./mcp";
import { KEEP_PER_PERSON, parseScreen, screenFile, type Screen } from "./screens";
import { TEAM_PEOPLE } from "@/lib/teamRoom/config";
import type { TeamPerson } from "@/lib/teamRoom/config";

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

/** The three team accounts, with their app_metadata. Admins only. */
async function members() {
  const sb = createServiceClient();
  const [{ data: rows, error }, { data: admins }] = await Promise.all([
    sb.from("team_members").select("user_id, person"),
    sb.from("user_roles").select("user_id").eq("is_admin", true),
  ]);
  if (error) throw new Error("Could not read the team list.");
  const isAdmin = new Set((admins ?? []).map((a) => a.user_id));
  return Promise.all((rows ?? []).filter((r) => isAdmin.has(r.user_id)).map(async (r) => {
    const { data } = await sb.auth.admin.getUserById(r.user_id);
    return { userId: r.user_id as string, person: asPerson(r.person) as TeamPerson, meta: (data.user?.app_metadata ?? {}) as { hubKey?: string; hubNow?: Now | null } };
  }));
}

/** A new private connector key for this account; only its hash is kept, and the old one stops working. */
export async function newKey(userId: string): Promise<string> {
  const key = randomBytes(24).toString("base64url");
  const { error } = await createServiceClient().auth.admin.updateUserById(userId, { app_metadata: { hubKey: sha256(key) } });
  if (error) throw new Error("Could not save the key.");
  return key;
}

const repo = () => process.env.GITHUB_REPO?.trim() || "ProposalWizard/Tierlist";
const files = new Map<string, string[]>();
let changes: { at: number; data: Change[]; problem: string | null } | null = null;

async function gh<T>(path: string): Promise<T> {
  const token = process.env.GITHUB_TOKEN?.trim();
  const r = await fetch(`https://api.github.com/repos/${repo()}/${path}`, {
    cache: "no-store",
    headers: { Accept: "application/vnd.github+json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  if (!r.ok) throw new Error(`GitHub answered ${r.status}.`);
  return r.json() as Promise<T>;
}

/** The last 7 days' changes on main and each person's branch (kept 10 minutes; a commit's files are asked once). */
async function weekOfChanges() {
  if (changes && Date.now() - changes.at < 10 * 60_000) return changes;
  type C = { sha: string; html_url: string; parents: unknown[]; commit: { message: string; committer: { date: string } } };
  const since = new Date(Date.now() - 7 * 86_400_000).toISOString();
  let problem: string | null = null;
  const lists = await Promise.all(["main", "Harry", "Mikey", "Leo"].map((b) =>
    gh<C[]>(`commits?sha=${b}&since=${since}&per_page=30`).catch((e: Error) => { problem = e.message; return [] as C[]; })));
  const unique = new Map(lists.flat().filter((c) => c.parents.length < 2).map((c) => [c.sha, c]));
  const newest = Array.from(unique.values()).sort((a, b) => b.commit.committer.date.localeCompare(a.commit.committer.date)).slice(0, 40);
  const data = await Promise.all(newest.map(async (c) => {
    if (!files.has(c.sha)) {
      try { files.set(c.sha, ((await gh<{ files?: { filename: string }[] }>(`commits/${c.sha}`)).files ?? []).map((f) => f.filename)); }
      catch (e) { problem = (e as Error).message; }
    }
    return { sha: c.sha, title: c.commit.message.split("\n")[0], at: c.commit.committer.date, url: c.html_url, files: files.get(c.sha) ?? [] };
  }));
  changes = { at: Date.now(), data, problem };
  return changes;
}

const pushedJobs = async (): Promise<TeamJob[]> => (await fetchTeamJobs({
  fetch: (url, init) => fetch(url, { ...init, cache: "no-store" }),
  bundled: BUNDLED_JOBS,
  token: process.env.GITHUB_TOKEN?.trim() || null,
  repo: repo(),
})).jobs;

const BUCKET = "tierlist-images";
const byNewest = { limit: 100, sortBy: { column: "name", order: "desc" } };

/** Each person's newest screens, newest first. */
export async function screens(): Promise<Screen[]> {
  const bucket = createServiceClient().storage.from(BUCKET);
  const lists = await Promise.all(TEAM_PEOPLE.map(async (p) => {
    const { data } = await bucket.list(`hub/${p}`, byNewest);
    return (data ?? []).slice(0, KEEP_PER_PERSON)
      .map((f) => parseScreen(p, f.name, bucket.getPublicUrl(`hub/${p}/${f.name}`).data.publicUrl))
      .filter((s): s is Screen => !!s);
  }));
  return lists.flat().sort((a, b) => b.at.localeCompare(a.at));
}

function storeFor(me: TeamPerson, userId: string): HubStore {
  const sb = createServiceClient();
  return {
    me,
    async tasks() {
      const { data, error } = await sb.from("team_tasks").select("id, owner, made_by, title, done_at, created_at").order("id", { ascending: false }).limit(500);
      if (error) throw new Error("Could not read the jobs.");
      return data ?? [];
    },
    pushed: pushedJobs,
    async areas() { const c = await weekOfChanges(); return { areas: areaViews(c.data), problem: c.problem }; },
    async nows() { return Object.fromEntries((await members()).filter((m) => m.meta.hubNow).map((m) => [m.person, m.meta.hubNow!])); },
    async setNow(now) {
      const { error } = await sb.auth.admin.updateUserById(userId, { app_metadata: { hubNow: now } });
      if (error) throw new Error("Could not update the hub.");
    },
    async insert(row) { const { error } = await sb.from("team_tasks").insert(row); if (error) throw new Error("Could not save that."); },
    async newScreen(area, title, ext) {
      const bucket = sb.storage.from(BUCKET);
      // Only this person's own hub folder is ever tidied.
      const { data: had } = await bucket.list(`hub/${me}`, byNewest);
      const old = (had ?? []).slice(KEEP_PER_PERSON - 1).map((f) => `hub/${me}/${f.name}`);
      if (old.length) await bucket.remove(old);
      const { data, error } = await bucket.createSignedUploadUrl(`hub/${me}/${screenFile(area, title, ext, Date.now())}`);
      if (error || !data) throw new Error("Could not make an upload address.");
      return { uploadUrl: data.signedUrl };
    },
    async setDone(id, done_at) { const { error } = await sb.from("team_tasks").update({ done_at }).eq("id", id); if (error) throw new Error("Could not tick it."); },
  };
}

/** Whose connector this is, or null. */
export async function storeForKey(key: string): Promise<HubStore | null> {
  if (!/^[A-Za-z0-9_-]{32}$/.test(key)) return null;
  const hash = sha256(key);
  const m = (await members()).find((x) => x.meta.hubKey === hash);
  return m ? storeFor(m.person, m.userId) : null;
}

/** The same store for a signed-in team admin (the screen), or null if the account has no team name. */
export async function storeForUser(userId: string): Promise<HubStore | null> {
  const m = (await members()).find((x) => x.userId === userId);
  return m ? storeFor(m.person, m.userId) : null;
}
