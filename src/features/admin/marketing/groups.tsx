import { useState } from "react";
import { Users } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiEnabled, userMessage } from "@/lib/api";
import { assignLeadGroup, deleteLeads, type Lead } from "@/api/leads";
import { Card, Empty } from "./ui";
import { groupsIn, isOpen } from "./shared";
import type { ViewProps } from "./views";

/** No group can have this name: semicolons are not allowed. */
const NEW = ";new";
const leadCount = (n: number) => `${n} ${n === 1 ? "lead" : "leads"}`;

/** Every group with its size. */
export function LeadGroups({ leads, goto }: ViewProps) {
  const groups = groupsIn(leads).map((name) => {
    const inGroup = leads.filter((l) => l.groups.includes(name));
    return { name, total: inGroup.length, open: inGroup.filter(isOpen).length, enrolled: inGroup.filter((l) => l.status === "Enrolled").length };
  });
  const none = leads.filter((l) => !l.groups.length).length;

  return (
    <Card
      title={`Groups (${groups.length})`}
      action={<button type="button" className="btn small" onClick={() => goto("enquiries")}>Assign leads to a group</button>}
    >
      <p className="hint">To make a new group, open Assign leads to a group, tick the leads and choose New group.{none > 0 && ` ${leadCount(none)} not in any group.`}</p>
      {!groups.length ? <Empty icon={Users} title="No groups yet" /> : (
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr><th>Group</th><th>Leads</th><th>Open</th><th>Enrolled</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {groups.map((g) => (
                <tr key={g.name}>
                  <td><b>{g.name}</b></td>
                  <td data-label="Leads">{g.total}</td>
                  <td data-label="Open">{g.open}</td>
                  <td data-label="Enrolled">{g.enrolled}</td>
                  <td className="acts"><button type="button" className="btn small ghost" aria-label={`View leads in ${g.name}`} onClick={() => goto(`enquiries?group=${encodeURIComponent(g.name)}`)}>View leads</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

/** Puts the ticked leads in a group, takes them out, or deletes them. */
export function AssignGroup({ selected, groups, onDone }: { selected: Lead[]; groups: string[]; onDone: () => void }) {
  const { toast } = useToast();
  const [choice, setChoice] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const typed = text.trim();
  const group = choice === NEW ? groups.find((g) => g.toLowerCase() === typed.toLowerCase()) ?? typed : choice;
  const members = selected.filter((l) => l.groups.includes(group)).length;

  async function save(remove: boolean) {
    if (!apiEnabled()) return toast({ variant: "error", title: "Demo mode — nothing was saved." });
    setBusy(true);
    try {
      const { changed, full } = await assignLeadGroup(selected.map((l) => l.id), group, remove);
      toast({
        variant: full ? "error" : "success",
        title: `${leadCount(changed)} ${remove ? "removed from" : "added to"} ${group}`,
        description: full ? `${leadCount(full)} already in too many groups, so not added.` : undefined,
      });
      setChoice("");
      setText("");
      onDone();
    } catch (err) {
      toast({ variant: "error", title: "Couldn't change the group", description: userMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  async function removeLeads() {
    const n = selected.length;
    // A long selection is easy to make by accident with Select all, so its size has to be typed.
    const sure = n > 20
      ? window.prompt(`This deletes ${leadCount(n)} from all lists. This cannot be undone. Type ${n} to delete them.`)?.trim() === String(n)
      : window.confirm(`Delete ${n === 1 ? `the enquiry from ${selected[0].name}` : leadCount(n)}? This cannot be undone.`);
    if (!sure) return;
    if (!apiEnabled()) return toast({ variant: "error", title: "Demo mode — nothing was deleted." });
    setBusy(true);
    try {
      toast({ variant: "success", title: `${leadCount(await deleteLeads(selected.map((l) => l.id)))} deleted` });
      onDone();
    } catch (err) {
      toast({ variant: "error", title: "Couldn't delete", description: userMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="filters" role="group" aria-label="Change the selected leads">
      <select value={choice} onChange={(e) => setChoice(e.target.value)} aria-label="Group to assign">
        <option value="">Choose a group</option>
        {groups.map((g) => <option key={g} value={g}>{g}</option>)}
        <option value={NEW}>+ New group…</option>
      </select>
      {choice === NEW && <input type="text" value={text} maxLength={100} placeholder="New group name" aria-label="New group name" onChange={(e) => setText(e.target.value.replace(/;/g, ""))} />}
      <button type="button" className="btn small" disabled={busy || !group || members === selected.length} onClick={() => save(false)}>Add {leadCount(selected.length)} to group</button>
      {members > 0 && <button type="button" className="btn small ghost" disabled={busy} onClick={() => save(true)}>Remove {leadCount(members)} from group</button>}
      <button type="button" className="btn small danger" disabled={busy} onClick={removeLeads}>Delete {leadCount(selected.length)}</button>
    </div>
  );
}
