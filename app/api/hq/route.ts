/** The hub screen's data and its two buttons (make my connector address, answer a yes/no). Admins only. */
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { isAdmin } from "@/lib/admin";
import { newKey, screens, storeForUser } from "@/lib/hub/server";
import { answerTitle, asPerson, openJobs, questions } from "@/lib/hub/jobs";

export const dynamic = "force-dynamic";

async function who() {
  const { data: { user } } = await (await createClient()).auth.getUser();
  if (!user || !(await isAdmin(user.id))) return null;
  const store = await storeForUser(user.id);
  return store ? { userId: user.id, store } : null;
}
const no = () => NextResponse.json({ error: "Sign in as Harry, Mikey or Leo (pick your name in the Team room first)." }, { status: 403 });

export async function GET() {
  const me = await who();
  if (!me) return no();
  try {
    const { store } = me;
    const [tasks, pushed, areas, working, wall] = await Promise.all([store.tasks(), store.pushed(), store.areas(), store.nows(), screens()]);
    return NextResponse.json({ me: store.me, working, jobs: openJobs(tasks, pushed), questions: questions(tasks), screens: wall, ...areas }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const me = await who();
  if (!me) return no();
  const body = (await req.json().catch(() => ({}))) as { action?: string; id?: number; yes?: boolean; owner?: string; title?: string };
  if (body.action === "connector") {
    const key = await newKey(me.userId);
    return NextResponse.json({ url: `${new URL(req.url).origin}/api/hub/mcp/${key}` });
  }
  if (body.action === "add") {
    const owner = asPerson(body.owner), title = String(body.title ?? "").trim().slice(0, 200);
    if (!owner || !title) return NextResponse.json({ error: "Pick a person and write the job." }, { status: 400 });
    await me.store.insert({ owner, made_by: me.store.me, title });
    return NextResponse.json({ ok: true });
  }
  if (body.action === "answer") {
    // Only the person who was asked can answer.
    const sb = createServiceClient();
    const q = questions(await me.store.tasks()).find((x) => x.id === body.id && x.from === me.store.me && x.answer === null);
    if (!q) return NextResponse.json({ error: "That question is not yours, or is answered." }, { status: 404 });
    const { error } = await sb.from("team_tasks").update({ title: answerTitle(`[yes?] ${q.text}`, body.yes === true), done_at: new Date().toISOString() }).eq("id", q.id);
    return error ? NextResponse.json({ error: "Could not save." }, { status: 500 }) : NextResponse.json({ ok: true });
  }
  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}
