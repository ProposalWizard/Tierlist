/**
 * The game hub's Claude connector. The address carries a private key made on
 * /admin/hub; a wrong key is a 404. POST only (no stream, no session).
 */
import { NextResponse } from "next/server";
import { handle, type Rpc } from "@/lib/hub/mcp";
import { storeForKey } from "@/lib/hub/server";

export const dynamic = "force-dynamic";

export async function POST(req: Request, { params }: { params: { key: string } }) {
  const store = await storeForKey(params.key);
  if (!store) return NextResponse.json({ error: "Not found" }, { status: 404 });
  let msg: Rpc;
  try { msg = await req.json(); } catch { return NextResponse.json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Bad JSON" } }, { status: 400 }); }
  const reply = await handle(store, msg);
  return reply ? NextResponse.json(reply) : new NextResponse(null, { status: 202 });
}

export const GET = () => new NextResponse(null, { status: 405, headers: { Allow: "POST" } });
