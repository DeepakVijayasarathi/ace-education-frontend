import { Fragment, useEffect, useState, type FormEvent } from "react";
import { Mail, Phone, MessageCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { ApiError, apiEnabled, userMessage } from "@/lib/api";
import { addWhatsAppLead, deleteLead, getLead, sendLeadWhatsApp, updateLead, type Lead, type LeadStatus } from "@/api/leads";
import { formatDate } from "@/lib/utils";
import { Brand } from "./brand";
import { DemoSection } from "./demo";
import { Drawer, Pill } from "./ui";
import { STATUSES, STATUS_LABEL, STATUS_TONE, TIER_TONE, NOTES_MAX, ago, botNotes, day, followUpMessage, initials, mergeNotes, newerLead, sourceLabel, staffNotes, whatsAppLink, withStaffNotes } from "./shared";
import { WhatsAppChat } from "./whatsappChat";

const WHEN: [string, number | null][] = [["Automatic", null], ["Today", 0], ["Tomorrow", 1], ["In 3 days", 3], ["Next week", 7]];
const BLANK = { name: "", phone: "", childName: "", childAge: "", interest: "", country: "", message: "", wantsCall: false, followUpOn: "", groups: [] as string[] };

/** Tap a group to put the lead in or out, or type a new one. */
function GroupPicker({ value, options, onChange }: { value: string[]; options: string[]; onChange: (groups: string[]) => void }) {
  const [text, setText] = useState("");
  const all = [...new Set([...options, ...value])].sort((a, b) => a.localeCompare(b));
  const add = () => {
    const name = text.trim();
    if (!name) return;
    const known = all.find((g) => g.toLowerCase() === name.toLowerCase()) ?? name;
    if (!value.includes(known)) onChange([...value, known]);
    setText("");
  };
  return (
    <>
      <div className="ld-chips" role="group" aria-label="Groups">
        {all.map((g) => (
          <button type="button" key={g} aria-pressed={value.includes(g)} onClick={() => onChange(value.includes(g) ? value.filter((v) => v !== g) : [...value, g])}>{g}</button>
        ))}
      </div>
      <div className="fld grp-add">
        <input aria-label="New group name" value={text} maxLength={100} placeholder="New group name" onChange={(e) => setText(e.target.value.replace(/;/g, ""))}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault();
            add();
          }} />
        <button type="button" className="btn small ghost" disabled={!text.trim()} onClick={add}>Add group</button>
      </div>
    </>
  );
}

export function AddWhatsAppLead({ groups, onSaved }: { groups: string[]; onSaved: () => void }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(BLANK);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (key: Exclude<keyof typeof BLANK, "wantsCall" | "groups">) => (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value });

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!apiEnabled()) return setError("Demo mode — the lead was not saved.");
    setBusy(true);
    setError("");
    try {
      await addWhatsAppLead({ ...form, followUpOn: form.followUpOn || null });
      setForm(BLANK);
      setOpen(false);
      onSaved();
      toast({ variant: "success", title: "Lead added" });
    } catch (err) {
      setError(userMessage(err, "Couldn't save this lead."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" className="wa-add" onClick={() => { setError(""); setOpen(true); }}>
        <Brand name="whatsapp" size={17} /> Add WhatsApp lead
      </button>
      {open && (
        <Drawer title="Add WhatsApp lead" onClose={() => setOpen(false)}>
          <form className="wa-form" onSubmit={save}>
            <label>Parent name<input name="name" value={form.name} onChange={set("name")} required maxLength={100} placeholder="Parent's full name" /></label>
            <label>WhatsApp number<input name="phone" type="tel" value={form.phone} onChange={set("phone")} required maxLength={30} placeholder="+91 98765 43210" /></label>
            <label>Child's name<input name="childName" value={form.childName} onChange={set("childName")} maxLength={100} placeholder="e.g. Aarav" /></label>
            <label>Child age<input value={form.childAge} onChange={set("childAge")} maxLength={30} placeholder="e.g. 6" /></label>
            <label>Programme<input value={form.interest} onChange={set("interest")} maxLength={80} placeholder="e.g. Phonics" /></label>
            <label>Country<input value={form.country} onChange={set("country")} maxLength={60} placeholder="India" /></label>
            <label className="wide">What they asked<textarea rows={3} value={form.message} onChange={set("message")} maxLength={1000} placeholder="Their question" /></label>
            <fieldset className="wide">
              <legend>Follow up</legend>
              {WHEN.map(([label, n]) => {
                const value = n === null ? "" : day(n);
                return <button type="button" key={label} aria-pressed={form.followUpOn === value} onClick={() => setForm({ ...form, followUpOn: value })}>{label}</button>;
              })}
            </fieldset>
            <fieldset className="wide">
              <legend>Groups</legend>
              <GroupPicker value={form.groups} options={groups} onChange={(next) => setForm({ ...form, groups: next })} />
            </fieldset>
            <label className="wide check"><input type="checkbox" checked={form.wantsCall} onChange={(e) => setForm({ ...form, wantsCall: e.target.checked })} /> They want a call within 24 hours</label>
            {error && <p className="err wide" role="alert">{error}</p>}
            <button type="submit" className="btn wide" disabled={busy}>{busy ? "Saving…" : "Save lead"}</button>
          </form>
        </Drawer>
      )}
    </>
  );
}

/** How often an open chat looks for new messages. */
const CHAT_CHECK_MS = 8000;

/** Full detail of one lead. Mount it with `key={lead.id}` so the form resets per lead. */
export function LeadDrawer({ lead: given, groups: options, bookDemo = false, onClose, onChanged }: { lead: Lead; groups: string[]; bookDemo?: boolean; onClose: () => void; onChanged: () => void }) {
  const { toast } = useToast();
  // The newest copy: from the list, or from the booking answer before the list has reloaded.
  const [lead, setLead] = useState(given);
  const [seen, setSeen] = useState(given);
  // An answer from the server, taken in on the next render so it meets what is in the boxes by then.
  const [answer, setAnswer] = useState<Lead | null>(null);
  const [status, setStatus] = useState(lead.status);
  const [followUpOn, setFollowUpOn] = useState(lead.followUpOn ?? "");
  const [notes, setNotes] = useState(lead.notes ?? "");
  const [groups, setGroups] = useState(lead.groups);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const regrouped = [...groups].sort().join(";") !== [...lead.groups].sort().join(";");
  const dirty = regrouped || status !== lead.status || followUpOn !== (lead.followUpOn ?? "") || notes !== (lead.notes ?? "");

  /** Moves the panel to a newer copy of the lead, but keeps anything staff changed and have not saved. */
  function refresh(latest: Lead) {
    if (status === lead.status) setStatus(latest.status);
    if (followUpOn === (lead.followUpOn ?? "")) setFollowUpOn(latest.followUpOn ?? "");
    const [before, now] = [lead.notes ?? "", latest.notes ?? ""];
    // Only the staff part can clash; the bot's lines always come from the newest copy.
    setNotes(notes === before ? now : withStaffNotes(now, mergeNotes(staffNotes(before), staffNotes(now), staffNotes(notes))));
    const added = groups.filter((g) => !lead.groups.includes(g));
    const removed = lead.groups.filter((g) => !groups.includes(g));
    setGroups([...new Set([...latest.groups.filter((g) => !removed.includes(g)), ...added])]);
    setLead(latest);
  }

  if (answer) {
    setAnswer(null);
    if (newerLead(answer, lead) === answer) refresh(answer);
  }

  // The list reloaded while the panel is open.
  else if (given !== seen) {
    setSeen(given);
    if (newerLead(given, lead) === given) refresh(given);
  }

  // While a WhatsApp chat is open, new messages appear by themselves. A failed check just waits for the next one.
  const chatting = apiEnabled() && botNotes(lead.notes ?? "") !== "";
  useEffect(() => {
    if (!chatting) return;
    let stopped = false;
    const timer = window.setInterval(() => {
      if (!document.hidden) void getLead(lead.id).then((latest) => !stopped && setAnswer(latest), () => undefined);
    }, CHAT_CHECK_MS);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [chatting, lead.id]);

  async function run(work: () => Promise<unknown>, done: string) {
    if (!apiEnabled()) return setError("Demo mode — nothing is saved.");
    setBusy(true);
    setError("");
    try {
      await work();
      onChanged();
      onClose();
      toast({ variant: "success", title: done });
    } catch (err) {
      setError(userMessage(err, "That didn't work. Please try again."));
      // Someone else, or WhatsApp, changed this lead first: fetch it, and leave what was typed in the boxes.
      if (err instanceof ApiError && err.status === 409) onChanged();
    } finally {
      setBusy(false);
    }
  }

  function demoBooked(updated: Lead) {
    // The server may keep the demo on another enquiry from the same family. Never edit that one with this panel's notes.
    if (updated.id !== lead.id) {
      onChanged();
      onClose();
      toast({ variant: "success", title: "Demo booked", description: `It is saved on the other enquiry from ${updated.name}.` });
      return;
    }
    setAnswer(updated);
    onChanged();
    toast({ variant: "success", title: "Demo booked" });
  }

  /** Rejects when it was not sent, so the chat keeps the text and says why. */
  async function sendMessage(text: string) {
    if (!apiEnabled()) throw new Error("Demo mode — nothing is sent.");
    setAnswer(await sendLeadWhatsApp(lead.id, text));
    onChanged();
  }

  const save = () => run(() => updateLead(lead.id, { status, followUpOn: followUpOn || null, notes: notes || null, groups: regrouped ? groups : undefined, updatedAtUtc: lead.updatedAtUtc }), "Lead updated");
  const remove = () => {
    if (window.confirm(`Delete the enquiry from ${lead.name}? This cannot be undone.`)) void run(() => deleteLead(lead.id), "Lead deleted");
  };

  const wa = whatsAppLink(lead.phone, followUpMessage(lead));
  const facts: [string, string | null][] = [["Child's name", lead.childName], ["Child age", lead.childAge], ["Interested in", lead.interest], ["City", lead.city], ["Country", lead.country]];
  const more: [string, string | null][] = [
    ["Phone", lead.phone], ["Email", lead.email], ["Received", formatDate(lead.createdAtUtc, "datetime")],
    ["Referrer", lead.referrer], ["Arrived on", lead.landingPage], ["Enquired on", lead.page], ["Campaign", lead.campaign], ["Ad", lead.ad],
  ];

  return (
    <Drawer title={lead.name} onClose={onClose}>
      <div className="ld">
        <div className="ld-col">
          <div className="ld-hero">
            <span className="ld-avatar" aria-hidden="true">{initials(lead.name)}</span>
            <div><b>{lead.name}</b><small>Received {ago(lead.createdAtUtc)}</small></div>
            <Pill tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</Pill>
          </div>
          <div className="ld-actions">
            {wa && <a className="wa" href={wa} target="_blank" rel="noreferrer"><MessageCircle size={20} />WhatsApp</a>}
            {lead.phone && <a href={`tel:${lead.phone}`}><Phone size={20} />Call</a>}
            {lead.email && <a href={`mailto:${lead.email}`}><Mail size={20} />Email</a>}
          </div>
          <section className={`ld-score ${lead.tier}`}>
            <header><span>Lead score</span><b>{lead.score}<small>/100</small></b><Pill tone={TIER_TONE[lead.tier]}>{lead.tier}</Pill></header>
            <i><u style={{ width: `${lead.score}%` }} /></i>
            <ul>{lead.reasons.length ? lead.reasons.map((r) => <li key={r}>{r}</li>) : <li>Not enough details yet</li>}</ul>
          </section>
          <dl className="ld-facts">
            {facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v || "—"}</dd></div>)}
            <div><dt>Found us via</dt><dd><span className="brand-src"><Brand name={lead.source} />{sourceLabel(lead.source)}</span></dd></div>
          </dl>
          <h4>Their message</h4>
          <p className="ld-msg">{lead.message || <i>No message left.</i>}</p>
        </div>
        <div className="ld-col">
          <DemoSection lead={lead} startOpen={bookDemo} busy={busy} setBusy={setBusy} onBooked={demoBooked} />
          <h4>Follow-up</h4>
          <div className="ld-chips" role="group" aria-label="Stage">
            {STATUSES.map((s: LeadStatus) => <button type="button" key={s} aria-pressed={status === s} onClick={() => setStatus(s)}>{STATUS_LABEL[s]}</button>)}
          </div>
          <div className="fld"><label htmlFor="lead-date">Follow-up date</label><input id="lead-date" type="date" value={followUpOn} onChange={(e) => setFollowUpOn(e.target.value)} /></div>
          <div className="ld-chips">
            {([["Today", 0], ["Tomorrow", 1], ["In 3 days", 3], ["Next week", 7]] as const).map(([label, n]) => (
              <button type="button" key={label} aria-pressed={followUpOn === day(n)} onClick={() => setFollowUpOn(day(n))}>{label}</button>
            ))}
          </div>
          <WhatsAppChat name={lead.name} notes={notes} onSend={sendMessage} />
          <div className="fld"><label htmlFor="lead-notes">Private notes</label><textarea id="lead-notes" rows={4} maxLength={Math.max(0, NOTES_MAX - 1 - botNotes(notes).length)} value={staffNotes(notes)} onChange={(e) => setNotes(withStaffNotes(notes, e.target.value))} placeholder="Called on Monday, prefers evening slots…" /></div>
          <h4>Groups</h4>
          <GroupPicker value={groups} options={options} onChange={setGroups} />
          <details className="ld-more">
            <summary>All details</summary>
            <dl className="kv">{more.filter(([, v]) => v).map(([k, v]) => <Fragment key={k}><dt>{k}</dt><dd>{v}</dd></Fragment>)}</dl>
          </details>
          {error && <p className="err" role="alert">{error}</p>}
        </div>
        <div className="ld-save">
          <button type="button" className="btn danger" disabled={busy} onClick={remove}>Delete</button>
          <button type="button" className="btn" disabled={busy || !dirty} onClick={save}>Save changes</button>
        </div>
      </div>
    </Drawer>
  );
}
