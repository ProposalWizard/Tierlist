/** What each part of a video page (Script, Whiteboard, Review, Post) is given. */
import type { ResultOf } from "../../lib/hub";
export type VideoData = ResultOf<"video.get">;
export interface VideoPart { data: VideoData; /** Opens another part of the same video. */ go: (part: "script" | "board" | "review" | "post") => void; /** Opens the upload window with these files, for this video. */ upload: (files: File[]) => void }
