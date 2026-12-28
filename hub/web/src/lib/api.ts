/** Talks to the hub's server. Screens never call fetch: they use useQ, useAct and useAsk from ./hub. */
import type { Trouble } from "../../../worker/core/kit";

export type Code = Trouble | "net";
export class HubError extends Error {
  readonly code: Code;
  constructor(code: Code, message: string) { super(message); this.name = "HubError"; this.code = code; }
}
/** Any error as one plain sentence. */
export const saying = (e: unknown): string => (e instanceof HubError ? e.message : "Something went wrong. Try again in a moment.");

let signedOut: (() => void) | null = null;
export const onSignedOut = (fn: () => void) => { signedOut = fn; };
let refused: (() => void) | null = null;
/** The hub said no: this page may have an old idea of what this person may do here. */
export const onRefused = (fn: () => void) => { refused = fn; };

/** How many questions and changes are on their way. */
export const going = { n: 0 };
export async function call<V>(path: string, body?: unknown, o: { quiet?: boolean } = {}): Promise<{ value: V; changed: string[] }> { going.n++; try { return await send<V>(path, body, o); } finally { going.n--; } }
async function send<V>(path: string, body: unknown, o: { quiet?: boolean }): Promise<{ value: V; changed: string[] }> {
  let r: Response;
  try {
    r = await fetch(path, body === undefined ? { signal: AbortSignal.timeout(30_000) } : { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(60_000) });
  } catch { throw new HubError("net", navigator.onLine ? "The hub did not answer. Try again in a moment." : "You're offline. This will work again when you're back."); }
  const j = (await r.json().catch(() => null)) as { value?: V; changed?: string[]; code?: Trouble; message?: string } | null;
  if (r.ok && j) return { value: j.value as V, changed: j.changed ?? [] };
  const e = new HubError(j?.code ?? "bad", j?.message ?? "Something went wrong. Try again in a moment.");
  if (e.code === "login" && !o.quiet) signedOut?.();
  if (e.code === "no" && /^\/api\/(s|hub)\//.test(path)) refused?.();
  throw e;
}
