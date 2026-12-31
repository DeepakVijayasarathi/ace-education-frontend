import { useMemo, useState, type FormEvent } from "react";
import { Download, GraduationCap, Loader2, UserMinus } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { InlineAlert } from "@/components/InlineAlert";
import { DataTable, type DataTableColumn } from "@/components/DataTable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useApiData } from "@/api/hooks";
import { exportAlumni, listAlumni, markAlumni, restoreAlumni, type Alumnus, type AlumniStatus } from "@/api/alumni";
import { DEMO_ALUMNI } from "@/data/studentLists";
import { WhatsAppLink } from "@/components/WhatsAppLink";
import { listStudents, type StudentRow } from "@/api/users";
import { userMessage } from "@/lib/api";
import { formatDate } from "@/lib/utils";

const STATUS_LABEL: Record<AlumniStatus, string> = { PassedOut: "Passed out", Left: "Left" };
const today = () => new Date().toLocaleDateString("en-CA");

export default function Alumni() {
  const { toast } = useToast();
  const { data: alumni, loading, error, reload } = useApiData<Alumnus[]>(() => listAlumni(), DEMO_ALUMNI);
  const [status, setStatus] = useState<AlumniStatus | "">("");
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const rows = useMemo(() => (status ? alumni.filter((a) => a.status === status) : alumni), [alumni, status]);

  async function run(action: () => Promise<void>, fallback: string) {
    setBusy(true);
    setActionError(null);
    try {
      await action();
    } catch (err) {
      setActionError(userMessage(err, fallback));
    } finally {
      setBusy(false);
    }
  }

  function restore(a: Alumnus) {
    if (!window.confirm(`Bring ${a.childName} back as an active student? You will need to assign a batch again.`)) return;
    void run(async () => {
      await restoreAlumni(a.childId);
      toast({ title: `${a.childName} is active again` });
      reload();
    }, "Could not restore this student.");
  }

  const columns: DataTableColumn<Alumnus>[] = [
    { key: "child", header: "Child's Name", render: (a) => <span className="font-semibold">{a.childName}</span>, accessor: (a) => a.childName, sortable: true },
    { key: "parent", header: "Parent's Name", render: (a) => a.parentName, accessor: (a) => a.parentName, sortable: true },
    { key: "whatsapp", header: "WhatsApp Number", render: (a) => <WhatsAppLink phone={a.parentPhone} /> },
    { key: "course", header: "Course", render: (a) => a.lastCourses ?? "—", accessor: (a) => a.lastCourses ?? "", sortable: true },
    { key: "age", header: "Age", render: (a) => a.age ?? "—", accessor: (a) => a.age ?? -1, sortable: true },
    { key: "status", header: "Status", render: (a) => (
      <div>
        <Badge variant={a.status === "PassedOut" ? "success" : "outline"}>{STATUS_LABEL[a.status]}</Badge>
        {a.notes && <p className="mt-1 max-w-[16rem] text-xs text-muted-foreground">{a.notes}</p>}
      </div>
    ) },
    { key: "leftOn", header: "Date", render: (a) => formatDate(a.leftOn), accessor: (a) => a.leftOn, sortable: true },
    {
      key: "actions",
      header: "",
      render: (a) => (
        <Button variant="ghost" size="sm" disabled={busy} onClick={() => restore(a)}>
          Rejoin
        </Button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Students"
        title="Alumni"
        description="Children who have passed out or left. Their past classes, results and invoices are kept."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" disabled={busy || rows.length === 0} onClick={() => run(() => exportAlumni(search, status), "Could not export.")}>
              <Download className="h-4 w-4" /> Export CSV
            </Button>
            <Button onClick={() => setOpen(true)}>
              <UserMinus className="h-4 w-4" /> Mark passed out / left
            </Button>
          </div>
        }
      />

      {(error ?? actionError) && <InlineAlert variant="warning" className="mb-4">{error ?? actionError}</InlineAlert>}
      {warnings.length > 0 && (
        <InlineAlert variant="warning" className="mb-4">
          <p className="font-semibold">Saved. Please check:</p>
          <ul className="mt-1 list-disc pl-5">
            {warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </InlineAlert>
      )}

      <DataTable
        data={rows}
        columns={columns}
        rowKey={(a) => a.id}
        loading={loading}
        searchPlaceholder="Search student, parent, phone, course"
        searchQuery={search}
        onSearchChange={setSearch}
        searchFn={(a, q) =>
          [a.childName, a.parentName, a.parentEmail, a.parentPhone, a.lastCourses, a.lastBatches]
            .some((v) => v?.toLowerCase().includes(q.trim().toLowerCase()))
        }
        toolbar={
          <Select value={status || "all"} onValueChange={(v) => setStatus(v === "all" ? "" : (v as AlumniStatus))}>
            <SelectTrigger className="w-40" aria-label="Filter by status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Everyone</SelectItem>
              <SelectItem value="PassedOut">Passed out</SelectItem>
              <SelectItem value="Left">Left</SelectItem>
            </SelectContent>
          </Select>
        }
        emptyTitle="No alumni yet"
        emptyDescription="Children you mark as passed out or left are listed here."
      />

      {open && (
        <MarkDialog
          onClose={() => setOpen(false)}
          onSaved={(result) => {
            setOpen(false);
            setWarnings(result.warnings);
            toast({ title: `${result.childName} moved to alumni` });
            reload();
          }}
        />
      )}
    </div>
  );
}

function MarkDialog({ onClose, onSaved }: { onClose: () => void; onSaved: (result: Alumnus) => void }) {
  const { data: students, error: studentsError } = useApiData<StudentRow[]>(() => listStudents(), []);
  const [query, setQuery] = useState("");
  const [childId, setChildId] = useState("");
  const [status, setStatus] = useState<AlumniStatus>("PassedOut");
  const [leftOn, setLeftOn] = useState(today);
  const [notes, setNotes] = useState("");
  const [stopBilling, setStopBilling] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const term = query.trim().toLowerCase();
  const matches = students.filter((s) => s.enrollmentComplete && `${s.name} ${s.guardianName ?? ""}`.toLowerCase().includes(term));

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      onSaved(await markAlumni({ childId, status, leftOn, notes, stopBilling }));
    } catch (err) {
      setError(userMessage(err, "Could not save."));
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Mark passed out / left</DialogTitle>
          <DialogDescription>The child is removed from every batch and no longer counts as an active student.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="student-search">Student</Label>
            <Input id="student-search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by student or parent name" />
            <Select value={childId} onValueChange={setChildId}>
              <SelectTrigger aria-label="Choose student">
                <SelectValue placeholder={matches.length ? "Choose student" : "No matching active student"} />
              </SelectTrigger>
              <SelectContent>
                {matches.slice(0, 50).map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name}
                    {s.guardianName ? ` · ${s.guardianName}` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="alumni-status">Status</Label>
              <Select value={status} onValueChange={(v) => setStatus(v as AlumniStatus)}>
                <SelectTrigger id="alumni-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PassedOut">Passed out</SelectItem>
                  <SelectItem value="Left">Left</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="left-on">Date</Label>
              <Input id="left-on" type="date" value={leftOn} max={today()} onChange={(e) => setLeftOn(e.target.value)} required />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="alumni-notes">Notes</Label>
            <Textarea id="alumni-notes" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={1000} rows={2} />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={stopBilling} onCheckedChange={(v) => setStopBilling(v === true)} />
            Stop future fee billing (unpaid invoices stay payable)
          </label>
          {(error ?? studentsError) && <InlineAlert variant="error">{error ?? studentsError}</InlineAlert>}
          <Button type="submit" className="w-full" disabled={busy || !childId || !leftOn}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <GraduationCap className="h-4 w-4" />}
            Save
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
