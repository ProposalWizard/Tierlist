/** The picture a chat app shows for a shared career (X30, Harry 30 Dec 2026). Next puts it on the page's link by itself. */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { kitsOf } from "@/lib/star/kits";
import { legendPicture, LEGEND_PICTURE } from "@/lib/star/share/legendPicture";
import { readShare } from "./readShare";

export const runtime = "nodejs";
export const alt = "A football career in Road to the Golden Ball";
export const size = LEGEND_PICTURE;
export const contentType = "image/png";

export default async function Image({ params }: { params: { code: string } }) {
  const got = await readShare(params.code);
  const kit = got?.club ? kitsOf(got.club).home : { shirt: "#fbbf24", trim: "#ffffff" };
  const [font, bg] = await Promise.all([
    readFile(join(process.cwd(), "lib/star/share/Inter-ExtraBold.otf")).catch(() => null),
    readFile(join(process.cwd(), "lib/star/share/legend-bg.jpg")).catch(() => null),
  ]);
  return new ImageResponse(legendPicture(got?.facts ?? null, kit, bg && `data:image/jpeg;base64,${bg.toString("base64")}`), {
    ...size,
    ...(font ? { fonts: [{ name: "Inter", data: font, weight: 800 as const, style: "normal" as const }] } : {}),
    // A finished career does not change; an hour, so a link that is stopped soon loses its picture too.
    headers: { "Cache-Control": "public, max-age=3600, s-maxage=3600" },
  });
}
