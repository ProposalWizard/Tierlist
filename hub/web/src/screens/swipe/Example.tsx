/** Saved examples shown somewhere else: beside a script, on a whiteboard. */
import type { SwipeView } from "../../../../shared/types";
import { Button, Dialog, Thumb } from "../../kit";
/** One example, small. Tapping it opens the example over the page (what Claude saw, and the video itself). */
export function ExampleCard({ swipe }: { swipe: SwipeView; /** Shows a "take it off" button. */ onRemove?: () => void }) {
  return <figure className="stack"><Thumb src={swipe.thumb ?? swipe.thumbUrl} title={swipe.title} kind={swipe.kind} /><figcaption><b>{swipe.title}</b>{swipe.read && <p className="s dim">{swipe.read.hook}</p>}</figcaption></figure>;
}
/** Picks examples from the swipe file. */
export function PickExamples({ onClose }: { /** Already picked: these are shown ticked. */ picked: string[]; onPick: (id: string, on: boolean) => void; onClose: () => void }) {
  return <Dialog title="Pick examples" onClose={onClose} wide foot={<Button go onClick={onClose}>Done</Button>}><p>Being built.</p></Dialog>;
}
