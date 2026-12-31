import { useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { InlineAlert } from "@/components/InlineAlert";
import { DataTable, type DataTableColumn } from "@/components/DataTable";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useApiData } from "@/api/hooks";
import {
  approveDeletion,
  listDeletionRequests,
  previewDeletion,
  rejectDeletion,
  type DeletionPreview,
  type DeletionRequest,
} from "@/api/accountDeletion";
import { userMessage } from "@/lib/api";
import { displayEmail } from "@/lib/parentLogin";
import { formatDate } from "@/lib/utils";

export default function DeletionRequests() {
  const { toast } = useToast();
  const { data, loading, error, reload } = useApiData<DeletionRequest[]>(listDeletionRequests, []);
  const [approving, setApproving] = useState<{ request: DeletionRequest; preview: DeletionPreview } | null>(null);
  const [rejecting, setRejecting] = useState<DeletionRequest | null>(null);
  const [note, setNote] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);

  async function startApprove(request: DeletionRequest) {
    setActionError(null);
    try {
      setApproving({ request, preview: await previewDeletion(request.id) });
    } catch (err) {
      setActionError(userMessage(err, "Could not check what would be deleted."));
    }
  }

  const columns: DataTableColumn<DeletionRequest>[] = [
    {
      key: "who",
      header: "Account",
      render: (r) => (
        <div>
          <p className="font-semibold">{r.accountName ?? (r.status === "Completed" ? "Deleted account" : "No matching account")}</p>
          <p className="break-all text-xs text-muted-foreground">
            {[r.accountRole, displayEmail(r.contact)].filter(Boolean).join(" · ")}
          </p>
        </div>
      ),
    },
    {
      key: "request",
      header: "Request",
      render: (r) => (
        <div className="text-xs">
          <p>
            {formatDate(r.requestedAtUtc)} · {r.fromWeb ? "Website: confirm it is them first" : "Signed in, PIN confirmed"}
          </p>
          {r.reason && <p className="text-muted-foreground">{r.reason}</p>}
          {r.adminNote && <p className="text-muted-foreground">Rejected: {r.adminNote}</p>}
        </div>
      ),
    },
    { key: "status", header: "Status", render: (r) => <Badge variant={r.status === "Pending" ? "default" : "secondary"}>{r.status}</Badge> },
    {
      key: "actions",
      header: "",
      render: (r) =>
        r.status === "Pending" && (
          <div className="flex flex-wrap justify-end gap-2">
            {r.accountName && (
              <Button size="sm" variant="destructive" onClick={() => startApprove(r)}>
                Approve
              </Button>
            )}
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setNote("");
                setRejecting(r);
              }}
            >
              Reject
            </Button>
          </div>
        ),
    },
  ];

  return (
    <div>
      <PageHeader eyebrow="Accounts" title="Account Deletion" description="People who asked for their account to be deleted." />
      {(error || actionError) && <InlineAlert variant="error" className="mb-4">{actionError ?? error}</InlineAlert>}
      <DataTable
        data={data}
        columns={columns}
        rowKey={(r) => r.id}
        loading={loading}
        emptyTitle="No deletion requests"
        emptyDescription="Requests from the portals and the website appear here."
      />

      <ConfirmDialog
        open={approving !== null}
        onOpenChange={(open) => !open && setApproving(null)}
        title={`Permanently delete ${approving?.preview.targetName ?? "this account"}?`}
        description={
          <span className="block">
            This cannot be undone. Invoice and payment copies are kept.
            {approving?.preview.items.map((i) => (
              <span key={i.table} className="block">
                {i.label}: {i.count}
              </span>
            ))}
          </span>
        }
        confirmLabel="Delete account"
        destructive
        onConfirm={async () => {
          await approveDeletion(approving!.request.id);
          toast({ title: "Account deleted" });
          reload();
        }}
      />

      <ConfirmDialog
        open={rejecting !== null}
        onOpenChange={(open) => !open && setRejecting(null)}
        title="Reject this request?"
        confirmLabel="Reject"
        confirmDisabled={!note.trim()}
        onConfirm={async () => {
          await rejectDeletion(rejecting!.id, note.trim());
          toast({ title: "Request rejected" });
          reload();
        }}
      >
        <div className="grid gap-1.5">
          <Label htmlFor="reject-note">Reason (the account holder sees it)</Label>
          <Textarea id="reject-note" maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
      </ConfirmDialog>
    </div>
  );
}
