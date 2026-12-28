/** The way to "Get the app" from anywhere in the hub. The window itself comes in a file of its own. */
import { MonitorSmartphone } from "lucide-react";
import { Suspense, useState } from "react";
import { Button } from "../../kit";
import { soon } from "../../lib/soon";
const Window = soon(() => import("./GetApp").then((m) => ({ default: m.GetApp })));
export const AppWindow = Object.assign(({ onClose }: { onClose: () => void }) => <Suspense fallback={null}><Window onClose={onClose} /></Suspense>, { get: Window.get });
export function AppButton() { const [open, setOpen] = useState(false); return <><Button icon={MonitorSmartphone} onClick={() => setOpen(true)}>Get the app</Button>{open && <AppWindow onClose={() => setOpen(false)} />}</>; }
