/** One child's upcoming exams, report cards and certificates. Reusable: give it a child id. */
import { Award, Download, Loader2 } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { InlineAlert } from "@/components/InlineAlert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { useApiData } from "@/api/hooks";
import { downloadCertificate, downloadReportCard, getChildResults, type ChildResults as Results } from "@/api/academics";
import { userMessage } from "@/lib/api";
import { formatDate, formatTimeLabel } from "@/lib/utils";

const EMPTY: Results = { childId: "", childName: "", reportCards: [], upcoming: [], certificates: [] };

export function ChildResults({ childId }: { childId: string }) {
  // Keyed so switching child never shows the previous child's results.
  return <ResultsView key={childId} childId={childId} />;
}

function ResultsView({ childId }: { childId: string }) {
  const { toast } = useToast();
  const { data, loading, error } = useApiData<Results>(() => getChildResults(childId), EMPTY);

  const download = (run: () => Promise<void>) => run().catch((e) => toast({ title: userMessage(e), variant: "error" }));

  if (error) return <InlineAlert variant="error">{error}</InlineAlert>;
  if (loading) return <Loader2 className="mx-auto h-6 w-6 animate-spin" aria-label="Loading" />;
  if (!data.reportCards.length && !data.upcoming.length && !data.certificates.length)
    return <EmptyState icon={Award} title="No results yet" description="Exam results will appear here once the teacher shares them." />;

  return (
    <div className="flex flex-col gap-4">
      {data.upcoming.length > 0 && (
        <Card>
          <CardContent className="pt-6">
            <h2 className="font-semibold">Coming up</h2>
            <ul className="mt-2 divide-y">
              {data.upcoming.map((e) => (
                <li key={e.id} className="py-2 text-sm">
                  <p className="font-medium">{e.title} · {e.courseName}</p>
                  <p className="text-muted-foreground">
                    {formatDate(e.scheduledOn)}{e.startTime ? ` at ${formatTimeLabel(e.startTime.slice(0, 5))}` : ""} · {e.maxMarks} marks
                  </p>
                  {e.syllabus && <p className="whitespace-pre-line text-muted-foreground">{e.syllabus}</p>}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
      {data.reportCards.map((card) => (
        <Card key={card.batchId}>
          <CardContent className="pt-6">
            <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="font-semibold">{card.courseName} · {card.batchName}</h2>
                <p className="text-sm text-muted-foreground">
                  {card.total}/{card.maxTotal} ({card.percent}%) · Grade {card.grade} · Rank {card.rank} of {card.rankOutOf}
                </p>
              </div>
              <Button size="sm" variant="outline" onClick={() => download(() => downloadReportCard(card))}>
                <Download className="h-4 w-4" /> Report card
              </Button>
            </div>
            <Table>
              <TableHeader>
                <TableRow><TableHead className="px-2 sm:px-4">Exam</TableHead><TableHead className="px-2 sm:px-4">Marks</TableHead><TableHead className="px-2 sm:px-4">Grade</TableHead></TableRow>
              </TableHeader>
              <TableBody>
                {card.rows.map((r) => (
                  <TableRow key={r.examId}>
                    <TableCell className="whitespace-normal px-2 sm:px-4">
                      <p className="font-medium">{r.title}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(r.scheduledOn)}</p>
                      {r.remarks && <p className="text-xs text-muted-foreground">{r.remarks}</p>}
                    </TableCell>
                    <TableCell className="px-2 sm:px-4">{r.absent ? "Absent" : `${r.marks}/${r.maxMarks}`}</TableCell>
                    <TableCell className="px-2 sm:px-4">{r.grade}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ))}
      {data.certificates.length > 0 && (
        <Card>
          <CardContent className="pt-6">
            <h2 className="font-semibold">Certificates</h2>
            <ul className="mt-2 divide-y">
              {data.certificates.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                  <div>
                    <p className="font-medium">{c.title} · {c.courseName}</p>
                    <p className="text-muted-foreground">{formatDate(c.issuedOn)} · Code {c.code}</p>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => download(() => downloadCertificate(c))}>
                    <Download className="h-4 w-4" /> Download
                  </Button>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
