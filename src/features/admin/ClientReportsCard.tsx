import { useState } from "react";
import { FileSpreadsheet, Loader2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiEnabled, userMessage } from "@/lib/api";
import { downloadEnrolledStudentsXlsx, downloadTeacherDemosXlsx } from "@/api/clientReports";
import { useSession } from "@/state/session";

function lastMonthValue(): string {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/** Month-end Excel downloads: enrolled (paid) students, and teacher-wise demo counts. */
export function ClientReportsCard() {
  const { toast } = useToast();
  const { hasPermission } = useSession();
  const [month, setMonth] = useState(lastMonthValue);
  const [busy, setBusy] = useState<"students" | "demos" | null>(null);

  async function run(kind: "students" | "demos") {
    const [year, m] = month.split("-").map(Number);
    if (!year || !m) return;
    setBusy(kind);
    try {
      await (kind === "students" ? downloadEnrolledStudentsXlsx(year, m) : downloadTeacherDemosXlsx(year, m));
    } catch (err) {
      toast({ variant: "error", title: "Couldn't download the report", description: userMessage(err, "Please try again.") });
    } finally {
      setBusy(null);
    }
  }

  if (apiEnabled() && !hasPermission("ReportsAnalytics", "View")) return null;

  return (
    <Card className="mb-6">
      <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-end">
        <div className="flex-1">
          <p className="text-sm font-semibold text-foreground">Monthly Excel downloads</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Enrolled students: every child with a payment received in the month, including upgrades and existing students (age, name, email, contact, city).
            Teacher demos: demos scheduled, conducted and missed per teacher.
          </p>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="client-report-month">Month</Label>
          <Input id="client-report-month" type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="w-52" />
        </div>
        <Button onClick={() => run("students")} disabled={!apiEnabled() || !month || busy !== null}>
          {busy === "students" ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileSpreadsheet className="h-4 w-4" />}
          Enrolled students
        </Button>
        <Button variant="outline" onClick={() => run("demos")} disabled={!apiEnabled() || !month || busy !== null}>
          {busy === "demos" ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileSpreadsheet className="h-4 w-4" />}
          Teacher demos
        </Button>
      </CardContent>
    </Card>
  );
}
