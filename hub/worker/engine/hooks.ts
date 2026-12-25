/** Sends what happened to Slack or any other service that takes a web address. */
import { createHmac } from "node:crypto";
import { one } from "../core/db";
import { eventName, whoDid } from "../../shared/lists";
import type * as T from "../../shared/types";
import type { Engine, Handler } from "./engine";

export function eventLink(e: Pick<Engine, "env" | "space">, ev: Pick<T.EventRow, "videoId" | "postId" | "kind" | "data">): string {
  const base = `${e.env.SITE}/${e.space.handle}`; return ev.videoId ? `${base}/video/${ev.videoId}${ev.postId ? "?tab=post" : (ev.kind === "note_added" && !ev.data?.jot) || ev.kind === "version_added" ? "?tab=review" : ""}` : ev.data?.swipeId ? `${base}/swipe?open=${String(ev.data.swipeId)}` : ev.kind === "account_lost" || ev.kind === "account_added" ? `${base}/accounts` : ev.kind === "hit" || ev.kind === "read_written" ? `${base}/results` : `${base}/plan`;
}
export const hookSend: Handler = async (e, j) => {
  const [id, n] = j.key.split(":") as [string, string], h = one<{ url: string; format: string; isOn: number }>(e.db, "SELECT url,format,isOn FROM hooks WHERE id=?", id); if (!h || (!h.isOn && n !== "0")) return;
  const ev = n === "0" ? { id: 0, at: e.now, kind: "test", by: "hub", via: "system" as const, label: null, text: "This is a test from the content hub. It works.", videoId: null, postId: null, accountId: null, data: null } : e.t.events.get(Number(n)); if (!ev) return;
  const who = whoDid(ev, (id) => e.t.people.get(id)?.name ?? "The hub"), title = eventName(ev) ?? "Test", link = eventLink(e, ev), esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const body = JSON.stringify(h.format === "slack" ? { text: `*${esc(title)}*: ${esc(ev.text ?? "")}\n<${link}|Open in the hub> · ${esc(who)}` } : { id: `${e.space.id}-${ev.id}`, profile: e.space.handle, event: ev.kind, title, text: ev.text, who, at: new Date(ev.at).toISOString(), link, videoId: ev.videoId, postId: ev.postId });
  const r = await e.fetch(h.url, { method: "POST", headers: { "content-type": "application/json", "x-hub-event": ev.kind, "x-hub-signature": `sha256=${createHmac("sha256", createHmac("sha256", e.env.HUB_SECRET).update(`hook/${id}`).digest("hex")).update(body).digest("hex")}` }, body, redirect: "manual" }, 15).catch(() => null);
  const said = r?.status ?? "no answer"; await r?.body?.cancel();
  // A test says at once how it went. A real message is tried again for half an hour, and the settings page says so meanwhile.
  if (!r?.ok && n !== "0" && j.tries < 4) { e.do("hook.sent", { id, state: `Trying again (${said})` }); throw new Error(`hook ${said}`); } e.do("hook.sent", { id, state: r?.ok ? "Delivered" : `Not delivered (${said})` });
};
