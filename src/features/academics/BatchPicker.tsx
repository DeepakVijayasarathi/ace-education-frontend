import { useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useApiData } from "@/api/hooks";
import { listAcademicBatches, type AcademicBatch } from "@/api/academics";

/** Batches the signed-in person may see (a teacher gets their own), with the first one preselected. */
export function useBatches() {
  const batches = useApiData<AcademicBatch[]>(listAcademicBatches, []);
  const [picked, setPicked] = useState("");
  return { batches: batches.data, loading: batches.loading, error: batches.error, batchId: picked || batches.data[0]?.id || "", setBatchId: setPicked };
}

export function BatchPicker({ batches, value, onChange }: { batches: AcademicBatch[]; value: string; onChange: (id: string) => void }) {
  if (!batches.length) return null;
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-full sm:w-64" aria-label="Batch">
        <SelectValue placeholder="Choose a batch" />
      </SelectTrigger>
      <SelectContent>
        {batches.map((b) => (
          <SelectItem key={b.id} value={b.id}>{b.name} · {b.courseName}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
