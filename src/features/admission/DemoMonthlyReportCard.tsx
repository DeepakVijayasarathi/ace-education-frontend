import { useState } from "react";
import { FileDown, Loader2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiEnabled, userMessage } from "@/lib/api";
import { downloadDemoMonthlyReportPdf } from "@/api/demoBookings";
import { useSession } from "@/state/session";

/** "2026-09" for the month before today -- a month-end report is usually pulled for the month just ended. */
function lastMonthValue(): string {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/**
 * Month-end demo report as a PDF (client request): every demo in the chosen month, grouped by
 * admission counsellor -- date and time, student, teacher, demo status and amount paid. Shown on
 * Admission → Reports (a counsellor gets only her own demos) and Admin → Reports (everyone's).
 */
export function DemoMonthlyReportCard() {
  const { toast } = useToast();
  const { hasPermission } = useSession();
  const [month, setMonth] = useState(lastMonthValue);
  const [downloading, setDownloading] = useState(false);

  async function handleDownload() {
    const [year, m] = month.split("-").map(Number);
    if (!year || !m) return;
    setDownloading(true);
    try {
      await downloadDemoMonthlyReportPdf(year, m);
    } catch (err) {
      toast({ variant: "error", title: "Couldn't download the demo report", description: userMessage(err, "Please try again.") });
    } finally {
      setDownloading(false);
    }
  }

  // Admin → Reports is shared with roles that can't see admission data.
  if (apiEnabled() && !hasPermission("Admission", "View")) return null;

  return (
    <Card className="mb-6">
      <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-end">
        <div className="flex-1">
          <p className="text-sm font-semibold text-foreground">Monthly demo report (PDF)</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Every demo in the month, grouped by admission counsellor: date and time, student, teacher, demo status and amount paid.
          </p>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="demo-report-month">Month</Label>
          <Input id="demo-report-month" type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="w-44" />
        </div>
        <Button onClick={handleDownload} disabled={!apiEnabled() || !month || downloading}>
          {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />}
          Download PDF
        </Button>
      </CardContent>
    </Card>
  );
}
