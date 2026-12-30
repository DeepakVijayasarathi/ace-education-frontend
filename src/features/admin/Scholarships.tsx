import { useEffect, useState, type FormEvent } from "react";
import { Award, BadgePercent, GraduationCap } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useApiData } from "@/api/hooks";
import {
  awardScholarship,
  listAwards,
  listDiscounts,
  listSchemes,
  revokeAward,
  saveScheme,
  searchScholarshipChildren,
  type InvoiceDiscount,
  type ScholarshipAward,
  type ScholarshipChild,
  type ScholarshipScheme,
  type ScholarshipType,
} from "@/api/finance";
import { localToday } from "@/api/staffAttendance";
import { toast } from "@/hooks/use-toast";
import { userMessage } from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/utils";

const selectClass = "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm";

const loadingRows = (
  <div className="space-y-3" role="status" aria-label="Loading">
    {[1, 2, 3].map((n) => (
      <Skeleton key={n} className="h-20 w-full rounded-xl" />
    ))}
  </div>
);

const valueLabel = (s: ScholarshipScheme) => (s.type === "Percent" ? `${s.value}% off` : `${formatCurrency(s.value)} off`);
const EMPTY_SCHEME = { id: null as string | null, name: "", type: "Percent" as ScholarshipType, value: "", isActive: true };

export default function Scholarships() {
  const schemes = useApiData(listSchemes, [] as ScholarshipScheme[]);
  const awards = useApiData(listAwards, [] as ScholarshipAward[]);
  const discounts = useApiData(listDiscounts, [] as InvoiceDiscount[]);
  const [form, setForm] = useState(EMPTY_SCHEME);
  const [search, setSearch] = useState("");
  const [children, setChildren] = useState<ScholarshipChild[]>([]);
  const [child, setChild] = useState<ScholarshipChild | null>(null);
  const [award, setAward] = useState({ schemeId: "", validFrom: localToday(), validTo: "" });
  const [revoking, setRevoking] = useState<ScholarshipAward | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (child || search.trim().length < 2) {
      setChildren([]);
      return;
    }
    const timer = setTimeout(() => {
      searchScholarshipChildren(search.trim())
        .then(setChildren)
        .catch((err) => toast({ variant: "error", title: "Couldn't search students", description: userMessage(err) }));
    }, 300);
    return () => clearTimeout(timer);
  }, [search, child]);

  async function run(action: () => Promise<unknown>, done: string) {
    setBusy(true);
    try {
      await action();
      toast({ variant: "success", title: done });
      schemes.reload();
      awards.reload();
      return true;
    } catch (err) {
      toast({ variant: "error", title: "Couldn't save", description: userMessage(err) });
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function submitScheme(e: FormEvent) {
    e.preventDefault();
    const input = { name: form.name, type: form.type, value: Number(form.value), isActive: form.isActive };
    if (await run(() => saveScheme(form.id, input), "Scholarship saved")) setForm(EMPTY_SCHEME);
  }

  async function submitAward(e: FormEvent) {
    e.preventDefault();
    if (!child) return;
    const input = { schemeId: award.schemeId, childId: child.id, validFrom: award.validFrom, validTo: award.validTo || null };
    if (await run(() => awardScholarship(input), "Scholarship awarded")) {
      setChild(null);
      setSearch("");
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Finance"
        title="Scholarships"
        description="Taken off a child's new invoices automatically. If a child holds more than one, the largest discount applies."
      />

      <Tabs defaultValue="schemes" onValueChange={(t) => t === "discounts" && discounts.reload()}>
        <TabsList>
          <TabsTrigger value="schemes">Schemes</TabsTrigger>
          <TabsTrigger value="awards">Awarded</TabsTrigger>
          <TabsTrigger value="discounts">Discounts given</TabsTrigger>
        </TabsList>

        <TabsContent value="schemes">
          <Card className="mb-4 p-4">
            <form onSubmit={submitScheme} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <Input aria-label="Scholarship name" placeholder="Name" required maxLength={150} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              <select aria-label="Discount type" className={selectClass} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as ScholarshipType })}>
                <option value="Percent">Percent off</option>
                <option value="Fixed">Fixed amount off (₹)</option>
              </select>
              <Input aria-label="Value" type="number" step="0.01" min="0.01" max={form.type === "Percent" ? 100 : undefined} placeholder="Value" required value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} />
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Active
              </label>
              <div className="flex gap-2">
                <Button type="submit" disabled={busy}>{form.id ? "Save" : "Add scheme"}</Button>
                {form.id && <Button type="button" variant="ghost" onClick={() => setForm(EMPTY_SCHEME)}>Cancel</Button>}
              </div>
            </form>
          </Card>
          {schemes.error ? (
            <ErrorState title="Couldn't load the schemes" description={schemes.error} onRetry={schemes.reload} />
          ) : schemes.loading && schemes.data.length === 0 ? (
            loadingRows
          ) : schemes.data.length === 0 ? (
            <EmptyState icon={GraduationCap} title="No scholarships yet" description="Add your first scheme above. Once it is awarded to a child, their new invoices are reduced automatically." />
          ) : (
            <Card className="divide-y p-0">
              {schemes.data.map((s) => (
                <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div>
                    <p className="font-semibold">{s.name}</p>
                    <p className="text-sm text-muted-foreground">{valueLabel(s)} · {s.activeAwards} awarded</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={s.isActive ? "success" : "muted"}>{s.isActive ? "Active" : "Off"}</Badge>
                    <Button size="sm" variant="outline" onClick={() => setForm({ id: s.id, name: s.name, type: s.type, value: String(s.value), isActive: s.isActive })}>Edit</Button>
                  </div>
                </div>
              ))}
            </Card>
          )}
        </TabsContent>

        <TabsContent value="awards">
          <Card className="mb-4 p-4">
            <form onSubmit={submitAward} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <div className="relative">
                <Input
                  aria-label="Student"
                  placeholder="Search student or parent"
                  value={child ? `${child.name} (${child.parentName})` : search}
                  onChange={(e) => {
                    setSearch(child ? "" : e.target.value);
                    setChild(null);
                  }}
                />
                {children.length > 0 && (
                  <div className="absolute z-10 mt-1 max-h-60 w-full overflow-y-auto rounded-lg border bg-popover p-1 shadow-md">
                    {children.map((c) => (
                      <button type="button" key={c.id} className="block w-full rounded-md px-2 py-2 text-left text-sm hover:bg-accent" onClick={() => setChild(c)}>
                        {c.name} <span className="text-muted-foreground">({c.parentName})</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <select aria-label="Scholarship" className={selectClass} required value={award.schemeId} onChange={(e) => setAward({ ...award, schemeId: e.target.value })}>
                <option value="">Choose scholarship</option>
                {schemes.data.filter((s) => s.isActive).map((s) => (
                  <option key={s.id} value={s.id}>{s.name} ({valueLabel(s)})</option>
                ))}
              </select>
              <Input aria-label="Valid from" type="date" required value={award.validFrom} onChange={(e) => setAward({ ...award, validFrom: e.target.value })} />
              <Input aria-label="Valid until (optional)" type="date" min={award.validFrom} value={award.validTo} onChange={(e) => setAward({ ...award, validTo: e.target.value })} />
              <Button type="submit" disabled={busy || !child}>Award</Button>
            </form>
          </Card>
          {awards.error ? (
            <ErrorState title="Couldn't load the awards" description={awards.error} onRetry={awards.reload} />
          ) : awards.loading && awards.data.length === 0 ? (
            loadingRows
          ) : awards.data.length === 0 ? (
            <EmptyState icon={Award} title="Nothing awarded yet" description="Search for a student above and choose a scholarship to give them their first award." />
          ) : (
            <Card className="divide-y p-0">
              {awards.data.map((a) => (
                <div key={a.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div>
                    <p className="font-semibold">{a.childName}</p>
                    <p className="text-sm text-muted-foreground">
                      {a.schemeName} · from {formatDate(a.validFrom)}{a.validTo ? ` to ${formatDate(a.validTo)}` : ""}
                    </p>
                  </div>
                  {a.revokedAtUtc ? (
                    <Badge variant="muted">Withdrawn</Badge>
                  ) : (
                    <Button size="sm" variant="outline" className="text-destructive" onClick={() => setRevoking(a)}>Withdraw</Button>
                  )}
                </div>
              ))}
            </Card>
          )}
        </TabsContent>

        <TabsContent value="discounts">
          {discounts.error ? (
            <ErrorState title="Couldn't load the discounts" description={discounts.error} onRetry={discounts.reload} />
          ) : discounts.loading && discounts.data.length === 0 ? (
            loadingRows
          ) : discounts.data.length === 0 ? (
            <EmptyState icon={BadgePercent} title="No discounts yet" description="They appear here when an invoice is raised for a child with a scholarship." />
          ) : (
            <Card className="divide-y p-0">
              {discounts.data.map((d) => (
                <div key={d.id} className="flex flex-wrap justify-between gap-2 p-4 text-sm">
                  <div>
                    <p className="font-semibold">{d.invoiceNumber} · {d.childName}</p>
                    <p className="text-muted-foreground">{d.schemeName} · {formatDate(d.createdAtUtc)}</p>
                  </div>
                  <p>
                    {formatCurrency(d.originalAmount, d.currency)} − {formatCurrency(d.discountAmount, d.currency)} ={" "}
                    <span className="font-semibold">{formatCurrency(d.originalAmount - d.discountAmount, d.currency)}</span>
                  </p>
                </div>
              ))}
            </Card>
          )}
        </TabsContent>
      </Tabs>

      <ConfirmDialog
        open={!!revoking}
        onOpenChange={(open) => !open && setRevoking(null)}
        title="Withdraw this scholarship?"
        description="New invoices will be raised in full. Invoices already raised stay as they are."
        confirmLabel="Withdraw"
        destructive
        onConfirm={() => {
          if (revoking) void run(() => revokeAward(revoking.id), "Scholarship withdrawn");
        }}
      />
    </div>
  );
}
