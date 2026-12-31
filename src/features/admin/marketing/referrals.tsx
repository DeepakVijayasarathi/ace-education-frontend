/** Families who brought another family, and the cashback owed to them. */
import { CheckCircle2, Gift, IndianRupee, Users, Wallet } from "lucide-react";
import { useState } from "react";
import { useApiData } from "@/api/hooks";
import { listReferrals, payReferral, type Referral } from "@/api/leads";
import { getSettings, updateSettings, type ApiSetting } from "@/api/settings";
import { InlineAlert } from "@/components/InlineAlert";
import { useToast } from "@/hooks/use-toast";
import { userMessage } from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/utils";
import { REFERRAL_STATUS } from "@/features/parent/Referrals";
import { Card, Empty, Loading, Pill, Stat } from "./ui";

const KEY = "referral.cashback";

export function ReferralAdmin() {
  const { toast } = useToast();
  const { data: rows, loading, error, reload } = useApiData<Referral[]>(listReferrals, []);
  const settings = useApiData<ApiSetting[]>(getSettings, []);
  const saved = settings.data.find((s) => s.key === KEY)?.value ?? "";
  const [amount, setAmount] = useState<string | null>(null);
  const value = amount ?? saved;
  const due = rows.filter((r) => r.status === "Earned");

  async function run(action: () => Promise<unknown>, done: string, then: () => void) {
    try {
      await action();
      toast({ title: done, variant: "success" });
      then();
    } catch (e) {
      toast({ title: userMessage(e), variant: "error" });
    }
  }

  function pay(r: Referral) {
    const answer = window.prompt(`Cashback given to ${r.referrerName} for ${r.name}. Amount:`, saved);
    if (answer === null) return;
    void run(() => payReferral(r.leadId, Number(answer)), "Cashback recorded", reload);
  }

  return (
    <div>
      {error && <InlineAlert variant="error" className="mb-4">{error}</InlineAlert>}
      <div className="stats">
        <Stat icon={<Users size={18} />} label="Referred enquiries" value={rows.length} />
        <Stat icon={<CheckCircle2 size={18} />} label="Joined" value={rows.filter((r) => r.status === "Earned" || r.status === "Paid").length} />
        <Stat icon={<Wallet size={18} />} label="Cashback due" value={due.length} tone={due.length ? "hot" : ""} />
        <Stat icon={<IndianRupee size={18} />} label="Cashback paid" value={formatCurrency(rows.reduce((a, r) => a + (r.cashback ?? 0), 0))} />
      </div>
      <Card title="Cashback for each family that joins">
        <form
          className="filters"
          onSubmit={(e) => {
            e.preventDefault();
            void run(() => updateSettings([{ key: KEY, value: value.trim(), category: "General", isPublic: false }]), "Cashback amount saved", settings.reload);
          }}
        >
          <input type="number" min="0" step="1" value={value} placeholder="e.g. 500" aria-label="Cashback amount" onChange={(e) => setAmount(e.target.value)} />
          <button type="submit" className="btn small">Save</button>
        </form>
      </Card>
      <Card title="Referrals">
        {loading && !rows.length ? (
          <Loading />
        ) : error ? null : !rows.length ? (
          <Empty icon={Gift} title="No referrals yet" description="Parents find their share link under “Refer a Friend”." />
        ) : (
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th>Enquiry</th><th>Referred by</th><th>Date</th><th>Status</th><th /></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.leadId}>
                    <td><b>{r.name}</b></td>
                    <td data-label="Referred by">{r.referrerName}</td>
                    <td data-label="Date">{formatDate(r.createdAtUtc.slice(0, 10))}</td>
                    <td data-label="Status"><Pill tone={r.status === "Paid" ? "green" : r.status === "Earned" ? "amber" : "gray"}>{REFERRAL_STATUS[r.status]}{r.cashback ? ` · ${formatCurrency(r.cashback)}` : ""}</Pill></td>
                    <td className="acts">{r.status === "Earned" && <button type="button" className="btn small" onClick={() => pay(r)}>Record cashback</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
