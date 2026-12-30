import { DataTable, type DataTableColumn } from "@/components/DataTable";
import { PageHeader } from "@/components/PageHeader";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import { useApiData } from "@/api/hooks";
import { getWhatsAppLog, type CampaignMessageStatus, type WhatsAppLogMessage } from "@/api/whatsappCampaigns";
import { DEMO_LOG, TRIGGERS } from "./whatsappCampaignShared";

const MESSAGE_STATUS: Record<CampaignMessageStatus, { label: string; variant: BadgeProps["variant"] }> = {
  Pending: { label: "Waiting", variant: "muted" },
  Sending: { label: "Sending", variant: "warning" },
  Sent: { label: "Sent", variant: "default" },
  Delivered: { label: "Delivered", variant: "success" },
  Read: { label: "Read", variant: "success" },
  Failed: { label: "Failed", variant: "destructive" },
  Skipped: { label: "Left out", variant: "muted" },
};

const COLUMNS: DataTableColumn<WhatsAppLogMessage>[] = [
  { key: "name", header: "Name", render: (m) => m.name, accessor: (m) => m.name, sortable: true },
  { key: "phone", header: "Number", render: (m) => (m.phone ? `+${m.phone}` : "—") },
  { key: "campaign", header: "Campaign", render: (m) => `${m.campaignName} (${TRIGGERS[m.trigger].title})`, accessor: (m) => m.campaignName, sortable: true },
  {
    key: "status", header: "Status", accessor: (m) => m.status, sortable: true,
    render: (m) => (
      <div>
        <Badge variant={MESSAGE_STATUS[m.status].variant}>{MESSAGE_STATUS[m.status].label}</Badge>
        {m.interested && <Badge className="ml-1.5" variant="warning">Interested</Badge>}
        {m.error && <p className="mt-1 text-xs text-muted-foreground">{m.error}</p>}
      </div>
    ),
  },
  {
    key: "sent", header: "Sent", accessor: (m) => m.sentAtUtc ?? m.createdAtUtc, sortable: true,
    render: (m) => formatDate(m.sentAtUtc ?? m.createdAtUtc, "datetime"),
  },
];

/** Every WhatsApp campaign and automation message, across all campaigns, newest first. */
export default function WhatsAppLog() {
  const { data, loading, error, reload } = useApiData(getWhatsAppLog, DEMO_LOG);
  return (
    <div>
      <PageHeader title="WhatsApp Log" description="Every WhatsApp message sent from campaigns and automations, across all of them, with who got it and what happened." />
      <DataTable
        data={data}
        columns={COLUMNS}
        rowKey={(m) => m.id}
        loading={loading}
        error={error}
        onRetry={reload}
        searchPlaceholder="Search by name, number or campaign…"
        searchFn={(m, q) => `${m.name} ${m.phone} ${m.campaignName}`.toLowerCase().includes(q.toLowerCase())}
        emptyTitle="Nothing sent yet"
        emptyDescription="Messages show here once a campaign or automation sends."
      />
    </div>
  );
}
