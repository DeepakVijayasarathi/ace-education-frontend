/** Splits one invoice into dated instalments. */
import { useState } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InlineAlert } from "@/components/InlineAlert";
import { saveInstallments } from "@/api/billing";
import { userMessage } from "@/lib/api";
import { formatCurrency } from "@/lib/utils";
import { splitEvenly } from "@/lib/installments";

interface Row {
  dueDate: string;
  amount: string;
}

export function InstallmentPlanEditor({
  invoiceId,
  currency,
  total,
  firstDue,
  current,
  onSaved,
}: {
  invoiceId: string;
  currency?: string;
  total: number;
  firstDue: string;
  current: { dueDate: string; amount: number }[];
  onSaved: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const toRows = (parts: { dueDate: string; amount: number }[]) => parts.map((p) => ({ dueDate: p.dueDate, amount: String(p.amount) }));
  const sum = rows.reduce((a, r) => a + (Number(r.amount) || 0), 0);
  const set = (i: number, patch: Partial<Row>) => setRows(rows.map((r, n) => (n === i ? { ...r, ...patch } : r)));

  async function save(parts: Row[]) {
    setBusy(true);
    setError("");
    try {
      await saveInstallments(invoiceId, parts.map((r) => ({ dueDate: r.dueDate, amount: Number(r.amount) })));
      setOpen(false);
      onSaved();
    } catch (e) {
      setError(userMessage(e));
    }
    setBusy(false);
  }

  if (!open) {
    return (
      <Button
        variant="outline"
        size="sm"
        className="mt-3 self-start"
        onClick={() => {
          setRows(toRows(current.length ? current : splitEvenly(total, 3, firstDue)));
          setError("");
          setOpen(true);
        }}
      >
        {current.length ? "Change instalments" : "Split into instalments"}
      </Button>
    );
  }

  return (
    <div className="mt-3 flex flex-col gap-2 rounded-lg border p-3">
      <div className="flex flex-wrap gap-2">
        {[2, 3, 4, 6].map((n) => (
          <Button key={n} type="button" variant="outline" size="sm" onClick={() => setRows(toRows(splitEvenly(total, n, firstDue)))}>
            {n} months
          </Button>
        ))}
      </div>
      {rows.map((row, i) => (
        <div key={i} className="flex items-center gap-2">
          <Input type="date" aria-label={`Instalment ${i + 1} date`} value={row.dueDate} onChange={(e) => set(i, { dueDate: e.target.value })} />
          <Input placeholder="Amount" type="number" min="0" step="0.01" aria-label={`Instalment ${i + 1} amount`} value={row.amount} onChange={(e) => set(i, { amount: e.target.value })} />
          <Button type="button" variant="ghost" size="icon" aria-label={`Remove instalment ${i + 1}`} onClick={() => setRows(rows.filter((_, n) => n !== i))}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ))}
      <div className="flex items-center justify-between gap-2 text-sm">
        <Button type="button" variant="ghost" size="sm" onClick={() => setRows([...rows, { dueDate: "", amount: "" }])}>
          <Plus className="h-4 w-4" /> Add instalment
        </Button>
        <span className={Math.abs(sum - total) < 0.005 ? "text-muted-foreground" : "font-semibold text-destructive"}>
          {formatCurrency(sum, currency)} of {formatCurrency(total, currency)}
        </span>
      </div>
      {error && <InlineAlert variant="error">{error}</InlineAlert>}
      <div className="flex flex-wrap justify-end gap-2">
        {current.length > 0 && (
          <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => save([])}>
            Remove plan
          </Button>
        )}
        <Button type="button" variant="outline" size="sm" onClick={() => setOpen(false)}>Cancel</Button>
        <Button type="button" size="sm" disabled={busy || rows.length < 2 || rows.some((r) => !r.dueDate || !r.amount)} onClick={() => save(rows)}>
          {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Save plan
        </Button>
      </div>
    </div>
  );
}
