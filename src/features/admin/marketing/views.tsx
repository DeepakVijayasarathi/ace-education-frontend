import { useRef, useState } from "react";
import { CalendarCheck, CalendarClock, Check, CheckCircle2, Clock, ExternalLink, Inbox, Mail, MessageCircle, PartyPopper, SearchX, Sparkles, Target } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { ApiError, apiEnabled, userMessage } from "@/lib/api";
import { syncLeadsToSheet, updateLead, type Lead, type LeadIntegrations } from "@/api/leads";
import { formatDate } from "@/lib/utils";
import { Brand } from "./brand";
import { AddWhatsAppLead } from "./parts";
import { AssignGroup } from "./groups";
import { Bars, Card, Empty, Pill, Stat } from "./ui";
import {
  NEXT_STEP, STATUSES, STATUS_LABEL, STATUS_TONE, TIER_TONE, ago, canBookDemo, day, demoLine, demoSearchText, demosToday, followUpMessage, groupsIn, indiaDateTime, initials, isOpen, isOverdue, newerLead, percent,
  sourceLabel, toCsv, todaysQueue, whatsAppLink,
} from "./shared";

export interface ViewProps {
  leads: Lead[];
  /** `bookDemo` opens the lead with the demo booking form ready. */
  open: (id: string, bookDemo?: boolean) => void;
  reload: () => void;
  goto: (view: string) => void;
  integrations: LeadIntegrations;
}

/** "Demo booked" needs a real booking first, so that step opens the booking form instead. */
const needsBooking = (l: Lead) => NEXT_STEP[l.status]?.status === "DemoBooked" && canBookDemo(l);
const nextLabel = (l: Lead) => (needsBooking(l) ? "Book demo" : NEXT_STEP[l.status]!.label);

/** Moves a lead on to its next stage or a new follow-up date. */
function useLeadActions({ reload, open }: Pick<ViewProps, "reload" | "open">) {
  const { toast } = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  // Our own last save, for a second click before the list has reloaded.
  const saved = useRef(new Map<string, Lead>());

  async function change(shown: Lead, patch: { status?: Lead["status"]; followUpOn: string | null }) {
    if (!apiEnabled()) return toast({ variant: "error", title: "Demo mode — nothing was saved." });
    const lead = newerLead(shown, saved.current.get(shown.id));
    setBusy(lead.id);
    try {
      saved.current.set(lead.id, await updateLead(lead.id, { status: patch.status ?? lead.status, followUpOn: patch.followUpOn, notes: lead.notes, updatedAtUtc: lead.updatedAtUtc }));
      reload();
    } catch (err) {
      toast({ variant: "error", title: "Couldn't update this lead", description: userMessage(err) });
      if (err instanceof ApiError && err.status === 409) reload();
    } finally {
      setBusy(null);
    }
  }

  const advance = (lead: Lead) => {
    if (needsBooking(lead)) return open(lead.id, true);
    const next = NEXT_STEP[lead.status];
    if (next) void change(lead, { status: next.status, followUpOn: next.days === null ? null : day(next.days) });
  };

  return { busy, change, advance };
}

const interestTags = (l: Lead) => [l.childName, l.childAge && `Age ${l.childAge}`, l.interest, l.city ?? l.country].filter(Boolean) as string[];

const due = (l: Lead) => {
  if (!l.followUpOn) return "No date set";
  if (isOverdue(l)) return `Overdue since ${formatDate(l.followUpOn)}`;
  return l.followUpOn === day() ? "Due today" : `Due ${formatDate(l.followUpOn)}`;
};

const DemoNote = ({ lead }: { lead: Lead }) => {
  const text = demoLine(lead);
  return text ? <span className="demo-note">{text}</span> : null;
};

const CONNECTIONS: [keyof LeadIntegrations, string][] = [["meta", "Meta Lead Ads"], ["google", "Google Sheets"], ["alerts", "Instant alerts"]];

export function Dashboard({ leads, open, goto, integrations }: ViewProps) {
  const [days, setDays] = useState(30);
  const dates = Array.from({ length: days }, (_, i) => day(i + 1 - days));
  const createdOn = (l: Lead) => day(0, new Date(l.createdAtUtc));
  const current = leads.filter((l) => createdOn(l) >= dates[0]);
  const queue = todaysQueue(leads);
  const overdue = leads.filter(isOverdue).length;
  const enrolled = current.filter((l) => l.status === "Enrolled").length;

  const kpis = [
    ["queue", Clock, "To contact today", queue.length, "due now or not yet contacted", "violet"],
    ["queue", Target, "Hot and open", leads.filter((l) => isOpen(l) && l.tier === "hot").length, "score 70 or more", "pink"],
    ["follow-ups", Mail, "Overdue", overdue, overdue ? "follow-up date has passed" : "nothing is late", "amber"],
    ["enquiries", Inbox, "New leads", current.length, `in the last ${days} days`, "blue"],
    ["pipeline", Check, "Enrolled", `${percent(enrolled, current.length)}%`, `${enrolled} of ${current.length} new leads`, "green"],
  ] as const;

  // A lead further along has also passed the earlier stages.
  const rank = { New: 0, Contacted: 1, DemoBooked: 2, Enrolled: 3, Lost: 0 };
  const funnel: [string, number][] = [
    ["Leads", current.length],
    ["Contacted", current.filter((l) => rank[l.status] >= 1).length],
    ["Demo booked", current.filter((l) => rank[l.status] >= 2).length],
    ["Enrolled", enrolled],
  ];
  const sources = [...new Set(current.map((l) => l.source))]
    .map((source) => ({ source, rows: current.filter((l) => l.source === source) }))
    .sort((a, b) => b.rows.length - a.rows.length);

  return (
    <div className="ldb">
      <div className="ld-bar">
        <p>Who needs you now, and how leads are turning into students.</p>
        <div role="group" aria-label="Period">
          {[7, 30, 90].map((n) => <button key={n} type="button" aria-pressed={days === n} onClick={() => setDays(n)}>{n} days</button>)}
        </div>
      </div>

      <div className="ld-kpis">
        {kpis.map(([to, Icon, label, value, sub, tone]) => (
          <button key={label} type="button" onClick={() => goto(to)}>
            <span className={`ld-ico ${tone}`}><Icon size={19} /></span>
            <small>{label}</small><b>{value}</b><em>{sub}</em>
          </button>
        ))}
      </div>

      <div className="ld-two wide">
        <Card title="New leads per day">
          <Bars data={dates.map((d) => ({ label: d, value: current.filter((l) => createdOn(l) === d).length }))} />
        </Card>
        <Card title="Conversion">
          <ul className="ld-funnel">
            {funnel.map(([label, n]) => (
              <li key={label}>
                <div><span>{label}</span><b>{n}<small>{percent(n, current.length)}%</small></b></div>
                <i><u style={{ width: `${percent(n, current.length)}%` }} /></i>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="ld-two">
        <Card title="Call these parents next" action={<button type="button" className="link-btn" onClick={() => goto("queue")}>Open queue →</button>}>
          {!queue.length ? <Empty icon={PartyPopper} title="You are all caught up" /> : (
            <ul className="ld-next">
              {queue.slice(0, 5).map((l) => (
                <li key={l.id}>
                  <button type="button" onClick={() => open(l.id)}>
                    <span><b>{l.name}</b><small>{[l.childAge && `Age ${l.childAge}`, l.city ?? l.country, ago(l.createdAtUtc)].filter(Boolean).join(" · ")}</small></span>
                    <Pill tone={TIER_TONE[l.tier]}>{l.score} {l.tier}</Pill>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="Where leads come from">
          {!sources.length ? <Empty title="No leads in this period" /> : (
            <table className="ld-src">
              <thead><tr><th>Source</th><th>Leads</th><th>Hot</th><th>Enrolled</th></tr></thead>
              <tbody>
                {sources.map(({ source, rows }) => (
                  <tr key={source}>
                    <td><Brand name={source} />{sourceLabel(source)}</td>
                    <td>{rows.length}</td>
                    <td>{rows.filter((l) => l.tier === "hot").length}</td>
                    <td>{rows.filter((l) => l.status === "Enrolled").length}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <h5 className="ld-sub">Lead quality</h5>
          <div className="ld-mix">
            {(["hot", "warm", "cold"] as const).map((tier) => {
              const n = current.filter((l) => l.tier === tier).length;
              return <div key={tier} className={tier}><b>{n}</b><small>{tier} · {percent(n, current.length)}%</small></div>;
            })}
          </div>
        </Card>
      </div>

      <div className="ld-links">
        <b>Connections</b>
        {CONNECTIONS.map(([key, name]) => (
          <span key={key} className={integrations[key] ? "up" : ""}><i />{name}<small>{integrations[key] ? "connected" : "not set up"}</small></span>
        ))}
        <button type="button" className="link-btn" onClick={() => goto("integrations")}>Manage →</button>
      </div>
    </div>
  );
}

const PAGE = 8;

export function Queue({ leads, open, reload }: ViewProps) {
  const [filter, setFilter] = useState("all");
  const [shown, setShown] = useState(PAGE);
  const { busy, advance } = useLeadActions({ reload, open });
  const queue = todaysQueue(leads);
  const filters = [
    ["all", "Everyone", Inbox, queue],
    ["hot", "Hot", Target, queue.filter((l) => l.tier === "hot")],
    ["new", "Not contacted", Sparkles, queue.filter((l) => l.status === "New")],
    ["late", "Overdue", Clock, queue.filter(isOverdue)],
    // Every demo today counts, also when its follow-up is not due yet.
    ["demo", "Demos today", CalendarClock, demosToday(leads)],
  ] as const;
  const demos = filter === "demo";
  const rows = filters.find((f) => f[0] === filter)![3];
  const [first, ...rest] = rows;

  const who = (l: Lead) => <small><Brand name={l.source} size={13} />{sourceLabel(l.source)} · {ago(l.createdAtUtc)}</small>;
  const identity = (l: Lead) => (
    <div className="qx-id">
      <span className="qx-av" aria-hidden="true">{initials(l.name)}</span>
      <div><button type="button" className="qx-name" onClick={() => open(l.id)}>{l.name}</button>{who(l)}</div>
    </div>
  );
  const score = (l: Lead) => (
    <span className={`qx-score ${l.tier}`} style={{ "--p": l.score } as React.CSSProperties} title={`Lead score ${l.score} of 100, ${l.tier}`}><b>{l.score}</b></span>
  );
  const when = (l: Lead) => (
    <div className="qx-when"><Pill tone={STATUS_TONE[l.status]}>{STATUS_LABEL[l.status]}</Pill><span className={isOverdue(l) ? "late" : ""}>{due(l)}</span><DemoNote lead={l} /></div>
  );
  const actions = (l: Lead, wide?: boolean) => (
    <>
      {whatsAppLink(l.phone) && (
        <a className="qx-btn wa" href={whatsAppLink(l.phone, followUpMessage(l))!} target="_blank" rel="noreferrer" aria-label={`WhatsApp ${l.name}`} title="WhatsApp">
          <MessageCircle size={17} />{wide && "WhatsApp"}
        </a>
      )}
      <button type="button" className="qx-btn" onClick={() => open(l.id)} aria-label={`Open ${l.name}`} title="Open details"><ExternalLink size={16} />{wide && "Details"}</button>
      {NEXT_STEP[l.status] && <button type="button" className="qx-btn go" disabled={busy === l.id} onClick={() => advance(l)}><Check size={16} />{nextLabel(l)}</button>}
    </>
  );

  return (
    <div className="qx">
      <div className="wa-top"><AddWhatsAppLead groups={groupsIn(leads)} onSaved={reload} /></div>
      <div className="qx-filters" role="group" aria-label="Filter the queue">
        {filters.map(([key, label, Icon, list]) => (
          <button type="button" key={key} className={key} aria-pressed={filter === key} onClick={() => { setFilter(key); setShown(PAGE); }}>
            <i aria-hidden="true"><Icon size={18} /></i><span><b>{list.length}</b><small>{label}</small></span>
          </button>
        ))}
      </div>

      {!first ? <Empty icon={PartyPopper} title={demos ? "No demos today" : "Nothing here"} description={demos ? "Demos booked for today show here." : "You are all caught up."} /> : (
        <>
          <article className="qx-first">
            <div className="qx-first-main">
              <span className="qx-label"><Sparkles size={14} /> {demos ? "First demo today" : "Contact this parent first"}</span>
              {identity(first)}
              <div className="qx-tags">{interestTags(first).map((t) => <span key={t}>{t}</span>)}</div>
              <blockquote>{first.message || "No message left."}</blockquote>
            </div>
            <div className="qx-first-side">
              {score(first)}
              {when(first)}
              <div className="qx-stack">{actions(first, true)}</div>
            </div>
          </article>

          {rest.length > 0 && (
            <>
              <h2 className="qx-h">Then these <span>{rest.length}</span></h2>
              <ol className="qx-list">
                {rest.slice(0, shown - 1).map((l, i) => (
                  <li key={l.id}>
                    <span className="qx-rank">{i + 2}</span>
                    {identity(l)}
                    <div className="qx-about"><p title={l.message ?? ""}>{l.message || "No message left."}</p><small>{interestTags(l).join(" · ")}</small></div>
                    {when(l)}
                    {score(l)}
                    <div className="qx-acts">{actions(l)}</div>
                  </li>
                ))}
              </ol>
            </>
          )}
          {rows.length > shown && <button type="button" className="qx-more" onClick={() => setShown(shown + PAGE)}>Show more ({rows.length - shown} left)</button>}
        </>
      )}
    </div>
  );
}

const GROUP = 25;

export function FollowUps({ leads, open, reload }: ViewProps) {
  const [shown, setShown] = useState<Record<string, number>>({});
  const { busy, change, advance } = useLeadActions({ reload, open });
  const today = day();
  const rows = leads.filter(isOpen).sort((a, b) => (a.followUpOn ?? "9").localeCompare(b.followUpOn ?? "9") || b.score - a.score);
  const groups: [string, string, Lead[]][] = [
    ["late", "Overdue", rows.filter((l) => l.followUpOn && l.followUpOn < today)],
    ["today", "Today", rows.filter((l) => l.followUpOn === today)],
    ["soon", "Coming up", rows.filter((l) => l.followUpOn && l.followUpOn > today)],
    ["none", "No date set", rows.filter((l) => !l.followUpOn)],
  ];

  return (
    <div className="fu">
      <div className="fu-bar">
        <div>{groups.slice(0, 3).map(([key, label, list]) => <span key={key} className={key}><b>{list.length}</b>{label}</span>)}</div>
        <AddWhatsAppLead groups={groupsIn(leads)} onSaved={reload} />
      </div>
      {!rows.length && <Empty icon={CalendarCheck} title="No open leads to follow up" />}
      {groups.filter((g) => g[2].length).map(([key, label, list]) => (
        <section key={key} className={key}>
          <h2>{label} <span>{list.length}</span></h2>
          <ul>
            {list.slice(0, shown[key] ?? GROUP).map((l) => (
              <li key={l.id}>
                <div className="fu-who">
                  <button type="button" onClick={() => open(l.id)}>{l.name}</button>
                  <small><Pill tone={STATUS_TONE[l.status]}>{STATUS_LABEL[l.status]}</Pill>{l.followUpOn ? formatDate(l.followUpOn) : "No date"}</small>
                  <DemoNote lead={l} />
                </div>
                <p title={followUpMessage(l)}>{followUpMessage(l)}</p>
                <div className="fu-next" role="group" aria-label={`Move ${l.name} to`}>
                  <span>Move to</span>
                  {([["Tomorrow", 1], ["3 days", 3], ["1 week", 7]] as const).map(([text, n]) => (
                    <button type="button" key={text} disabled={busy === l.id} aria-pressed={l.followUpOn === day(n)} onClick={() => change(l, { followUpOn: day(n) })}>{text}</button>
                  ))}
                </div>
                <div className="fu-acts">
                  {whatsAppLink(l.phone) && <a href={whatsAppLink(l.phone, followUpMessage(l))!} target="_blank" rel="noreferrer"><MessageCircle size={16} />Send</a>}
                  {NEXT_STEP[l.status] && <button type="button" disabled={busy === l.id} onClick={() => advance(l)}><Check size={16} />{nextLabel(l)}</button>}
                </div>
              </li>
            ))}
          </ul>
          {list.length > (shown[key] ?? GROUP) && (
            <button type="button" className="btn small ghost" onClick={() => setShown({ ...shown, [key]: (shown[key] ?? GROUP) + GROUP })}>Show more ({list.length - (shown[key] ?? GROUP)} left)</button>
          )}
        </section>
      ))}
    </div>
  );
}

const COLUMN = 6;

export function Pipeline({ leads, open }: ViewProps) {
  const [find, setFind] = useState("");
  const [hot, setHot] = useState(false);
  const [shown, setShown] = useState<Record<string, number>>({});
  const today = day();
  const q = find.trim().toLowerCase();
  const rows = leads.filter((l) => (!hot || l.tier === "hot") && (!q || [l.name, l.city, l.country, l.phone, ...demoSearchText(l)].some((v) => v?.toLowerCase().includes(q))));

  return (
    <div className="pl">
      <div className="pl-bar">
        <input type="search" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Search parent, child, city, phone or demo day" aria-label="Search the pipeline" />
        <button type="button" aria-pressed={hot} onClick={() => setHot(!hot)}>Hot only</button>
        <span>{rows.length} of {leads.length} enquiries</span>
      </div>
      <div className="pl-board">
        {STATUSES.map((status) => {
          const column = rows.filter((l) => l.status === status).sort((a, b) => b.score - a.score || b.createdAtUtc.localeCompare(a.createdAtUtc));
          const limit = shown[status] ?? COLUMN;
          const share = percent(column.length, rows.length);
          const label = STATUS_LABEL[status];
          return (
            <section key={status} data-s={label.toLowerCase()} aria-label={label}>
              <header><i /><h4>{label}</h4><b>{column.length}</b></header>
              <div className="pl-share" title={`${share}% of the enquiries shown`}><u style={{ width: `${share}%` }} /></div>
              {!column.length && <p className="pl-none">No one here.</p>}
              {column.slice(0, limit).map((l) => {
                const late = isOverdue(l);
                return (
                  <button type="button" key={l.id} className="pl-card" onClick={() => open(l.id)}>
                    <span className="pl-top">
                      <span className="pl-av" aria-hidden="true">{initials(l.name)}</span>
                      <span><strong>{l.name}</strong><small>{[l.childName, l.childAge && `Age ${l.childAge}`, l.city ?? l.country].filter(Boolean).join(" · ") || l.phone}</small></span>
                    </span>
                    <span className="pl-foot">
                      <small title={sourceLabel(l.source)}><Brand name={l.source} size={14} />{ago(l.createdAtUtc)}</small>
                      <Pill tone={TIER_TONE[l.tier]}>{l.score} {l.tier}</Pill>
                    </span>
                    <DemoNote lead={l} />
                    {isOpen(l) && l.followUpOn && (
                      <span className={`pl-due ${late ? "late" : ""}`}>
                        {late ? "Overdue since" : l.followUpOn === today ? "Follow up today" : "Follow up"}{l.followUpOn !== today && ` ${formatDate(l.followUpOn)}`}
                      </span>
                    )}
                  </button>
                );
              })}
              {column.length > limit && <button type="button" className="pl-more" onClick={() => setShown({ ...shown, [status]: limit + COLUMN * 2 })}>Show more ({column.length - limit})</button>}
            </section>
          );
        })}
      </div>
    </div>
  );
}

export function Enquiries({ leads, open, reload }: ViewProps) {
  const { toast } = useToast();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [tier, setTier] = useState("all");
  // The Lead Groups screen links here with ?group=
  const [group, setGroup] = useState(() => new URLSearchParams(window.location.search).get("group") ?? "");
  const [ticked, setTicked] = useState<ReadonlySet<string>>(new Set());
  const groups = groupsIn(leads);
  const [shown, setShown] = useState(50);
  const [syncing, setSyncing] = useState(false);
  const needle = q.trim().toLowerCase();
  const rows = leads.filter((l) =>
    (status === "all" || l.status === status) && (tier === "all" || l.tier === tier) && (!group || l.groups.includes(group)) &&
    (!needle || [l.name, l.phone, l.email, l.message, l.city, ...demoSearchText(l)].some((v) => v?.toLowerCase().includes(needle))));

  // Only leads the filters still show, so nobody is changed out of sight.
  const selected = rows.filter((l) => ticked.has(l.id));
  const tick = (id: string) => {
    const next = new Set(ticked);
    if (!next.delete(id)) next.add(id);
    setTicked(next);
  };

  function exportCsv() {
    const csv = toCsv([
      ["Received", "Name", "Phone", "Email", "City", "Country", "Child name", "Child age", "Programme", "Source", "Score", "Stage", "Demo time (India)", "Follow-up", "Groups", "Message", "Notes"],
      ...rows.map((l) => [l.createdAtUtc, l.name, l.phone, l.email, l.city, l.country, l.childName, l.childAge, l.interest, sourceLabel(l.source), l.score, STATUS_LABEL[l.status], l.demoAtUtc && indiaDateTime(l.demoAtUtc), l.followUpOn, l.groups.join("; "), l.message, l.notes]),
    ]);
    // The byte-order mark makes Excel read non-English text correctly.
    const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `enquiries-${day()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function sync() {
    if (!apiEnabled()) return toast({ variant: "error", title: "Demo mode — nothing was sent." });
    setSyncing(true);
    try {
      const { count } = await syncLeadsToSheet();
      toast({ variant: "success", title: `Sent ${count} enquiries to Google Sheets` });
    } catch (err) {
      toast({ variant: "error", title: "Couldn't sync", description: userMessage(err) });
    } finally {
      setSyncing(false);
    }
  }

  const counts = Object.fromEntries(STATUSES.map((s) => [s, leads.filter((l) => l.status === s).length]));
  const overdue = leads.filter(isOverdue).length;

  return (
    <div>
      <div className="stats">
        <Stat icon={<Inbox size={18} />} label="Total enquiries" value={leads.length} />
        <Stat icon={<Sparkles size={18} />} label="New (untouched)" value={counts.New} tone={counts.New ? "hot" : ""} />
        <Stat icon={<Clock size={18} />} label="Follow-ups overdue" value={overdue} tone={overdue ? "hot" : ""} />
        <Stat icon={<CheckCircle2 size={18} />} label="Enrolled" value={counts.Enrolled} sub={leads.length ? `${percent(counts.Enrolled, leads.length)}% conversion` : ""} />
      </div>
      <Card
        title="All enquiries"
        action={
          <div className="row">
            <AddWhatsAppLead groups={groupsIn(leads)} onSaved={reload} />
            <button type="button" className="btn small ghost" disabled={syncing} onClick={sync}>Sync to Google Sheets</button>
            <button type="button" className="btn small ghost" disabled={!rows.length} onClick={exportCsv}>Export CSV ({rows.length})</button>
          </div>
        }
      >
        <div className="chips" role="group" aria-label="Filter by stage">
          <button type="button" className={status === "all" ? "on" : ""} onClick={() => setStatus("all")}>All <i>{leads.length}</i></button>
          {STATUSES.map((s) => <button type="button" key={s} className={status === s ? "on" : ""} onClick={() => setStatus(s)}>{STATUS_LABEL[s]} <i>{counts[s]}</i></button>)}
        </div>
        <div className="filters">
          <select value={tier} onChange={(e) => setTier(e.target.value)} aria-label="Filter by lead score">
            <option value="all">All scores</option><option value="hot">Hot</option><option value="warm">Warm</option><option value="cold">Cold</option>
          </select>
          {groups.length > 0 && (
            <select value={group} onChange={(e) => { setGroup(e.target.value); setShown(50); }} aria-label="Filter by group">
              <option value="">All groups</option>
              {groups.map((g) => <option key={g} value={g}>{g} ({leads.filter((l) => l.groups.includes(g)).length})</option>)}
            </select>
          )}
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search parent, child, phone, email, message, demo day…" aria-label="Search enquiries" />
        </div>
        {rows.length > 0 && (
          <div className="row pick-bar">
            <button type="button" className="btn small ghost" onClick={() => setTicked(new Set(rows.map((l) => l.id)))}>Select all {rows.length}</button>
            {selected.length > 0 ? (
              <>
                <b>{selected.length} selected</b>
                <button type="button" className="btn small ghost" onClick={() => setTicked(new Set())}>Clear</button>
              </>
            ) : <span className="hint">Tick leads to put them in a group or delete them.</span>}
          </div>
        )}
        {selected.length > 0 && <AssignGroup selected={selected} groups={groups} onDone={() => { setTicked(new Set()); reload(); }} />}
        {!leads.length ? <Empty title="No enquiries yet" description="They appear here when someone submits the form on your website." />
          : !rows.length ? <Empty icon={SearchX} title="No enquiries match these filters" /> : (
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th>Parent</th><th>Contact</th><th>City</th><th>Groups</th><th>Source</th><th>Score</th><th>Status</th><th>Follow-up</th><th>Received</th></tr></thead>
              <tbody>
                {rows.slice(0, shown).map((l) => (
                  <tr key={l.id} tabIndex={0} className={l.status === "New" ? "unread" : ""} onClick={() => open(l.id)} onKeyDown={(e) => e.key === "Enter" && e.target === e.currentTarget && open(l.id)}>
                    <td><label className="pick" onClick={(e) => e.stopPropagation()}><input type="checkbox" checked={ticked.has(l.id)} onChange={() => tick(l.id)} aria-label={`Select ${l.name}`} /></label><b>{l.name}</b>{l.childName && <small>Child: {l.childName}</small>}{l.message && <small>{l.message.slice(0, 60)}{l.message.length > 60 ? "…" : ""}</small>}</td>
                    <td data-label="Contact">{l.phone ?? "—"}<small>{l.email}</small></td>
                    <td data-label="City">{l.city ?? l.country ?? "—"}</td>
                    <td data-label="Groups">{l.groups.length ? <small>{l.groups.join(", ")}</small> : "—"}</td>
                    <td data-label="Source"><span className="brand-src"><Brand name={l.source} />{sourceLabel(l.source)}</span>{(l.page ?? l.landingPage) && <small>{l.page ?? l.landingPage}</small>}</td>
                    <td data-label="Score"><Pill tone={TIER_TONE[l.tier]}>{l.tier} {l.score}</Pill></td>
                    <td data-label="Status"><Pill tone={STATUS_TONE[l.status]}>{STATUS_LABEL[l.status]}</Pill><DemoNote lead={l} /></td>
                    <td data-label="Follow-up" className={isOverdue(l) ? "late" : ""}>{l.followUpOn ? formatDate(l.followUpOn) : "—"}{isOverdue(l) && <small>overdue</small>}</td>
                    <td data-label="Received">{ago(l.createdAtUtc)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {rows.length > shown && <button type="button" className="btn small ghost" onClick={() => setShown(shown + 50)}>Show more ({rows.length - shown} left)</button>}
      </Card>
    </div>
  );
}
