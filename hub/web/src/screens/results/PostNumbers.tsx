/** Everything about one live post: its numbers, how it grew, how it did against the normal for its account. */
import { Button, Dialog } from "../../kit";
export function PostNumbers({ onClose }: { /** The id of the published post. */ id: string; onClose: () => void }) {
  return <Dialog title="How it did" onClose={onClose} wide foot={<Button onClick={onClose}>Close</Button>}><p>Being built.</p></Dialog>;
}
