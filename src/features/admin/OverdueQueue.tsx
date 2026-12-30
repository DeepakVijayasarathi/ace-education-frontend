import { useState, type FormEvent } from "react";
import { AlarmClock, CheckCircle2, FileWarning, HandCoins, HeartHandshake } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { KpiCard } from "@/components/KpiCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useApiData } from "@/api/hooks";
import { createPromise, getOverdueQueue, setPromiseStatus, type OverdueInvoice, type OverdueQueue, type PaymentPromise, type PromiseStatus } from "@/api/finance";
import { localToday } from "@/api/staffAttendance";
import { toast } from "@/hooks/use-toast";
import { userMessage } from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/utils";

const VARIANT = { Open: "warning", Kept: "success", Broken: "destructive" } as const;
const EMPTY: OverdueQueue = { invoices: [], promises: [], outstandingInr: 0, recoveredInr: 0 };

export default function OverdueQueuePage() {
  const { data, loading, error, reload } = useApiData(getOverdueQueue, EMPTY);
  const [editing, setEditing] = useState<OverdueInvoice | null>(null);
  const [form, setForm] = useState({ promisedDate: "", amount: "", note: "" });
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<unknown>, done: string) {
    setBusy(true);
    try {
      await action();
      toast({ variant: "success", title: done });
      setEditing(null);
      reload();
    } catch (err) {
      toast({ variant: "error", title: "Couldn't save", description: userMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    void run(
      () => createPromise({ invoiceId: editing.invoiceId, promisedDate: form.promisedDate, amount: Number(form.amount), note: form.note }),
      "Promise recorded",
    );
  }

  const mark = (p: PaymentPromise, status: PromiseStatus) => void run(() => setPromiseStatus(p.id, status), `Marked ${status.toLowerCase()}`);

  const promiseLine = (p: PaymentPromise) => (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <Badge variant={VARIANT[p.status]}>{p.status}</Badge>
      <span>
        {formatCurrency(p.amount, p.currency)} by {formatDate(p.promisedDate)}
        {p.note ? ` · ${p.note}` : ""}
      </span>
      {p.status === "Open" && (
        <>
          <Button size="sm" variant="ghost" disabled={busy} onClick={() => mark(p, "Kept")}>Mark kept</Button>
          <Button size="sm" variant="ghost" disabled={busy} onClick={() => mark(p, "Broken")}>Mark broken</Button>
        </>
      )}
    </div>
  );

  const firstLoad = loading && data === EMPTY;

  const list = (view: "overdue" | "promises") => {
    if (firstLoad)
      return (
        <div className="space-y-3" role="status" aria-label="Loading">
          {[1, 2, 3].map((n) => (
            <Skeleton key={n} className="h-20 w-full rounded-xl" />
          ))}
        </div>
      );
    if (error) return <ErrorState title="Couldn't load the queue" description={error} onRetry={reload} />;
    if (view === "promises")
      return data.promises.length === 0 ? (
        <EmptyState
          icon={HeartHandshake}
          title="No promises recorded yet"
          description="When a family tells you the day they will pay, record it on their overdue invoice and it is tracked here."
        />
      ) : (
        <Card className="divide-y p-0">
          {data.promises.map((p) => (
            <div key={p.id} className="p-4">
              <p className="mb-1 font-semibold">{p.parentName} · {p.invoiceNumber}</p>
              {promiseLine(p)}
            </div>
          ))}
        </Card>
      );
    return data.invoices.length === 0 ? (
      <EmptyState icon={CheckCircle2} title="Nothing overdue" description="Every family is up to date. Invoices appear here once their due date has passed." />
    ) : (
      <Card className="divide-y p-0">
        {data.invoices.map((i) => (
          <div key={i.invoiceId} className="space-y-2 p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-semibold">{i.parentName}{i.childName ? ` · ${i.childName}` : ""}</p>
                <p className="text-sm text-muted-foreground">
                  {i.invoiceNumber} · due {formatDate(i.dueDate)} · {i.daysOverdue} day{i.daysOverdue === 1 ? "" : "s"} late
                  {i.parentPhone && <> · <a className="underline" href={`tel:${i.parentPhone}`}>{i.parentPhone}</a></>}
                </p>
              </div>
              <p className="font-bold text-destructive">{formatCurrency(i.outstanding, i.currency)}</p>
            </div>
            {i.promise && promiseLine(i.promise)}
            {editing?.invoiceId === i.invoiceId ? (
              <form onSubmit={submit} className="grid gap-2 sm:grid-cols-4">
                <Input aria-label="Promised date" type="date" required min={localToday()} value={form.promisedDate} onChange={(e) => setForm({ ...form, promisedDate: e.target.value })} />
                <Input aria-label="Promised amount" type="number" step="0.01" min="0.01" max={i.outstanding} required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
                <Input aria-label="Note" placeholder="Note (optional)" maxLength={1000} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
                <div className="flex gap-2">
                  <Button type="submit" size="sm" disabled={busy}>Save</Button>
                  <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
                </div>
              </form>
            ) : (
              i.promise?.status !== "Open" && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setEditing(i);
                    setForm({ promisedDate: "", amount: String(i.outstanding), note: "" });
                  }}
                >
                  Record promise
                </Button>
              )
            )}
          </div>
        ))}
      </Card>
    );
  };

  return (
    <div>
      <PageHeader eyebrow="Finance" title="Overdue & Promises" description="Chase overdue fees and record what each family has promised to pay." />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <KpiCard label="Overdue now" value={formatCurrency(data.outstandingInr)} icon={AlarmClock} tone="destructive" loading={firstLoad} error={error} />
        <KpiCard label="Overdue invoices" value={String(data.invoices.length)} icon={FileWarning} tone="warning" loading={firstLoad} error={error} />
        <KpiCard label="Recovered after a promise" value={formatCurrency(data.recoveredInr)} icon={HandCoins} tone="success" loading={firstLoad} error={error} />
      </div>

      <Tabs defaultValue="overdue">
        <TabsList>
          <TabsTrigger value="overdue">Overdue queue</TabsTrigger>
          <TabsTrigger value="promises">All promises</TabsTrigger>
        </TabsList>
        <TabsContent value="promises">{list("promises")}</TabsContent>
        <TabsContent value="overdue">{list("overdue")}</TabsContent>
      </Tabs>
    </div>
  );
}
