import { useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { RefreshCw } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { InlineAlert } from "@/components/InlineAlert";
import { Button } from "@/components/ui/button";
import { useApiData } from "@/api/hooks";
import { getLeadIntegrations, listLeads, type Lead, type LeadIntegrations } from "@/api/leads";
import { LeadDrawer } from "./parts";
import { Loading } from "./ui";
import { BlogAdmin } from "./blog";
import { SeoCenter } from "./seoCenter";
import { ReferralAdmin } from "./referrals";
import { RenewalAdmin } from "./renewals";
import { InternationalAdmin } from "./international";
import { Dashboard, Enquiries, FollowUps, Pipeline, Queue, type ViewProps } from "./views";
import { LeadGroups } from "./groups";
import { Ads, Integrations, Rules } from "./insights";
import { DEMO_LEADS, groupsIn } from "./shared";
import "./marketing.css";

const VIEWS: Record<string, [string, string, (props: ViewProps) => JSX.Element]> = {
  "": ["Lead Dashboard", "Every new lead is scored, scheduled and queued for follow-up.", Dashboard],
  queue: ["Today's Queue", "Who to contact now, hottest first.", Queue],
  "follow-ups": ["Follow-ups", "Who to message again, and when.", FollowUps],
  pipeline: ["Pipeline", "Every enquiry by stage.", Pipeline],
  enquiries: ["All Enquiries", "Website, Meta ad and WhatsApp leads.", Enquiries],
  groups: ["Lead Groups", "Every group and how many leads are in it.", LeadGroups],
  ads: ["Ads Strategy", "What to spend on, what to fix and what to test next.", Ads],
  integrations: ["Lead Sources", "Where leads come from and where they go.", Integrations],
  rules: ["Scoring Rules", "How each lead gets its score.", Rules],
};

// Website content: these need no leads, and are gated on Settings rather than Admission.
const CONTENT: Record<string, [string, string, () => JSX.Element]> = {
  blog: ["Blog", "Write, schedule and improve articles for the website.", BlogAdmin],
  referrals: ["Referrals", "Who referred whom, and the cashback due.", ReferralAdmin],
  renewals: ["Renewals", "Who is due to renew, and which batches are opening.", RenewalAdmin],
  international: ["International", "Exchange rates and payment reconciliation.", InternationalAdmin],
  seo: ["SEO Center", "How the website shows up in search and in shared links.", SeoCenter],
};

export default function Marketing() {
  const { view = "" } = useParams();
  const content = CONTENT[view];
  if (!content) return <LeadScreens view={view} />;
  const [title, description, View] = content;
  return (
    <>
      <PageHeader eyebrow="Marketing" title={title} description={description} />
      <div className="mk">
        <View />
      </div>
    </>
  );
}

function LeadScreens({ view }: { view: string }) {
  const { data: leads, loading, error, reload } = useApiData<Lead[]>(listLeads, DEMO_LEADS);
  const { data: integrations, error: sourcesError } = useApiData<LeadIntegrations>(getLeadIntegrations, { meta: false, google: false, alerts: false });
  const [selected, setSelected] = useState<{ id: string; bookDemo: boolean } | null>(null);
  const navigate = useNavigate();
  const entry = VIEWS[view];
  if (!entry) return <Navigate to="/admin/marketing" replace />;

  const [title, description, View] = entry;
  const current = leads.find((l) => l.id === selected?.id);

  return (
    <>
      <PageHeader eyebrow="Marketing" title={title} description={description} actions={<Button variant="outline" onClick={reload}><RefreshCw /> Refresh</Button>} />
      {error && <InlineAlert variant="error" className="mb-4">{error}</InlineAlert>}
      {view === "integrations" && sourcesError && !error && <InlineAlert variant="error" className="mb-4">Couldn&apos;t check what is connected: {sourcesError}</InlineAlert>}
      {loading && !leads.length ? (
        <Loading />
      ) : (
        <div className="mk">
          <View
            leads={leads}
            open={(id, bookDemo = false) => setSelected({ id, bookDemo })}
            reload={reload}
            goto={(to) => navigate(`/admin/marketing/${to}`)}
            integrations={integrations}
          />
        </div>
      )}
      {current && <LeadDrawer key={current.id} lead={current} groups={groupsIn(leads)} bookDemo={selected?.bookDemo} onClose={() => setSelected(null)} onChanged={reload} />}
    </>
  );
}
