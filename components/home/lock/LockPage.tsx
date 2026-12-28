import { pitchFont } from "@/components/star/ui/pitchFont";
import { lockPage, type LockLook } from "./looks";
import type { LockProps } from "./words";
import Tunnel from "./Tunnel";
import Letter from "./Letter";
import Trailer from "./Trailer";
import Kick from "./Kick";
import { Below } from "./LockParts";
import "../home.css";
import "./lock.css";

/**
 * One of the four closed beta / coming soon pages (looks.ts). Sign-up, places and
 * Discord are the live ones. `test` is the look-at-it address: it shows the page
 * switcher at the bottom and brings you back to itself.
 */
export default function LockPage({ look, test = false, ...rest }: Omit<LockProps, "source" | "back"> & { look: LockLook; test?: boolean }) {
  const { slug, source } = lockPage(look);
  const p: LockProps = { ...rest, source, back: test ? `/beta/locked?look=${look}&mode=${rest.mode}` : `/beta/${slug}` };
  return (
    <div className={`kh lk lk-${look} ${pitchFont.variable}`} data-lock-look={look} data-launch-mode={p.mode}>
      {look === "1" && <Tunnel {...p} />}
      {look === "2" && <Letter {...p} />}
      {look === "3" && <Trailer {...p} />}
      {look === "4" && <Kick {...p} />}
      <Below {...p} look={look} shots={look !== "3"} test={test} />
    </div>
  );
}
