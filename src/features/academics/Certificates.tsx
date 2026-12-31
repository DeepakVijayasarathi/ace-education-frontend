/** Issue, download and revoke certificates. */
import { useState, type FormEvent } from "react";
import { Award, Download, Loader2, Plus, SearchX } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { InlineAlert } from "@/components/InlineAlert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useApiData } from "@/api/hooks";
import {
  downloadCertificate, issueCertificate, listBatchStudents, listCertificates, revokeCertificate,
  type Certificate, type Student,
} from "@/api/academics";
import { localToday } from "@/api/staffAttendance";
import { userMessage } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import { BatchPicker, useBatches } from "./BatchPicker";

export default function Certificates({ canIssue }: { canIssue: boolean }) {
  const { toast } = useToast();
  const { data, loading, error, reload } = useApiData<Certificate[]>(listCertificates, []);
  const [issuing, setIssuing] = useState(false);
  const [search, setSearch] = useState("");
  const shown = data.filter((c) => `${c.childName} ${c.title} ${c.code}`.toLowerCase().includes(search.toLowerCase()));

  async function act(run: () => Promise<void>) {
    try {
      await run();
    } catch (e) {
      toast({ title: userMessage(e), variant: "error" });
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Academics"
        title="Certificates"
        description="Each certificate has a code anyone can check online."
        actions={canIssue && <Button onClick={() => setIssuing(true)}><Plus className="h-4 w-4" /> Issue certificate</Button>}
      />
      {error && <InlineAlert variant="error">{error}</InlineAlert>}
      <Card>
        <CardContent className="pt-6">
          <Input placeholder="Search by student, title or code" aria-label="Search certificates" value={search} onChange={(e) => setSearch(e.target.value)} />
          {!shown.length ? (
            loading ? (
              <p className="mt-3 text-sm text-muted-foreground">Loading…</p>
            ) : data.length ? (
              <EmptyState icon={SearchX} title="No certificates match" description="Try another name, title or code." className="mt-3 py-8" />
            ) : (
              !error && (
                <EmptyState
                  icon={Award}
                  title="No certificates to show"
                  description={canIssue ? "Click “Issue certificate” to celebrate a student's success." : "They appear here once they are issued."}
                  className="mt-3 py-8"
                />
              )
            )
          ) : (
            <ul className="mt-3 divide-y">
              {shown.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                  <div>
                    <p className="font-medium">{c.childName} · {c.title}</p>
                    <p className="text-muted-foreground">{c.courseName} · {formatDate(c.issuedOn)} · Code {c.code}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {c.revoked && <Badge variant="secondary">Revoked</Badge>}
                    <Button size="sm" variant="outline" onClick={() => act(() => downloadCertificate(c))}><Download className="h-4 w-4" /> PDF</Button>
                    {canIssue && !c.revoked && (
                      <Button
                        size="sm" variant="ghost"
                        onClick={() => window.confirm(`Revoke ${c.childName}'s certificate? This can't be undone.`) && act(async () => { await revokeCertificate(c.id); reload(); })}
                      >
                        Revoke
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
      {issuing && <IssueDialog onClose={() => setIssuing(false)} onSaved={reload} />}
    </div>
  );
}

function IssueDialog({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const { batches, batchId, setBatchId } = useBatches();
  const [childId, setChildId] = useState("");
  const [title, setTitle] = useState("Certificate of Completion");
  const [issuedOn, setIssuedOn] = useState(localToday());
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!childId) {
      setError("Choose a student.");
      return;
    }
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await issueCertificate({ childId, batchId, title, issuedOn });
      onSaved();
      onClose();
    } catch (err) {
      setError(userMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Issue certificate</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="flex flex-col gap-3">
          <BatchPicker batches={batches} value={batchId} onChange={(id) => { setBatchId(id); setChildId(""); }} />
          {batchId && <StudentSelect key={batchId} batchId={batchId} value={childId} onChange={setChildId} />}
          <div className="grid gap-1.5"><Label htmlFor="ct-title">Title</Label><Input id="ct-title" required maxLength={150} value={title} onChange={(e) => setTitle(e.target.value)} /></div>
          <div className="grid gap-1.5"><Label htmlFor="ct-date">Date</Label><Input id="ct-date" type="date" required value={issuedOn} onChange={(e) => setIssuedOn(e.target.value)} /></div>
          {error && <InlineAlert variant="error">{error}</InlineAlert>}
          <Button type="submit" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />} Issue</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function StudentSelect({ batchId, value, onChange }: { batchId: string; value: string; onChange: (id: string) => void }) {
  const students = useApiData<Student[]>(() => listBatchStudents(batchId), []);
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label="Student">
        <SelectValue placeholder={students.data.length || students.loading ? "Choose a student" : "No students in this batch"} />
      </SelectTrigger>
      <SelectContent>
        {students.data.map((s) => <SelectItem key={s.childId} value={s.childId}>{s.name}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}
