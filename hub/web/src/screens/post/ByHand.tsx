/** One post a person makes by hand: the file, the words to copy, the link to paste back. */
import type { PostView } from "../../../../shared/types";
import { Button, Dialog } from "../../kit";
export function ByHand({ onClose }: { post: PostView; /** Which account of the post. */ targetId: string; onClose: () => void }) {
  return <Dialog title="Post this by hand" onClose={onClose} foot={<Button onClick={onClose}>Close</Button>}><p>Being built.</p></Dialog>;
}
