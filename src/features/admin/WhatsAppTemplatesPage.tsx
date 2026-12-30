import { useState } from "react";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { WhatsAppTemplateForm, WhatsAppTemplateList } from "./WhatsAppTemplates";

/** A standalone screen for WhatsApp templates and Meta's approval status, outside the Campaigns tabs. */
export default function WhatsAppTemplatesPage() {
  const [creating, setCreating] = useState(false);

  if (creating) return <WhatsAppTemplateForm onClose={() => setCreating(false)} onCreated={() => setCreating(false)} />;

  return (
    <div>
      <PageHeader
        title="WhatsApp Templates"
        description="The message templates Meta has approved, or is still checking, for use in campaigns and automations."
        actions={<Button onClick={() => setCreating(true)}><Plus className="h-4 w-4" />New template</Button>}
      />
      <WhatsAppTemplateList />
    </div>
  );
}
