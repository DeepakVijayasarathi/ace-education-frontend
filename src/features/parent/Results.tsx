/** The parent's own children: exam results, report cards and certificates. */
import { useState } from "react";
import { Users } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { Button } from "@/components/ui/button";
import { useApiData } from "@/api/hooks";
import { getParentChildren, type ApiParentChild } from "@/api/parentPortal";
import { ChildResults } from "@/features/academics/ChildResults";

export default function ParentResults() {
  const { data, loading, error, reload } = useApiData<ApiParentChild[]>(getParentChildren, []);
  const [picked, setPicked] = useState("");
  const childId = picked || data[0]?.id || "";

  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow="Academics" title="Exams & Report Cards" description="Upcoming exams, results and certificates." />
      {error && <ErrorState title="Couldn't load your children" description={error} onRetry={reload} />}
      {data.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {data.map((c) => (
            <Button key={c.id} size="sm" variant={c.id === childId ? "default" : "outline"} aria-pressed={c.id === childId} onClick={() => setPicked(c.id)}>
              {c.firstName}
            </Button>
          ))}
        </div>
      )}
      {childId ? (
        <ChildResults childId={childId} />
      ) : error ? null : loading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : (
        <EmptyState icon={Users} title="No children to show yet" description="Your child's exams and report cards will appear here." />
      )}
    </div>
  );
}
