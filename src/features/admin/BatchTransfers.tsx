import { useState, type FormEvent } from "react";
import { ArrowRightLeft, Loader2 } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { InlineAlert } from "@/components/InlineAlert";
import { DataTable, type DataTableColumn } from "@/components/DataTable";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useApiData } from "@/api/hooks";
import { listBatches, listBatchEnrollments, type ApiBatch, type ApiBatchStudent } from "@/api/batches";
import { listBatchTransfers, transferStudent, type BatchTransfer } from "@/api/batchTransfers";
import { userMessage } from "@/lib/api";
import { formatDate } from "@/lib/utils";

export default function BatchTransfers() {
  const { toast } = useToast();
  const { data: batches, error: batchesError, reload: reloadBatches } = useApiData<ApiBatch[]>(() => listBatches(), []);
  const { data: history, loading, error: historyError, reload: reloadHistory } = useApiData<BatchTransfer[]>(() => listBatchTransfers(), []);

  const [fromId, setFromId] = useState("");
  const [childId, setChildId] = useState("");
  const [toId, setToId] = useState("");
  const [reason, setReason] = useState("");
  const [cancelEmpty, setCancelEmpty] = useState(false);
  const [students, setStudents] = useState<ApiBatchStudent[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);

  const from = batches.find((b) => b.id === fromId);

  async function pickSource(id: string) {
    setFromId(id);
    setChildId("");
    setToId("");
    setStudents([]);
    setError(null);
    try {
      setStudents(await listBatchEnrollments(id));
    } catch (err) {
      setError(userMessage(err, "Could not load this batch's students."));
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setWarnings([]);
    try {
      const result = await transferStudent({ childId, fromBatchId: fromId, toBatchId: toId, reason: reason.trim(), cancelSourceSessionsIfEmpty: cancelEmpty });
      toast({ title: `${result.childName} moved to ${result.toBatchName}` });
      setWarnings(result.warnings);
      setFromId("");
      setChildId("");
      setToId("");
      setReason("");
      setCancelEmpty(false);
      setStudents([]);
      reloadHistory();
      reloadBatches();
    } catch (err) {
      setError(userMessage(err, "Could not move the student."));
    } finally {
      setBusy(false);
    }
  }

  const columns: DataTableColumn<BatchTransfer>[] = [
    { key: "date", header: "Date", render: (t) => formatDate(t.transferredAtUtc.slice(0, 10)), accessor: (t) => t.transferredAtUtc, sortable: true },
    { key: "child", header: "Student", render: (t) => <span className="font-semibold">{t.childName}</span>, accessor: (t) => t.childName, sortable: true },
    { key: "move", header: "Moved", render: (t) => `${t.fromBatchName} → ${t.toBatchName}` },
    { key: "reason", header: "Reason", render: (t) => t.reason },
    { key: "by", header: "By", render: (t) => t.transferredBy ?? "—" },
  ];

  const loadError = batchesError ?? historyError;

  return (
    <div>
      <PageHeader eyebrow="Students" title="Batch Transfers" description="Move a child to another batch and keep a record of why. Invoices and fee plans are never changed here." />

      {loadError && <InlineAlert variant="warning" className="mb-4">{loadError}</InlineAlert>}
      {warnings.length > 0 && (
        <InlineAlert variant="warning" className="mb-4">
          <p className="font-semibold">Moved. Please check:</p>
          <ul className="mt-1 list-disc pl-5">
            {warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </InlineAlert>
      )}

      <Card className="mb-6 p-5">
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="from-batch">Current batch</Label>
            <Select value={fromId} onValueChange={pickSource}>
              <SelectTrigger id="from-batch">
                <SelectValue placeholder="Choose batch" />
              </SelectTrigger>
              <SelectContent>
                {batches.filter((b) => b.enrolledCount > 0).map((b) => (
                  <SelectItem key={b.id} value={b.id}>
                    {b.name} · {b.courseName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="student">Student</Label>
            <Select value={childId} onValueChange={setChildId} disabled={!fromId}>
              <SelectTrigger id="student">
                <SelectValue placeholder="Choose student" />
              </SelectTrigger>
              <SelectContent>
                {students.map((s) => (
                  <SelectItem key={s.childId} value={s.childId}>
                    {s.childName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="to-batch">New batch</Label>
            <Select value={toId} onValueChange={setToId} disabled={!fromId}>
              <SelectTrigger id="to-batch">
                <SelectValue placeholder="Choose batch" />
              </SelectTrigger>
              <SelectContent>
                {batches.filter((b) => b.status === "Active" && b.id !== fromId).map((b) => (
                  <SelectItem key={b.id} value={b.id} disabled={b.enrolledCount >= b.capacity}>
                    {b.name} · {b.courseName} ({b.enrolledCount}/{b.capacity}
                    {b.enrolledCount >= b.capacity ? ", full" : ""})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5 sm:col-span-3">
            <Label htmlFor="reason">Reason</Label>
            <Textarea id="reason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} rows={2} placeholder="e.g. Parent asked for an evening slot" />
          </div>
          {from?.enrolledCount === 1 && (
            <label className="flex items-center gap-2 text-sm sm:col-span-3">
              <Checkbox checked={cancelEmpty} onCheckedChange={(v) => setCancelEmpty(v === true)} />
              This is the only student in {from.name}. Cancel its upcoming classes.
            </label>
          )}
          {error && <InlineAlert variant="error" className="sm:col-span-3">{error}</InlineAlert>}
          <div className="sm:col-span-3">
            <Button type="submit" className="w-full sm:w-auto" disabled={busy || !fromId || !childId || !toId || !reason.trim()}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRightLeft className="h-4 w-4" />}
              Move student
            </Button>
          </div>
        </form>
      </Card>

      <DataTable
        data={history}
        columns={columns}
        rowKey={(t) => t.id}
        loading={loading}
        searchPlaceholder="Search transfers"
        searchFn={(t, q) => `${t.childName} ${t.fromBatchName} ${t.toBatchName} ${t.reason}`.toLowerCase().includes(q.toLowerCase())}
        emptyTitle="No transfers yet"
        emptyDescription="Moves you make are listed here."
      />
    </div>
  );
}
