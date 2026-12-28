/**
 * /api/admin/secret-game — words in, game settings out (lib/secretGame.ts).
 *
 *   GET                → is it switched on, and a pass. Asked about once a
 *                        minute, which also keeps this route awake.
 *   POST {words, now}  → one line, {change, ms}. Admins only: the same pass,
 *                        key and monthly limit as Talk back.
 *
 * The AI gets no tools, and its answer is only ever read as name=number lines
 * inside fixed limits.
 */
import { NextRequest } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { PASS_HEADER, readPass } from "@/lib/livePass";
import { addToTotal, bad, denied, overLimit, passAnswer } from "@/lib/liveSpend";
import { TALK } from "@/lib/liveTalk";
import { SECRET, SECRET_SYSTEM, readChange, secretText } from "@/lib/secretGame";
import { NORMAL, cleanTricks } from "@/lib/star/play3d/tricks";
import { costUsd } from "@/lib/teamRoom/claudeBot";
import { keyFor } from "@/lib/teamRoom/claudeClient";

export const dynamic = "force-dynamic";
export const maxDuration = 15;

export async function GET() {
  return (await denied()) ?? passAnswer();
}

export async function POST(req: NextRequest) {
  const pass = readPass(req.headers.get(PASS_HEADER));
  const no = pass ? null : await denied();
  if (no) return no;
  const { key } = keyFor("claude");
  if (!key) return bad("Claude is not switched on here: ANTHROPIC_API_KEY is not set in Vercel.", 503);
  const body = (await req.json().catch(() => null)) as { words?: unknown; now?: unknown } | null;
  const words = String(body?.words ?? "").replace(/\s+/g, " ").trim();
  if (!words) return bad("No words came with it.", 400);
  const over = await overLimit(pass);
  if (over) return over;

  const began = Date.now(), client = new Anthropic({ apiKey: key, timeout: SECRET.timeoutMs, maxRetries: 0 });
  try {
    const m = await client.messages.create({
      model: TALK.model, max_tokens: SECRET.maxTokens,
      // No thinking and low effort: the change has to be on screen in about 2 seconds.
      thinking: { type: "disabled" }, output_config: { effort: "low" },
      system: SECRET_SYSTEM,
      messages: [{ role: "user", content: secretText(words, { ...NORMAL, ...cleanTricks(body?.now) }) }],
    }, { signal: req.signal });
    const ms = Date.now() - began;
    const text = m.content.map((c) => (c.type === "text" ? c.text : "")).join("");
    // The answer goes at once; the spend is written down before the reply is closed (the browser stops at the line's end).
    const cost = costUsd(m.usage.input_tokens, m.usage.output_tokens);
    return new Response(new ReadableStream<Uint8Array>({
      async start(ctl) {
        ctl.enqueue(new TextEncoder().encode(`${JSON.stringify({ change: readChange(text), ms })}\n`));
        await addToTotal(cost).catch(() => {});
        try { ctl.close(); } catch { /* the browser has gone */ }
      },
    }), { headers: { "content-type": "application/x-ndjson", "cache-control": "no-store, no-transform", "x-accel-buffering": "no" } });
  } catch (e) {
    return bad(e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError ? "The key in Vercel was refused. Check ANTHROPIC_API_KEY." : "Claude could not be reached. Say it again.", 502);
  }
}
