import { useState } from "react";
import { BellRing, Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { ErrorState } from "@/components/ErrorState";
import { WhatsAppLink } from "@/components/WhatsAppLink";
import { useApiData } from "@/api/hooks";
import { listInstalmentsDue, markInstalmentCollected, type InstalmentDue } from "@/api/batches";
import { instalmentStage } from "@/lib/batchSetup";
import { useSession } from "@/state/session";
import { useToast } from "@/hooks/use-toast";

/** Batches from two classes before their next instalment, with the parents to call. */
export function InstalmentsDuePanel() {
  const { hasPermission } = useSession();
  const { toast } = useToast();
  const { data, loading, error, reload } = useApiData<InstalmentDue[]>(() => listInstalmentsDue(), []);
  const [closing, setClosing] = useState<InstalmentDue | null>(null);

  if (error) return <ErrorState title="Couldn't load the instalments" description={error} onRetry={reload} />;
  if (data.length === 0) {
    return (
      <p className="rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
        {loading ? "Loading…" : "No instalments to collect now. A batch shows here from two classes before its instalment is due."}
      </p>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {data.map((b) => (
        <Card key={b.batchId} className="flex flex-col gap-3 p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="flex items-center gap-2 font-semibold text-foreground"><BellRing className="h-4 w-4 shrink-0 text-warning" /> {b.batchName}</p>
              <p className="text-xs text-muted-foreground">{b.courseName}{b.ownerName ? ` · ${b.ownerName}'s batch` : ""}</p>
            </div>
            <Badge variant={b.completedSessions >= b.dueAfterSessions ? "destructive" : "warning"}>{instalmentStage(b.completedSessions, b.dueAfterSessions)}</Badge>
          </div>
          <p className="text-sm text-foreground">{b.completedSessions} classes done. Instalment is after class {b.dueAfterSessions}.</p>
          {b.students.length === 0 ? (
            <p className="text-sm text-muted-foreground">No students in this batch.</p>
          ) : (
            <ul className="divide-y divide-border rounded-lg border border-border text-sm">
              {b.students.map((s, i) => (
                <li key={`${s.childName}-${i}`} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
                  <span><span className="font-medium text-foreground">{s.childName}</span> <span className="text-muted-foreground">({s.parentName})</span></span>
                  {s.parentPhone ? <WhatsAppLink phone={s.parentPhone} /> : <span className="text-xs text-muted-foreground">No number</span>}
                </li>
              ))}
            </ul>
          )}
          {hasPermission("BillingFinance", "Edit") && (
            <Button size="sm" variant="outline" className="self-start" onClick={() => setClosing(b)}><Check className="h-4 w-4" /> Everyone has paid</Button>
          )}
        </Card>
      ))}
      <ConfirmDialog
        open={closing !== null}
        onOpenChange={(open) => !open && setClosing(null)}
        title="Has every parent in this batch paid?"
        description={`"${closing?.batchName}" leaves this list and gets no more instalment reminders. Payments are not recorded here; do that on each invoice.`}
        confirmLabel="Yes, all paid"
        onConfirm={async () => {
          await markInstalmentCollected(closing!.batchId);
          toast({ variant: "success", title: "Instalment closed" });
          reload();
        }}
      />
    </div>
  );
}
