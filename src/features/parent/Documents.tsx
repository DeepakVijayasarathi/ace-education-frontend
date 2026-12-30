import { useEffect, useState } from "react";
import { FileCheck2, IdCard } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { InlineAlert } from "@/components/InlineAlert";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { userMessage } from "@/lib/api";
import { useApiData } from "@/api/hooks";
import {
  downloadMyDocument,
  downloadMyIdCard,
  listMyStudentRecords,
  uploadMyDocument,
  type StudentRecord,
} from "@/api/studentRecords";
import { DocumentChecklist } from "@/features/admission/DocumentChecklist";

export default function ParentDocuments() {
  const { toast } = useToast();
  const { data, loading, error, reload } = useApiData<StudentRecord[]>(() => listMyStudentRecords(), []);
  const [records, setRecords] = useState<StudentRecord[]>([]);
  useEffect(() => setRecords(data), [data]);

  return (
    <div>
      <PageHeader eyebrow="Admission" title="Documents & ID Card" description="Send us your child's documents (PDF, JPG or PNG, up to 5 MB) and download the student ID card." />
      {error && (
        <InlineAlert variant="warning" className="mb-4">
          Could not load your documents ({error}).{" "}
          <button type="button" className="underline" onClick={() => reload()}>
            Retry
          </button>
        </InlineAlert>
      )}
      {loading && records.length === 0 && <Skeleton className="h-40 w-full" />}
      {!loading && !error && records.length === 0 && (
        <EmptyState icon={FileCheck2} title="No students yet" description="Documents appear here once your child is admitted." />
      )}
      <div className="space-y-4">
        {records.map((record) => (
          <Card key={record.childId} className="p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-bold text-foreground">{record.studentName}</h2>
                <p className="text-xs text-muted-foreground">
                  {record.admissionNumber ? `Admission no. ${record.admissionNumber}` : "Admission number not assigned yet"}
                </p>
              </div>
              {record.admissionNumber && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    downloadMyIdCard(record.childId, record.admissionNumber!).catch((err) =>
                      toast({ variant: "error", title: "Couldn't make the ID card", description: userMessage(err) })
                    )
                  }
                >
                  <IdCard className="h-4 w-4" /> ID card
                </Button>
              )}
            </div>
            <DocumentChecklist
              items={record.items}
              onUpload={async (requirementId, file) => {
                const updated = await uploadMyDocument(record.childId, requirementId, file);
                setRecords((all) => all.map((r) => (r.childId === updated.childId ? updated : r)));
              }}
              onDownload={(doc) => downloadMyDocument(doc.id, doc.fileName)}
            />
          </Card>
        ))}
      </div>
    </div>
  );
}
