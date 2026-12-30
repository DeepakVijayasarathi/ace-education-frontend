/** Rupee rates for foreign-currency fees, and the export used to match payments to the bank. */
import { useState } from "react";
import { useApiData } from "@/api/hooks";
import { downloadReconciliation } from "@/api/billing";
import { getSettings, updateSettings, type ApiSetting } from "@/api/settings";
import { InlineAlert } from "@/components/InlineAlert";
import { useToast } from "@/hooks/use-toast";
import { userMessage } from "@/lib/api";
import { CURRENCIES, rateKey } from "@/lib/currencies";
import { Card } from "./ui";

const FOREIGN = CURRENCIES.filter((c) => c !== "INR");

export function InternationalAdmin() {
  const { toast } = useToast();
  const settings = useApiData<ApiSetting[]>(getSettings, []);
  const [edited, setEdited] = useState<Record<string, string>>({});
  const today = new Date().toISOString().slice(0, 10);
  const [from, setFrom] = useState(`${today.slice(0, 7)}-01`);
  const [to, setTo] = useState(today);
  const value = (code: string) => edited[code] ?? settings.data.find((s) => s.key === rateKey(code))?.value ?? "";

  async function run(action: () => Promise<unknown>, done?: string) {
    try {
      await action();
      if (done) toast({ title: done, variant: "success" });
    } catch (e) {
      toast({ title: userMessage(e), variant: "error" });
    }
  }

  return (
    <div>
      {settings.error && <InlineAlert variant="error" className="mb-4">{settings.error}</InlineAlert>}
      <Card title="Rupees for one unit of each currency">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const items = Object.entries(edited).map(([code, rate]) => ({ key: rateKey(code), value: rate.trim(), category: "General" as const, isPublic: false }));
            if (items.length) void run(() => updateSettings(items).then(settings.reload), "Rates saved");
          }}
        >
          <div className="filters">
            {FOREIGN.map((code) => (
              <label key={code}>
                {code}{" "}
                <input type="number" min="0" step="0.000001" value={value(code)} placeholder="Not offered" onChange={(e) => setEdited({ ...edited, [code]: e.target.value })} />
              </label>
            ))}
          </div>
          <button type="submit" className="btn small">Save rates</button>
        </form>
        <p>A rate is copied onto each invoice when it is raised, so later changes don’t alter past revenue. To charge a family in another currency, open their unpaid invoice under Billing and choose “Change currency”.</p>
        <p>Foreign cards and currencies also have to be switched on in your Razorpay or Cashfree account.</p>
      </Card>
      <Card title="Reconciliation">
        <form
          className="filters"
          onSubmit={(e) => {
            e.preventDefault();
            void run(() => downloadReconciliation(from, to));
          }}
        >
          <label>From <input type="date" value={from} required onChange={(e) => setFrom(e.target.value)} /></label>
          <label>To <input type="date" value={to} required onChange={(e) => setTo(e.target.value)} /></label>
          <button type="submit" className="btn small">Download CSV</button>
        </form>
        <p>Every payment and processed refund in the period, with its currency, rupee value, gateway reference and receipt number.</p>
      </Card>
    </div>
  );
}
