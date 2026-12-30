import { useRef, useState } from "react";
import { Check, Download, Loader2, Upload, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { userMessage } from "@/lib/api";
import { DOCUMENT_ACCEPT, documentProblem, type ChecklistItem, type StudentDocument } from "@/api/studentRecords";

interface DocumentChecklistProps {
  items: ChecklistItem[];
  onUpload: (requirementId: string, file: File) => Promise<unknown>;
  onDownload: (document: StudentDocument) => Promise<unknown>;
  /** Staff only: verify or reject. Parents don't get these controls, and can't replace a verified file. */
  onReview?: (documentId: string, approve: boolean, reason?: string) => Promise<unknown>;
}

const STATUS = {
  Pending: { label: "Being checked", variant: "warning" },
  Verified: { label: "Verified", variant: "success" },
  Rejected: { label: "Rejected", variant: "destructive" },
} as const;

export function DocumentChecklist({ items, onUpload, onDownload, onReview }: DocumentChecklistProps) {
  if (items.length === 0) return <p className="text-sm text-muted-foreground">No documents are needed right now.</p>;
  return (
    <ul className="divide-y divide-border">
      {items.map((item) => (
        <ChecklistRow key={item.requirementId} item={item} onUpload={onUpload} onDownload={onDownload} onReview={onReview} />
      ))}
    </ul>
  );
}

function ChecklistRow({ item, onUpload, onDownload, onReview }: Omit<DocumentChecklistProps, "items"> & { item: ChecklistItem }) {
  const { toast } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const document = item.document;

  async function run(action: () => Promise<unknown>, failure: string) {
    setBusy(true);
    try {
      await action();
      return true;
    } catch (err) {
      toast({ variant: "error", title: failure, description: userMessage(err) });
      return false;
    } finally {
      setBusy(false);
    }
  }

  function pick(file: File | undefined) {
    if (!file) return;
    const problem = documentProblem(file);
    if (problem) {
      toast({ variant: "error", title: "Can't upload this file", description: problem });
      return;
    }
    void run(() => onUpload(item.requirementId, file), "Upload failed");
  }

  return (
    <li className="py-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="font-semibold text-foreground">
            {item.name}
            {!item.isMandatory && <span className="ml-1 text-xs font-normal text-muted-foreground">(optional)</span>}
          </p>
          {item.description && <p className="text-xs text-muted-foreground">{item.description}</p>}
          {document && <p className="truncate text-xs text-muted-foreground">{document.fileName}</p>}
          {document?.status === "Rejected" && document.rejectionReason && (
            <p className="text-xs text-destructive">{document.rejectionReason}</p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {document ? (
            <Badge variant={STATUS[document.status].variant}>{STATUS[document.status].label}</Badge>
          ) : (
            <Badge variant="muted">Not uploaded</Badge>
          )}
          {busy && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
          {document && (
            <Button size="sm" variant="outline" disabled={busy} aria-label={`Download ${item.name}`} onClick={() => run(() => onDownload(document), "Download failed")}>
              <Download className="h-3.5 w-3.5" />
            </Button>
          )}
          {(onReview || document?.status !== "Verified") && (
            <Button size="sm" variant="outline" disabled={busy} onClick={() => inputRef.current?.click()}>
              <Upload className="h-3.5 w-3.5" /> {document ? "Replace" : "Upload"}
            </Button>
          )}
          {onReview && document && document.status !== "Verified" && (
            <Button size="sm" disabled={busy} onClick={() => run(() => onReview(document.id, true), "Couldn't verify")}>
              <Check className="h-3.5 w-3.5" /> Verify
            </Button>
          )}
          {onReview && document && document.status !== "Rejected" && (
            <Button size="sm" variant="outline" disabled={busy} onClick={() => setRejecting((v) => !v)}>
              <X className="h-3.5 w-3.5" /> Reject
            </Button>
          )}
          <input
            ref={inputRef}
            type="file"
            accept={DOCUMENT_ACCEPT}
            aria-label={`File for ${item.name}`}
            className="hidden"
            onChange={(e) => {
              pick(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </div>
      </div>
      {rejecting && onReview && document && (
        <form
          className="mt-2 flex flex-col gap-2 sm:flex-row"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await run(() => onReview(document.id, false, reason.trim()), "Couldn't reject")) {
              setRejecting(false);
              setReason("");
            }
          }}
        >
          <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why? The parent will see this." aria-label="Reason for rejecting" maxLength={500} />
          <Button size="sm" type="submit" variant="destructive" disabled={busy || !reason.trim()}>
            Reject file
          </Button>
        </form>
      )}
    </li>
  );
}
