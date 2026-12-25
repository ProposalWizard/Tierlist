/** How to save from a phone or from any page. Being filled in next. */
import { Button, Dialog } from "../../kit";
export function FromAnywhere({ onClose }: { onClose: () => void }) { return <Dialog title="Save from any page" wide onClose={onClose} foot={<Button go onClick={onClose}>Done</Button>}><p>Soon.</p></Dialog>; }
