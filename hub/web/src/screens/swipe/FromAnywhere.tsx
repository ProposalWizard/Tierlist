/** How to save from a phone's share menu or from any page on a computer. Each is set up once. */
import { Download, KeyRound, Smartphone } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button, ButtonLink, CopyButton, Dialog, Seg } from "../../kit";
import { changeBook } from "../../lib/hub";
import { useInstall } from "../../lib/install";
import { useMe, useSpace } from "../../lib/me";
import css from "./from.module.css";

type On = "iphone" | "android" | "computer";
const here = (): On => { const a = navigator.userAgent; return /iPhone|iPad|iPod/.test(a) || (/Macintosh/.test(a) && navigator.maxTouchPoints > 1) ? "iphone" : /Android/.test(a) ? "android" : "computer"; };
export function FromAnywhere({ onClose }: { onClose: () => void }) {
  const [on, setOn] = useState<On>(here);
  return (
    <Dialog title="Save from any page" onClose={onClose} foot={<Button go onClick={onClose}>Done</Button>}>
      <Seg label="Your device" value={on} onValue={setOn} options={[{ value: "android", label: "Android" }, { value: "computer", label: "Computer" }, { value: "iphone", label: "iPhone" }]} />
      {on === "iphone" ? <IPhone /> : on === "android" ? <Android /> : <Computer />}
    </Dialog>
  );
}
const Steps = ({ children }: { children: ReactNode }) => <ol className={css.steps}>{children}</ol>;
/** One line to copy: an address or a key. */
const Line = ({ text, says, secret }: { text: string; says?: string; /** Long and not for reading: on one line, cut off. */ secret?: boolean }) => <span className={css.line}><code className={secret ? "cut" : undefined}>{text}</code><CopyButton text={text} says={says} small /></span>;

function IPhone() {
  return (
    <>
      <p>Set it up once, in the <b>Shortcuts</b> app that is already on your iPhone.</p>
      {/* The Share Sheet is turned on before the first action is added: that action then takes what was shared by itself. */}
      <Steps>
        <li>Open <b>Shortcuts</b> and tap <b>+</b>. Tap the name at the top and call it <b>Save to hub</b>.</li>
        <li>Tap <b>ⓘ</b> and turn on <b>Show in Share Sheet</b>.</li>
        <li>Search for <b>Get URLs from Input</b> and tap it.</li>
        <li>Search for the action <b>URL</b> and tap it. Paste this in its box, then tap <b>URLs</b> above the keyboard.<Line text={`${location.origin}/save?url=`} /></li>
        <li>Search for <b>Open URLs</b> and tap it.</li>
      </Steps>
      <p>Then, in TikTok, YouTube or any app: <b>Share</b>, <b>More</b>, and <b>Save to hub</b> at the end of the list.</p>
    </>
  );
}
function Android() {
  const app = matchMedia("(display-mode: standalone)").matches, install = useInstall();
  return (
    <>
      <p>{app ? "You have the app already." : "Put this site on your phone once."} Then it's <b>Share</b>, <b>Content hub</b> in TikTok, YouTube or any app.</p>
      {app ? null : install && here() === "android" ? <Button icon={Smartphone} onClick={() => void install()}>Put it on this phone</Button> : <Steps>
        <li>Open this site in <b>Chrome</b> on your phone.<Line text={location.origin} /></li>
        <li>Tap <b>⋮</b>, then <b>Add to Home screen</b>, then <b>Install</b>.</li>
      </Steps>}
    </>
  );
}
function Computer() {
  const space = useSpace(), { person } = useMe(), [line, setLine] = useState<string | null>(null), [busy, setBusy] = useState(false);
  // One line holds both the address and the key, so there is only one thing to copy.
  const make = async () => { setBusy(true); const k = await changeBook("keys.create", { space: space.id, label: `${person.name}'s browser button`, kind: "browser" }); setBusy(false); if (k) setLine(`${location.origin}#${k.key}`); };
  return (
    <>
      <p>A <b>Save</b> button for Chrome or Edge. It saves the page you're on, with frames of its video for Claude.</p>
      <Steps>
        <li><ButtonLink icon={Download} href={`${location.origin}/save-button.zip`} download="save-button.zip">Get the button</ButtonLink><span>Unpack it, and keep the folder.</span></li>
        <li>Open this page in your browser and turn on <b>Developer mode</b>.<Line text={/Edg\//.test(navigator.userAgent) ? "edge://extensions" : "chrome://extensions"} /></li>
        <li>Press <b>Load unpacked</b> and pick the folder.</li>
        <li>Its own page opens. Paste this there, press <b>Check it works</b> and then <b>Allow</b>. It saves to {space.name}.{line ? <><Line secret text={line} says="Copied. Paste it on the button's page." /><span className="dim s">It's shown only now. It can save examples and nothing else.</span></> : <Button icon={KeyRound} busy={busy} onClick={() => void make()}>Make my key</Button>}</li>
      </Steps>
      <p>Then press it on any page. TikTok, YouTube, Instagram, Facebook and X also get a small <b>Save</b> on the video.</p>
    </>
  );
}
