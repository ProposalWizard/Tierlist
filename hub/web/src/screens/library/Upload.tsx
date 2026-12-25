/** The upload window. Opened from the library, the plan and a video's Review part. */
import { Button, Dialog } from "../../kit";
export function Upload({ onClose }: { onClose: () => void; /** Files already dropped or picked. */ files?: File[]; /** The video they belong to, when that is known. */ video?: { id: string; code: string; title: string } }) {
  return <Dialog title="Upload" onClose={onClose} foot={<Button onClick={onClose}>Close</Button>}><p>Being built.</p></Dialog>;
}
