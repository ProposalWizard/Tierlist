/**
 * /api/admin/live-share/talk — "Talk back" on a live share (lib/liveTalk.ts).
 *
 *   GET          is it switched on, this month's spend, and a pass
 *                (lib/livePass.ts). A share asks about once a minute, which
 *                also keeps this route awake, so no answer waits for it to
 *                start up.
 *   POST (form)  question, name, at, windowMs, lines (JSON), times (JSON),
 *                strip (JSON), page, jobs, picture × 1–4. Answers with plain
 *                text as it is written, so the browser can start talking after
 *                the first sentence. A last line "JOB: …" is a change for the
 *                build chat (lib/liveTalk.ts splitJob).
 *
 * Admins only. The AI gets no tools: it can only write words back. The key is
 * the Team room's ANTHROPIC_API_KEY (Vercel only). Nothing sent here is kept
 * except the month's running total, in one team_bot_posts row.
 */
import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { isAdmin } from "@/lib/admin";
import { offlineDevPlayEnabled } from "@/lib/star/devMode";
import { cleanLines, cleanPage } from "@/lib/liveShare";
import { PASS_HEADER, PASS_MS, makePass, readPass } from "@/lib/livePass";
import { TALK, TALK_SYSTEM, talkText, type TalkAsk } from "@/lib/liveTalk";
import { CLAUDE_BOT, costUsd, gbp, monthOf, pounds } from "@/lib/teamRoom/claudeBot";
import { keyFor } from "@/lib/teamRoom/claudeClient";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

const MAX_PICTURE_BYTES = 1_500_000;
const bad = (error: string, status: number) => NextResponse.json({ error }, { status });

async function denied(): Promise<NextResponse | null> {
  if (offlineDevPlayEnabled()) return null;
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user && (await isAdmin(user.id))) return null;
  } catch { /* fall through */ }
  return bad("Admins only.", 403);
}

/* ── The month's running total ── */

type Total = { month: string; usd: number; replies: number };
let local: Total | null = null; // a local dev copy with no storage key counts in memory
/** The newest total this running copy knows, on top of what the pass says. */
let known: Total | null = null;

const db = (): SupabaseClient | null => (process.env.SUPABASE_SERVICE_ROLE_KEY ? createServiceClient() : null);

async function readTotal(): Promise<Total> {
  const month = monthOf(Date.now()), none = { month, usd: 0, replies: 0 };
  const sb = db();
  if (!sb) {
    if (!offlineDevPlayEnabled()) throw new Error("no storage key");
    return local?.month === month ? local : none;
  }
  const { data, error } = await sb.from("team_bot_posts").select("meta").eq("bot", TALK.tallyBot).order("id", { ascending: false }).limit(1);
  if (error) throw new Error(error.message);
  const m = data?.[0]?.meta as Partial<Total> | undefined;
  return m?.month === month ? { month, usd: Number(m.usd) || 0, replies: Number(m.replies) || 0 } : none;
}

async function addToTotal(usd: number): Promise<void> {
  const t = await readTotal();
  const next = { month: t.month, usd: Math.round((t.usd + usd) * 1e6) / 1e6, replies: t.replies + 1 };
  known = next;
  const sb = db();
  if (!sb) { local = next; return; }
  const { data, error } = await sb.from("team_bot_posts").insert({
    bot: TALK.tallyBot, channel: CLAUDE_BOT.settingsChannel, title: `Live share talk ${next.month}`, body: "", url: null, everyone: false, meta: { kind: "tally", ...next },
  }).select("id").single();
  if (error) throw new Error(error.message);
  await sb.from("team_bot_posts").delete().eq("bot", TALK.tallyBot).lt("id", (data as { id: number }).id);
}

export async function GET() {
  const no = await denied();
  if (no) return no;
  const on = !!keyFor("claude").key;
  const t = await readTotal().catch(() => null);
  return NextResponse.json({
    on, spent: t ? `${pounds(gbp(t.usd))} of ${pounds(TALK.capGbp)} this month` : null,
    pass: makePass(monthOf(Date.now()), t ? t.usd : null), passMs: PASS_MS,
  }, { headers: { "cache-control": "no-store" } });
}

export async function POST(req: NextRequest) {
  const pass = readPass(req.headers.get(PASS_HEADER));
  const no = pass ? null : await denied();
  if (no) return no;
  const { key } = keyFor("claude");
  if (!key) return bad("Talk back is not switched on: ANTHROPIC_API_KEY is not set in Vercel.", 503);

  let form: FormData;
  try { form = await req.formData(); } catch { return bad("Couldn't read what was sent.", 400); }
  const question = String(form.get("question") ?? "").slice(0, 600);
  const name = String(form.get("name") ?? "").replace(/[^A-Za-z ]/g, "").slice(0, 20) || "They";
  const at = Math.max(0, Number(form.get("at")) || 0);
  const windowMs = Math.min(TALK.maxWindowMs, Math.max(5000, Number(form.get("windowMs")) || TALK.windowMs));
  const json = (k: string): unknown => { try { return JSON.parse(String(form.get(k) ?? "[]")); } catch { return []; } };
  const pictures = form.getAll("picture").filter((p): p is File => p instanceof Blob && p.size > 0 && p.size <= MAX_PICTURE_BYTES).slice(-TALK.maxPictures);
  if (!pictures.length) return bad("No picture of the screen came with it. Ask again.", 400);
  const timesRaw = json("times");
  const times = (Array.isArray(timesRaw) ? timesRaw.map((x) => Math.max(0, Number(x) || 0)) : []).slice(-pictures.length);

  // The limit is checked before every call: from the pass (at most four minutes old, plus what this copy
  // has added since), or read now. If it can't be read, no call is made.
  let usd = pass?.usd ?? null;
  if (usd == null || pass?.month !== monthOf(Date.now())) {
    try { usd = (await readTotal()).usd; } catch { return bad("Couldn't check this month's limit, so I didn't ask. Try again.", 503); }
  }
  if (known?.month === monthOf(Date.now())) usd = Math.max(usd, known.usd);
  if (gbp(usd) >= TALK.capGbp) return bad(`This month's talk back limit is reached (${pounds(TALK.capGbp)}). It starts again on the 1st.`, 429);

  const images = await Promise.all(pictures.map(async (p) => ({
    type: "image" as const, source: { type: "base64" as const, media_type: p.type === "image/webp" ? "image/webp" as const : "image/jpeg" as const, data: Buffer.from(await p.arrayBuffer()).toString("base64") },
  })));
  const s = json("strip") as Partial<NonNullable<TalkAsk["strip"]>> | null;
  const strip = s && typeof s === "object" && Number(s.count) > 1 && Number(s.index) >= 0 && Number(s.index) < pictures.length
    ? { index: Math.floor(Number(s.index)), from: Math.max(0, Number(s.from) || 0), to: Math.max(0, Number(s.to) || 0), count: Math.min(64, Math.floor(Number(s.count))) } : null;
  const text = talkText({
    question, name, at, windowMs, lines: cleanLines(json("lines")), pictureTimes: times, strip,
    page: cleanPage(String(form.get("page") ?? "")), jobs: String(form.get("jobs") ?? "").slice(0, 1500),
  });
  const client = new Anthropic({ apiKey: key, timeout: TALK.timeoutMs, maxRetries: 1 });
  const stream = client.messages.stream({
    model: TALK.model,
    max_tokens: TALK.maxTokens,
    // No thinking and low effort: a spoken answer has to start quickly.
    thinking: { type: "disabled" },
    output_config: { effort: "low" },
    system: TALK_SYSTEM,
    messages: [{ role: "user", content: [...images, { type: "text", text }] }],
  }, { signal: req.signal });

  const enc = new TextEncoder();
  const events = stream[Symbol.asyncIterator]();
  // Wait for the first event, so a refused key or a busy service is a clear message and not an empty answer.
  let first: IteratorResult<Anthropic.MessageStreamEvent>;
  try { first = await events.next(); } catch (e) { return bad(plain(e), 502); }

  let input = 0, output = 0;
  const body = new ReadableStream<Uint8Array>({
    async start(ctl) {
      const put = (s: string) => { try { ctl.enqueue(enc.encode(s)); } catch { /* the browser has gone */ } };
      try {
        for (let r = first; !r.done; r = await events.next()) {
          const ev = r.value;
          if (ev.type === "message_start") input = ev.message.usage.input_tokens;
          else if (ev.type === "content_block_delta" && ev.delta.type === "text_delta") put(ev.delta.text);
          else if (ev.type === "message_delta") {
            output = ev.usage.output_tokens;
            if (ev.delta.stop_reason === "refusal") put("I can't help with that one.");
          }
        }
      } catch { /* cut off part way: what was said stands */ }
      // Counted before the reply is closed. Cut off early, the full length is counted: over, never under.
      await addToTotal(costUsd(input || 8000, output || TALK.maxTokens)).catch(() => {});
      try { ctl.close(); } catch { /* already closed */ }
    },
    cancel() { stream.abort(); },
  });
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store, no-transform", "x-accel-buffering": "no" } });
}

/** A plain reason, never the service's own text. */
function plain(e: unknown): string {
  if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) return "The key in Vercel was refused. Check ANTHROPIC_API_KEY.";
  if (e instanceof Anthropic.RateLimitError) return "The AI service is busy. Ask again in a minute.";
  if (e instanceof Anthropic.APIConnectionError) return "The AI service could not be reached. Ask again.";
  if (e instanceof Anthropic.BadRequestError || e instanceof Anthropic.NotFoundError) return "The AI service did not accept the question.";
  return "The AI service had a problem. Ask again.";
}
