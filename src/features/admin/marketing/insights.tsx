import { useState } from "react";
import { Check, Inbox, Lightbulb, Mail, MessageCircle, Target } from "lucide-react";
import type { Lead, LeadIntegrations } from "@/api/leads";
import { Brand } from "./brand";
import { Card, Empty, Pill } from "./ui";
import { percent, sourceLabel } from "./shared";

const PAID = ["meta", "google_ads"];
const SPEND_KEY = "ace.adSpend";
const rupees = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

function readSpend(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(SPEND_KEY) ?? "{}") ?? {};
  } catch {
    return {};
  }
}

export function Ads({ leads }: { leads: Lead[] }) {
  const [spend, setSpend] = useState(readSpend);

  function saveSpend(source: string, value: string) {
    const next = { ...spend, [source]: value };
    setSpend(next);
    try {
      localStorage.setItem(SPEND_KEY, JSON.stringify(next));
    } catch {
      /* storage blocked: the figure just isn't remembered */
    }
  }

  const since = Date.now() - 30 * 864e5;
  const recent = leads.filter((l) => new Date(l.createdAtUtc).getTime() >= since);
  const channels = [...new Set([...PAID, ...recent.map((l) => l.source)])]
    .map((source) => {
      const all = recent.filter((l) => l.source === source);
      const hot = all.filter((l) => l.tier === "hot").length;
      const enrolled = all.filter((l) => l.status === "Enrolled").length;
      return { source, leads: all.length, hot, enrolled, hotPct: percent(hot, all.length), winPct: percent(enrolled, all.length), money: Number(spend[source]) || 0 };
    })
    .sort((a, b) => b.leads - a.leads);

  const ranked = channels.filter((c) => c.leads >= 5).sort((a, b) => b.winPct - a.winPct || b.hotPct - a.hotPct);
  // "Best" needs at least one enrolment, and "worst" must really be behind the best.
  const best = ranked[0]?.winPct > 0 ? ranked[0] : null;
  const last = ranked[ranked.length - 1];
  const worst = best && last.winPct < best.winPct ? last : null;
  const waiting = recent.filter((l) => l.tier === "hot" && l.status === "New").length;
  const paid = channels.filter((c) => PAID.includes(c.source));
  const budget = paid.reduce((sum, c) => sum + c.money, 0);
  // Cost figures only count channels with a spend entered, so a blank box does not make results look cheap.
  const funded = paid.filter((c) => c.money);
  const boughtLeads = funded.reduce((sum, c) => sum + c.leads, 0);
  const boughtEnrolled = funded.reduce((sum, c) => sum + c.enrolled, 0);

  const kpis = [
    ["Ad enquiries", paid.reduce((sum, c) => sum + c.leads, 0), `of ${recent.length} in total`, Inbox, "violet"],
    ["Spend entered", budget ? rupees(budget) : "—", budget ? "this month" : "add it below", Target, "blue"],
    ["Cost per enquiry", boughtLeads ? rupees(budget / boughtLeads) : "—", "spend ÷ ad enquiries", MessageCircle, "pink"],
    ["Cost per enrolment", boughtEnrolled ? rupees(budget / boughtEnrolled) : "—", "spend ÷ enrolled", Check, "green"],
  ] as const;
  const other = channels.filter((c) => !PAID.includes(c.source));
  const most = Math.max(1, ...channels.map((c) => c.leads));

  const actions: [string, string, string, string][] = [];
  if (waiting) actions.push(["warn", "Do first", `Call ${waiting} hot ${waiting === 1 ? "lead" : "leads"} before raising ad spend`, "They have not been contacted yet. More ads will not help until these are followed up."]);
  if (best) actions.push(["good", "Grow", `${sourceLabel(best.source)} enrols best at ${best.winPct}%`, "Protect this channel first. Raise its budget in small steps and watch whether the enrolment rate holds."]);
  if (worst) actions.push(["fix", "Fix", `${sourceLabel(worst.source)} enrols at ${worst.winPct}%`, worst.hotPct < 50 ? "Many of these leads are not a good fit. Tighten the audience and state the child age range in the ad." : "The leads are good but few enrol. Check how fast they are contacted and what the demo class offers."]);

  const bar = (label: string, value: string | number, share: number) => (
    <li><div><span>{label}</span><b>{value}</b></div><i><u style={{ width: `${share}%` }} /></i></li>
  );

  return (
    <div className="ad">
      <p className="ad-note">Based on enquiries from the last 30 days. Spend is remembered on this computer only.</p>

      <div className="ad-kpis">
        {kpis.map(([label, value, sub, Icon, tone]) => (
          <div key={label}><span className={`ad-ico ${tone}`}><Icon size={19} /></span><small>{label}</small><b>{value}</b><em>{sub}</em></div>
        ))}
      </div>

      <h2 className="ad-h">What to do now</h2>
      {!actions.length ? <Empty icon={Lightbulb} title="No suggestions yet" description="They appear once a channel has at least 5 enquiries and someone has enrolled." /> : (
        <ol className="ad-actions">
          {actions.map(([tone, tag, title, text], i) => (
            <li key={tag} className={tone}><header><i>{i + 1}</i><span>{tag}</span></header><h3>{title}</h3><p>{text}</p></li>
          ))}
        </ol>
      )}

      <h2 className="ad-h">Paid channels</h2>
      <div className="ad-two">
        {paid.map((c) => (
          <section key={c.source} className="ad-channel">
            <header><span><Brand name={c.source} size={24} /></span><b>{sourceLabel(c.source)}</b>{best?.source === c.source && <em>Enrols best</em>}</header>
            <ul>
              {bar("Enquiries", c.leads, percent(c.leads, most))}
              {bar("Hot leads", `${c.hot} · ${c.hotPct}%`, c.hotPct)}
              {bar("Enrolled", `${c.enrolled} · ${c.winPct}%`, c.winPct)}
            </ul>
            <label>Spend this month (₹)<input type="number" min="0" placeholder="0" value={spend[c.source] ?? ""} onChange={(e) => saveSpend(c.source, e.target.value)} /></label>
            <dl>
              <div><dt>Per enquiry</dt><dd>{c.money && c.leads ? rupees(c.money / c.leads) : "—"}</dd></div>
              <div><dt>Per enrolment</dt><dd>{c.money && c.enrolled ? rupees(c.money / c.enrolled) : "—"}</dd></div>
            </dl>
          </section>
        ))}
      </div>

      {other.length > 0 && (
        <Card title="Other channels">
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th>Channel</th><th>Enquiries</th><th>Hot</th><th>Enrolled</th></tr></thead>
              <tbody>
                {other.map((c) => (
                  <tr key={c.source}><td><b><Brand name={c.source} /> {sourceLabel(c.source)}</b></td><td data-label="Enquiries">{c.leads}</td><td data-label="Hot">{c.hotPct}%</td><td data-label="Enrolled">{c.winPct}%</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}

const LINKS: [keyof LeadIntegrations, string, string, string][] = [
  ["meta", "Meta Lead Ads", "Ad form leads arrive here by themselves.", "Set Meta:VerifyToken, Meta:AppSecret and Meta:PageToken on the server."],
  ["google", "Google Sheets", "Every new and updated lead is copied to your sheet.", "Follow docs/google-sheet-sync.gs, then set GoogleSheet:WebhookUrl and GoogleSheet:Secret."],
  ["alerts", "Instant alerts", "You are told as soon as a lead arrives.", "Set Leads:NotifyEmail or Leads:WebhookUrl on the server."],
];

export function Integrations({ integrations }: { integrations: LeadIntegrations }) {
  const webhook = `${(import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "")}/api/meta/leads`;
  return (
    <>
      <div className="la-links">
        {LINKS.map(([key, name, on, off]) => (
          <div key={key}>
            <header>
              <span className={`la-ico ${key}`}>{key === "alerts" ? <Mail size={20} /> : <Brand name={key} size={24} />}</span>
              <b>{name}</b>
              <Pill tone={integrations[key] ? "green" : "amber"}>{integrations[key] ? "connected" : "not set up"}</Pill>
            </header>
            <small>{integrations[key] ? on : off}</small>
          </div>
        ))}
      </div>
      <p className="help">Meta webhook address: <code>{webhook}</code> (Meta needs your live https address, not localhost).</p>
    </>
  );
}

// Mirrors the points in the server's LeadScorer.
const RULES: [string, number][] = [
  ["Phone number given", 25],
  ["Child age 3.5 to 14", 25],
  ["Wants a call within 24 hours", 25],
  ["Ready to invest in classes", 15],
  ["Asks about a programme or a demo", 10],
  ["Email given", 5],
  ["Not ready to invest", -20],
  ["Child younger than 3 or older than 16", -25],
];

export function Rules() {
  return (
    <div className="ru">
      <div className="ru-bands">
        {[["hot", "70 to 100", "Follow up today"], ["warm", "45 to 69", "Follow up tomorrow"], ["cold", "Below 45", "Follow up in 3 days"]].map(([tier, range, when]) => (
          <div key={tier} className={tier}><span>{tier}</span><b>{range}</b><small>{when}</small></div>
        ))}
      </div>
      <div className="ru-two">
        {([["Adds points", true], ["Takes points away", false]] as const).map(([title, positive]) => (
          <Card key={title} title={title}>
            <ul>
              {RULES.filter(([, p]) => p > 0 === positive).map(([why, points]) => (
                <li key={why}><span>{why}</span><b className={positive ? "up" : "down"}>{positive ? `+${points}` : `−${-points}`}</b></li>
              ))}
            </ul>
          </Card>
        ))}
      </div>
      <p className="help">The score is kept between 0 and 100.</p>
    </div>
  );
}
