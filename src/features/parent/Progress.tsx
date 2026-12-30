/** Where each child stands on each course. */
import { Check, Sprout } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { Card, CardContent } from "@/components/ui/card";
import { useApiData } from "@/api/hooks";
import { getChildrenProgress, type StudentProgress } from "@/api/curriculum";
import { formatDate } from "@/lib/utils";

export default function ParentProgress() {
  const { data, loading, error, reload } = useApiData<StudentProgress[]>(getChildrenProgress, []);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow="Academics" title="Learning Progress" description="Each child's level, books and assessment results." />
      {error && <ErrorState title="Couldn't load your child's progress" description={error} onRetry={reload} />}
      {!data.length && loading && <p className="text-sm text-muted-foreground">Loading…</p>}
      {!data.length && !loading && !error && (
        <EmptyState icon={Sprout} title="No progress to show yet" description="Progress will appear here once your child's course levels are set up." />
      )}
      {data.map((p) => (
        <Card key={`${p.childId}-${p.courseId}`}>
          <CardContent className="pt-6">
            <h2 className="font-semibold">{p.childName} · {p.courseName}</h2>
            <ol className="mt-3 flex flex-col gap-2">
              {p.levels.map((level) => {
                const result = p.assessments.find((a) => a.levelId === level.id);
                const done = p.assessments.some((a) => a.levelId === level.id && a.passed);
                const current = level.id === p.currentLevelId;
                return (
                  <li key={level.id} aria-current={current ? "step" : undefined} className={`rounded-lg border px-3 py-2 text-sm ${current ? "border-primary bg-primary/5" : ""}`}>
                    <p className="flex flex-wrap items-center gap-2 font-medium">
                      {done && <Check className="h-4 w-4 text-success" aria-label="Passed" />}
                      {level.name}
                      {current && <span className="text-primary">Current level</span>}
                    </p>
                    {level.books && <p className="whitespace-pre-line text-muted-foreground">Books: {level.books}</p>}
                    {result && (
                      <p className="text-muted-foreground">
                        {result.score}/100 on {formatDate(result.takenOn)}
                        {result.remarks ? ` — ${result.remarks}` : ""}
                      </p>
                    )}
                  </li>
                );
              })}
            </ol>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
