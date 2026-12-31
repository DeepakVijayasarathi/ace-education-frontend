import { useEffect, useRef, useState, type FormEvent } from "react";
import { Download, Loader2, Receipt } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useApiData } from "@/api/hooks";
import {
  createExpenseCategory,
  deleteExpense,
  exportExpenses,
  listExpenseCategories,
  listExpenses,
  saveExpense,
  type Expense,
  type ExpenseCategory,
  type ExpenseFilters,
  type ExpenseList,
} from "@/api/finance";
import { localToday } from "@/api/staffAttendance";
import { toast } from "@/hooks/use-toast";
import { userMessage } from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/utils";

const selectClass = "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm";

const EMPTY_LIST: ExpenseList = { items: [], total: 0, byCategory: [] };
const emptyForm = () => ({ id: null as string | null, categoryId: "", spentOn: localToday(), amount: "", payee: "", paymentMode: "", note: "" });

export default function Expenses() {
  const [filters, setFilters] = useState<ExpenseFilters>(() => ({ from: `${localToday().slice(0, 7)}-01` }));
  const list = useApiData(() => listExpenses(filters), EMPTY_LIST);
  const categories = useApiData(listExpenseCategories, [] as ExpenseCategory[]);
  const [form, setForm] = useState(emptyForm);
  const [newCategory, setNewCategory] = useState("");
  const [deleting, setDeleting] = useState<Expense | null>(null);
  const [busy, setBusy] = useState(false);
  const { reload } = list;
  const formRef = useRef<HTMLFormElement>(null);

  function edit(x: Expense) {
    setForm({ id: x.id, categoryId: x.categoryId, spentOn: x.spentOn, amount: String(x.amount), payee: x.payee ?? "", paymentMode: x.paymentMode ?? "", note: x.note ?? "" });
    // The form sits above the list, out of sight on a phone.
    formRef.current?.scrollIntoView({ block: "center" });
  }

  useEffect(() => {
    const timer = setTimeout(reload, 300);
    return () => clearTimeout(timer);
  }, [filters, reload]);

  async function run(action: () => Promise<unknown>, done?: string) {
    setBusy(true);
    try {
      await action();
      if (done) toast({ variant: "success", title: done });
      return true;
    } catch (err) {
      toast({ variant: "error", title: "That didn't work", description: userMessage(err) });
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const { id, amount, ...rest } = form;
    if (await run(() => saveExpense(id, { ...rest, amount: Number(amount) }), "Expense saved")) {
      setForm(emptyForm());
      reload();
    }
  }

  async function addCategory(e: FormEvent) {
    e.preventDefault();
    if (await run(() => createExpenseCategory(newCategory), "Category added")) {
      setNewCategory("");
      categories.reload();
    }
  }

  const categorySelect = (value: string, onChange: (v: string) => void, label: string, empty: string, required = false) => (
    <select aria-label={label} className={selectClass} required={required} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{empty}</option>
      {categories.data.map((c) => (
        <option key={c.id} value={c.id}>{c.name}</option>
      ))}
    </select>
  );

  return (
    <div>
      <PageHeader
        eyebrow="Finance"
        title="Expenses"
        description="What the business has spent, in rupees."
        actions={
          <Button variant="outline" disabled={busy} onClick={() => void run(() => exportExpenses(filters))}>
            <Download className="h-4 w-4" /> Export CSV
          </Button>
        }
      />

      <Card className="mb-4 space-y-3 p-4">
        <form ref={formRef} onSubmit={submit} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Input aria-label="Date" type="date" required value={form.spentOn} onChange={(e) => setForm({ ...form, spentOn: e.target.value })} />
          {categorySelect(form.categoryId, (v) => setForm({ ...form, categoryId: v }), "Category", "Choose category", true)}
          <Input aria-label="Amount" type="number" step="0.01" min="0.01" placeholder="Amount (₹)" required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
          <Input aria-label="Paid to" placeholder="Paid to" maxLength={200} value={form.payee} onChange={(e) => setForm({ ...form, payee: e.target.value })} />
          <Input aria-label="Payment mode" placeholder="Cash, UPI, bank…" maxLength={50} value={form.paymentMode} onChange={(e) => setForm({ ...form, paymentMode: e.target.value })} />
          <Input aria-label="Note" className="lg:col-span-2" placeholder="Note" maxLength={1000} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
          <div className="flex gap-2">
            <Button type="submit" disabled={busy}>{form.id ? "Save" : "Add expense"}</Button>
            {form.id && <Button type="button" variant="ghost" onClick={() => setForm(emptyForm())}>Cancel</Button>}
          </div>
        </form>
        <form onSubmit={addCategory} className="flex max-w-sm gap-2">
          <Input aria-label="New category" placeholder="New category (e.g. Rent)" required maxLength={100} value={newCategory} onChange={(e) => setNewCategory(e.target.value)} />
          <Button type="submit" variant="outline" disabled={busy}>Add category</Button>
        </form>
      </Card>

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <span className="w-10 shrink-0">From</span>
          <Input type="date" value={filters.from ?? ""} onChange={(e) => setFilters({ ...filters, from: e.target.value })} />
        </label>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <span className="w-10 shrink-0">To</span>
          <Input type="date" value={filters.to ?? ""} onChange={(e) => setFilters({ ...filters, to: e.target.value })} />
        </label>
        {categorySelect(filters.categoryId ?? "", (v) => setFilters({ ...filters, categoryId: v }), "Filter by category", "All categories")}
        <Input aria-label="Search" placeholder="Search paid to or note" value={filters.search ?? ""} onChange={(e) => setFilters({ ...filters, search: e.target.value })} />
      </div>

      <Card className="mb-4 flex flex-wrap items-center gap-x-6 gap-y-2 p-4">
        <p className="text-lg font-bold">Total {formatCurrency(list.data.total)}</p>
        {list.data.byCategory.map((c) => (
          <p key={c.categoryName} className="text-sm text-muted-foreground">{c.categoryName}: {formatCurrency(c.total)}</p>
        ))}
      </Card>

      {list.error ? (
        <EmptyState icon={Receipt} title="Couldn't load expenses" description={list.error} action={<Button variant="outline" onClick={reload}>Try again</Button>} />
      ) : list.data.items.length === 0 ? (
        list.loading ? <Loader2 className="mx-auto my-12 h-6 w-6 animate-spin text-muted-foreground" /> : <EmptyState icon={Receipt} title="No expenses for these filters" />
      ) : (
        <Card className="divide-y p-0">
          {list.data.items.map((x) => (
            <div key={x.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="font-semibold">{x.categoryName}{x.payee ? ` · ${x.payee}` : ""}</p>
                <p className="text-sm text-muted-foreground">{[formatDate(x.spentOn), x.paymentMode, x.note].filter(Boolean).join(" · ")}</p>
              </div>
              <div className="flex items-center gap-2">
                <p className="font-bold">{formatCurrency(x.amount)}</p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => edit(x)}
                >
                  Edit
                </Button>
                <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setDeleting(x)}>Delete</Button>
              </div>
            </div>
          ))}
        </Card>
      )}

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete this expense?"
        description={deleting ? `${deleting.categoryName}, ${formatCurrency(deleting.amount)}` : undefined}
        confirmLabel="Delete"
        destructive
        onConfirm={() => {
          if (!deleting) return;
          void run(() => deleteExpense(deleting.id), "Expense deleted").then(reload);
        }}
      />
    </div>
  );
}
