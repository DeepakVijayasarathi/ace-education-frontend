import { useEffect, useMemo, useState } from "react";
import { FileCheck2, FolderDown, Hash, IdCard, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { InlineAlert } from "@/components/InlineAlert";
import { EmptyState } from "@/components/EmptyState";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { DataTable, type DataTableColumn } from "@/components/DataTable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { apiEnabled, userMessage } from "@/lib/api";
import { useApiData } from "@/api/hooks";
import {
  assignAdmissionNumber,
  backfillAdmissionNumbers,
  deleteRequirement,
  downloadIdCard,
  downloadStudentDocument,
  getStudentRecord,
  listRequirements,
  listStudentRecords,
  reviewStudentDocument,
  saveRequirement,
  uploadStudentDocument,
  type DocumentRequirement,
  type SaveDocumentRequirement,
  type StudentRecord,
  type StudentRecordSummary,
} from "@/api/studentRecords";
import { PhoneLink } from "@/components/PhoneLink";
import { DEMO_STUDENT_RECORDS, demoStudentRecord } from "@/data/studentLists";
import { formatDate } from "@/lib/utils";
import { DocumentChecklist } from "./DocumentChecklist";

export default function StudentRecords() {
  const { toast } = useToast();
  const { data: students, loading, error, reload } = useApiData<StudentRecordSummary[]>(() => listStudentRecords(), DEMO_STUDENT_RECORDS);
  const [openChildId, setOpenChildId] = useState<string | null>(null);
  const [backfilling, setBackfilling] = useState(false);
  const withoutNumber = students.filter((s) => !s.admissionNumber).length;

  async function backfill() {
    setBackfilling(true);
    try {
      const { assigned } = await backfillAdmissionNumbers();
      toast({ variant: "success", title: "Admission numbers assigned", description: `${assigned} student(s) numbered.` });
    } catch (err) {
      toast({ variant: "error", title: "Couldn't assign numbers", description: userMessage(err) });
    } finally {
      setBackfilling(false);
      reload();
    }
  }

  const columns: DataTableColumn<StudentRecordSummary>[] = useMemo(
    () => [
      {
        key: "number",
        header: "Admission No.",
        sortable: true,
        accessor: (row) => row.admissionNumber ?? "",
        render: (row) => <span className="whitespace-nowrap text-sm font-semibold">{row.admissionNumber ?? "—"}</span>,
      },
      {
        key: "student",
        header: "Student Name",
        sortable: true,
        accessor: (row) => `${row.studentName} ${row.parentName} ${row.parentPhone ?? ""} ${row.courses ?? ""} ${row.teachers ?? ""} ${row.admissionNumber ?? ""}`,
        render: (row) => (
          <div>
            <p className="font-semibold text-foreground">{row.studentName}</p>
            <p className="text-xs text-muted-foreground">{[row.age !== null && `Age ${row.age}`, row.grade].filter(Boolean).join(" · ") || "Age not given"}</p>
          </div>
        ),
      },
      {
        key: "parent",
        header: "Parent Details",
        sortable: true,
        accessor: (row) => row.parentName,
        render: (row) => (
          <div>
            <p className="text-sm">{row.parentName}</p>
            <PhoneLink phone={row.parentPhone} className="text-xs" />
          </div>
        ),
      },
      { key: "course", header: "Course", sortable: true, accessor: (row) => row.courses ?? "", render: (row) => <p className="w-28 whitespace-normal text-sm">{row.courses ?? "—"}</p> },
      {
        key: "admitted",
        header: "Admission Date",
        sortable: true,
        accessor: (row) => row.admittedAtUtc,
        render: (row) => <span className="whitespace-nowrap text-sm">{formatDate(row.admittedAtUtc)}</span>,
      },
      { key: "teacher", header: "Teacher", sortable: true, accessor: (row) => row.teachers ?? "", render: (row) => <p className="w-24 whitespace-normal [overflow-wrap:anywhere] text-sm">{row.teachers ?? "—"}</p> },
      {
        key: "batch",
        header: "Batch / Personal",
        sortable: true,
        accessor: (row) => row.batchType ?? "",
        render: (row) =>
          row.batchType ? (
            <div>
              <Badge variant="muted">{row.batchType}</Badge>
              <p className="mt-1 w-28 whitespace-normal text-xs text-muted-foreground">{row.batches}</p>
            </div>
          ) : (
            "—"
          ),
      },
      {
        key: "documents",
        header: "Documents",
        sortable: true,
        accessor: (row) => row.pending * 1000 + row.missing,
        render: (row) => (
          <div className="flex flex-col items-start gap-1">
            <Button size="sm" variant="outline" aria-label={`Documents of ${row.studentName}`} onClick={() => setOpenChildId(row.childId)}>
              <FolderDown className="h-4 w-4" /> Open
            </Button>
            {row.pending > 0 && <Badge variant="warning">{row.pending} to check</Badge>}
            {row.missing > 0 && <Badge variant="destructive">{row.missing} missing</Badge>}
          </div>
        ),
      },
    ],
    []
  );

  return (
    <div>
      <PageHeader
        eyebrow="Admission"
        title="Student Records"
        description="Every student with their course, teacher and documents to view or download."
        actions={
          withoutNumber > 0 && (
            <Button variant="outline" onClick={backfill} disabled={backfilling}>
              {backfilling ? <Loader2 className="h-4 w-4 animate-spin" /> : <Hash className="h-4 w-4" />}
              Number {withoutNumber} student{withoutNumber === 1 ? "" : "s"}
            </Button>
          )
        }
      />

      <Tabs defaultValue="students">
        <TabsList>
          <TabsTrigger value="students">Students</TabsTrigger>
          <TabsTrigger value="checklist">Document checklist</TabsTrigger>
        </TabsList>
        <TabsContent value="students">
          <DataTable
            data={students}
            columns={columns}
            rowKey={(row) => row.childId}
            loading={loading}
            searchPlaceholder="Search student, parent, phone, course or admission number…"
            emptyTitle="No students yet"
            emptyDescription="Students appear here once they are admitted."
            error={error}
            onRetry={reload}
          />
        </TabsContent>
        <TabsContent value="checklist">
          <Requirements onChanged={reload} />
        </TabsContent>
      </Tabs>

      {openChildId && (
        <StudentDialog
          childId={openChildId}
          onClose={() => {
            setOpenChildId(null);
            reload();
          }}
        />
      )}
    </div>
  );
}

function StudentDialog({ childId, onClose }: { childId: string; onClose: () => void }) {
  const { toast } = useToast();
  const [record, setRecord] = useState<StudentRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!apiEnabled()) {
      setRecord(demoStudentRecord(childId));
      return;
    }
    getStudentRecord(childId)
      .then(setRecord)
      .catch((err) => setError(userMessage(err, "Couldn't load this student.")));
  }, [childId]);

  async function run(action: () => Promise<unknown>, failure: string) {
    setBusy(true);
    try {
      await action();
    } catch (err) {
      toast({ variant: "error", title: failure, description: userMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{record?.studentName ?? "Student record"}</DialogTitle>
          <DialogDescription>
            {record ? (record.admissionNumber ? `Admission no. ${record.admissionNumber}` : "No admission number yet") : "Loading…"}
          </DialogDescription>
        </DialogHeader>
        {error && <InlineAlert variant="warning">{error}</InlineAlert>}
        {record && (
          <>
            <div>
              {record.admissionNumber ? (
                <Button size="sm" variant="outline" disabled={busy} onClick={() => run(() => downloadIdCard(childId, record.admissionNumber!), "Couldn't make the ID card")}>
                  <IdCard className="h-4 w-4" /> Download ID card
                </Button>
              ) : (
                <Button
                  size="sm"
                  disabled={busy}
                  onClick={() =>
                    run(async () => {
                      const { admissionNumber } = await assignAdmissionNumber(childId);
                      setRecord({ ...record, admissionNumber });
                    }, "Couldn't assign a number")
                  }
                >
                  <Hash className="h-4 w-4" /> Assign admission number
                </Button>
              )}
            </div>
            <DocumentChecklist
              items={record.items}
              onUpload={async (requirementId, file) => setRecord(await uploadStudentDocument(childId, requirementId, file))}
              onDownload={(doc) => downloadStudentDocument(doc.id, doc.fileName)}
              onReview={async (documentId, approve, reason) => setRecord(await reviewStudentDocument(documentId, approve, reason))}
            />
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

const EMPTY: SaveDocumentRequirement = { name: "", description: null, isMandatory: true, isActive: true, isStudentPhoto: false, sortOrder: 0 };

const FLAGS = [
  ["isMandatory", "Required from every student"],
  ["isStudentPhoto", "This is the student's photo (printed on the ID card)"],
  ["isActive", "In use"],
] as const;

function Requirements({ onChanged }: { onChanged: () => void }) {
  const { toast } = useToast();
  const { data: requirements, loading, error, reload } = useApiData<DocumentRequirement[]>(() => listRequirements(), []);
  const [editing, setEditing] = useState<{ id: string | null; form: SaveDocumentRequirement } | null>(null);
  const [removing, setRemoving] = useState<DocumentRequirement | null>(null);
  const [saving, setSaving] = useState(false);

  async function change(action: () => Promise<unknown>, failure: string) {
    setSaving(true);
    try {
      await action();
      setEditing(null);
      setRemoving(null);
      reload();
      onChanged();
    } catch (err) {
      toast({ variant: "error", title: failure, description: userMessage(err) });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-3">
      <Button size="sm" onClick={() => setEditing({ id: null, form: { ...EMPTY, sortOrder: requirements.length + 1 } })}>
        <Plus className="h-4 w-4" /> Add document
      </Button>
      {error && <InlineAlert variant="warning">Could not load the checklist ({error}).</InlineAlert>}
      {!loading && !error && requirements.length === 0 && (
        <EmptyState icon={FileCheck2} title="No documents on the checklist" description="Add what parents must send, such as a birth certificate or photo." />
      )}
      {requirements.map((r) => (
        <Card key={r.id} className="flex items-center justify-between gap-3 p-3">
          <div className="min-w-0">
            <p className="font-semibold text-foreground">{r.name}</p>
            <p className="text-xs text-muted-foreground">
              {[r.isMandatory ? "Required" : "Optional", r.isStudentPhoto && "Student photo", !r.isActive && "Not in use", r.description]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
          <div className="flex shrink-0 gap-1">
            <Button size="sm" variant="outline" aria-label={`Edit ${r.name}`} onClick={() => setEditing({ id: r.id, form: r })}>
              <Pencil className="h-3.5 w-3.5" />
            </Button>
            <Button size="sm" variant="outline" aria-label={`Remove ${r.name}`} onClick={() => setRemoving(r)}>
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </Card>
      ))}

      {editing && (
        <Dialog open onOpenChange={(open) => !open && setEditing(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editing.id ? "Edit document" : "Add document"}</DialogTitle>
              <DialogDescription>Parents see the name and note.</DialogDescription>
            </DialogHeader>
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                void change(() => saveRequirement(editing.id, editing.form), "Couldn't save");
              }}
            >
              <div className="space-y-1">
                <Label htmlFor="req-name">Name</Label>
                <Input id="req-name" required maxLength={150} value={editing.form.name} onChange={(e) => setEditing({ ...editing, form: { ...editing.form, name: e.target.value } })} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="req-note">Note (optional)</Label>
                <Input id="req-note" maxLength={500} value={editing.form.description ?? ""} onChange={(e) => setEditing({ ...editing, form: { ...editing.form, description: e.target.value } })} />
              </div>
              {FLAGS.map(([key, label]) => (
                <label key={key} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={editing.form[key]} onChange={(e) => setEditing({ ...editing, form: { ...editing.form, [key]: e.target.checked } })} />
                  {label}
                </label>
              ))}
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      )}

      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => !open && setRemoving(null)}
        title={`Remove "${removing?.name}"?`}
        description="It will no longer appear on anyone's checklist."
        confirmLabel="Remove"
        destructive
        onConfirm={async () => {
          if (removing) await change(() => deleteRequirement(removing.id), "Couldn't remove");
        }}
      />
    </div>
  );
}
