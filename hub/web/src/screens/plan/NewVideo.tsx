/** The "New video" window. Opened from the plan, the swipe file ("Make ours"), the calendar ("Plan something") and the library. */
import type { ArgsOf } from "../../lib/hub";
import { Button, Dialog } from "../../kit";
/** What is already filled in: a day from the calendar, an example from the swipe file. */
export type Start = Partial<Pick<ArgsOf<"video.create">, "title" | "kind" | "hook" | "series" | "audience" | "who" | "planDate" | "planTime" | "note" | "swipeId">>;
export function NewVideo({ onClose }: { onClose: () => void; start?: Start; /** Called with the new video. Without it the new video's page opens. */ onMade?: (v: { id: string; code: string; title: string }) => void }) {
  return <Dialog title="New video" onClose={onClose} foot={<Button onClick={onClose}>Close</Button>}><p>Being built.</p></Dialog>;
}
