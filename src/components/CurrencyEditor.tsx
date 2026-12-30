/** Re-raises an unpaid invoice in another currency. */
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InlineAlert } from "@/components/InlineAlert";
import { changeInvoiceCurrency } from "@/api/billing";
import { userMessage } from "@/lib/api";
import { CURRENCIES } from "@/lib/currencies";

export function CurrencyEditor({ invoiceId, currency, amount, onSaved }: { invoiceId: string; currency: string; amount: number; onSaved: () => void }) {
  const [open, setOpen] = useState(false);
  const [next, setNext] = useState(currency);
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!open) {
    return (
      <Button
        variant="outline"
        size="sm"
        className="mt-3 self-start"
        onClick={() => {
          setNext(currency);
          setValue(String(amount));
          setError("");
          setOpen(true);
        }}
      >
        Change currency
      </Button>
    );
  }

  async function save() {
    setBusy(true);
    setError("");
    try {
      await changeInvoiceCurrency(invoiceId, next, Number(value));
      setOpen(false);
      onSaved();
    } catch (e) {
      setError(userMessage(e));
    }
    setBusy(false);
  }

  return (
    <div className="mt-3 flex flex-col gap-2 rounded-lg border p-3">
      <div className="flex gap-2">
        <select
          className="rounded-md border bg-background px-2 text-sm"
          aria-label="Currency"
          value={next}
          onChange={(e) => {
            setNext(e.target.value);
            setValue(e.target.value === currency ? String(amount) : "");
          }}
        >
          {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <Input type="number" min="0" step="0.01" aria-label="Fee in the new currency" placeholder={`Fee in ${next}`} value={value} onChange={(e) => setValue(e.target.value)} />
      </div>
      <p className="text-xs text-muted-foreground">Any instalment plan is removed, so set it up again afterwards.</p>
      {error && <InlineAlert variant="error">{error}</InlineAlert>}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" size="sm" onClick={() => setOpen(false)}>Cancel</Button>
        <Button type="button" size="sm" disabled={busy || !(Number(value) > 0)} onClick={save}>
          {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Save
        </Button>
      </div>
    </div>
  );
}
