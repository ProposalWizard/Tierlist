/** The game's line to real players' grounds. Every call answers null when the site cannot be reached: you then meet made-up clubs. */
import type { Gate, Reply } from "@/lib/royale/grounds";
const ask = async (q: object): Promise<Reply | null> => { try { const r = await fetch("/api/raiders", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(q), signal: AbortSignal.timeout(6000) }); return r.ok ? ((await r.json()) as Reply) : null; } catch { return null; } };
export const siteGate: Gate = { keep: (name, rating, ground, finds) => ask({ do: "keep", name, rating, ground, finds }), find: () => ask({ do: "find" }), revenge: (id) => ask({ do: "revenge", id }), done: (id, told, won) => ask({ do: "done", id, told, won }), news: () => ask({ do: "news" }) };
