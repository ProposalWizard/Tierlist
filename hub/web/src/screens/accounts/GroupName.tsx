/** Makes a group or gives one a new name. */
import { useState } from "react";
import type { Group } from "../../../../shared/types";
import { Button, Dialog, Field, Input } from "../../kit";
import { useAct } from "../../lib/hub";

export function GroupName({ group, onClose, onMade }: { group?: Group; onClose: () => void; onMade?: (g: Group) => void }) {
  const [name, setName] = useState(group?.name ?? ""), [why, setWhy] = useState<string | null>(null), save = useAct("group.save", { failed: setWhy, done: (g) => (onMade ?? onClose)(g) });
  return (
    <Dialog title={group ? "Rename the group" : "New group"} onClose={onClose} onSubmit={() => (name.trim() ? void save.run({ id: group?.id, name: name.trim() }) : setWhy("Give it a name."))} foot={<><Button onClick={onClose}>Cancel</Button><Button go submit busy={save.busy}>{group ? "Rename" : "Make the group"}</Button></>}>
      <Field label="Name" error={why} help={group ? undefined : "For accounts that get the same videos, or that belong together."}><Input autoFocus value={name} onValue={(v) => { setName(v); setWhy(null); }} maxLength={60} placeholder={group ? undefined : "Roblox"} bad={!!why} /></Field>
    </Dialog>
  );
}
