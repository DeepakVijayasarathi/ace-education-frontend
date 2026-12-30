import { useApiData } from "@/api/hooks";
import { getMyPayoutBreakdown, type ApiMyPayoutBreakdown } from "@/api/clientReports";
import { InlineAlert } from "@/components/InlineAlert";
import { cn, formatCurrency, formatDate } from "@/lib/utils";

function Figure({ label, value, tone }: { label: string; value: string; tone?: "good" | "bad" | "strong" }) {
  return (
    <div className="rounded-lg border border-border p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={cn("mt-1 text-base font-semibold", tone === "good" && "text-success", tone === "bad" && "text-destructive", tone === "strong" && "text-foreground")}>{value}</p>
    </div>
  );
}

/**
 * The teacher's complete payout statement for one month -- the same figures and reasons Admin/HR see:
 * total vs payable sessions, every addition/deduction with its amount and exact reason.
 */
export function MyPayoutBreakdown({ year, month }: { year: number; month: number }) {
  const empty: ApiMyPayoutBreakdown = {
    periodYear: year, periodMonth: month, status: null, totalSessions: 0, payableSessions: 0, unpaidSessions: 0,
    classEarnings: 0, totalAdditions: 0, totalDeductions: 0, finalAmount: 0, lines: [], changes: [],
  };
  const { data, loading, error } = useApiData(() => getMyPayoutBreakdown(year, month), empty);

  if (error) return <InlineAlert variant="warning" className="mt-6">Could not load the payout breakdown ({error}).</InlineAlert>;
  if (loading) return <p className="mt-6 text-sm text-muted-foreground">Loading payout breakdown…</p>;
  if (data.lines.length === 0) return null;

  return (
    <div className="mt-6">
      <h2 className="text-base font-semibold text-foreground">Payout Breakdown</h2>
      <p className="mb-3 text-xs text-muted-foreground">Every class, addition and deduction behind this month's payout, with the reason.</p>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Figure label="Total sessions" value={String(data.totalSessions)} />
        <Figure label="Payable sessions" value={String(data.payableSessions)} />
        <Figure label="Not paid (no-show / rejected)" value={String(data.unpaidSessions)} tone={data.unpaidSessions > 0 ? "bad" : undefined} />
        <Figure label="Class earnings" value={formatCurrency(data.classEarnings)} />
        <Figure label="Additions" value={data.totalAdditions > 0 ? `+${formatCurrency(data.totalAdditions)}` : "—"} tone={data.totalAdditions > 0 ? "good" : undefined} />
        <Figure label="Deductions" value={data.totalDeductions > 0 ? `-${formatCurrency(data.totalDeductions)}` : "—"} tone={data.totalDeductions > 0 ? "bad" : undefined} />
        <Figure label="Final payable" value={formatCurrency(data.finalAmount)} tone="strong" />
      </div>

      <div className="mt-4 flex flex-col gap-2">
        {data.lines.map((l) => (
          <div key={l.id} className="flex items-start justify-between gap-3 rounded-lg border border-border p-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">{l.className || l.label}</p>
              <p className="text-xs text-muted-foreground">{[l.className ? l.label : null, l.date ? formatDate(l.date, "short") : null].filter(Boolean).join(" · ")}</p>
              {l.reason && <p className="mt-1 text-xs text-muted-foreground">Reason: {l.reason}</p>}
              {l.originalAmount !== null && <p className="mt-0.5 text-xs text-muted-foreground">Originally {formatCurrency(l.originalAmount)}</p>}
            </div>
            <span className={cn("shrink-0 text-sm font-bold", l.amount < 0 ? "text-destructive" : l.amount === 0 ? "text-muted-foreground" : "text-success")}>
              {l.amount < 0 ? "-" : l.amount > 0 ? "+" : ""}{formatCurrency(Math.abs(l.amount))}
            </span>
          </div>
        ))}
      </div>

      {data.changes.length > 0 && (
        <div className="mt-4">
          <h3 className="mb-2 text-sm font-semibold text-foreground">Corrections made by Admin / HR</h3>
          <div className="flex flex-col gap-2">
            {data.changes.map((c, i) => (
              <div key={i} className="rounded-lg border border-border p-3 text-xs text-muted-foreground">
                <p className="text-sm font-medium text-foreground">{c.description}</p>
                <p>{formatCurrency(c.amountBefore)} → {formatCurrency(c.amountAfter)} · {formatDate(c.changedAtUtc, "short")}</p>
                <p>Reason: {c.reason}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
