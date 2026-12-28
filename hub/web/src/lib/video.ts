import type { VideoCard } from "../../../shared/types";

/** Where a tap on a video leads: to the part that matters at its stage. An idea opens on its script, one to look at on the player, a finished one on its post, one that is out on where it is and how it does. */
export const videoHref = (v: Pick<VideoCard, "id" | "stage" | "latest">) => `/video/${v.id}${v.stage === "posted" || v.stage === "scheduled" || (v.stage === "ready" && v.latest) ? "?tab=post" : v.stage === "review" && v.latest ? "?tab=review" : ""}`;
