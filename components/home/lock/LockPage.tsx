import ObjectivesToast from "@/components/ObjectivesToast";
import { pitchFont } from "@/components/star/ui/pitchFont";
import type { LockLook } from "./looks";
import type { LockProps } from "./words";
import Tunnel from "./Tunnel";
import Letter from "./Letter";
import Trailer from "./Trailer";
import Kick from "./Kick";
import { Below } from "./LockParts";
import "../home.css";
import "./lock.css";

/** One of the four attempts at the closed beta / coming soon page (looks.ts). Sign-up, places and Discord are the live ones. */
export default function LockPage({ look, ...p }: LockProps & { look: LockLook }) {
  return (
    <div className={`kh lk lk-${look} ${pitchFont.variable}`} data-lock-look={look} data-launch-mode={p.mode}>
      <ObjectivesToast />
      {look === "1" && <><Tunnel {...p} /><Below {...p} look={look} /></>}
      {look === "2" && <Letter {...p} />}
      {look === "3" && <><Trailer {...p} /><Below {...p} look={look} shots={false} /></>}
      {look === "4" && <><Kick {...p} /><Below {...p} look={look} /></>}
    </div>
  );
}
