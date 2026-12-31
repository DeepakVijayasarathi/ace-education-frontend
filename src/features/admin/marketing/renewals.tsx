/** Families due to renew, and batches about to open. */
import { AlarmClock, CalendarCheck, CalendarPlus, Send } from "lucide-react";
import { useState } from "react";
import { useApiData } from "@/api/hooks";
import { getRenewals, remindRenewal, type Renewal, type RenewalBoard } from "@/api/renewals";
import { getSettings, updateSettings, type ApiSetting } from "@/api/settings";
import { InlineAlert } from "@/components/InlineAlert";
import { useToast } from "@/hooks/use-toast";
import { userMessage } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import { whatsAppLink } from "./shared";
import { Card, Empty, Loading, Pill, Stat } from "./ui";

const KEY = "renewal.autoRemind";

export function RenewalAdmin() {
  const { toast } = useToast();
  const { data, loading, error, reload } = useApiData<RenewalBoard>(getRenewals, { due: [], upcomingBatches: [] });
  const settings = useApiData<ApiSetting[]>(getSettings, []);
  const automatic = settings.data.find((s) => s.key === KEY)?.value === "true";

  const [sending, setSending] = useState("");

  async function run(action: () => Promise<unknown>, done: string, then: () => void) {
    try {
      await action();
      toast({ title: done, variant: "success" });
      then();
    } catch (e) {
      toast({ title: userMessage(e), variant: "error" });
    }
  }

  async function remind(r: Renewal) {
    setSending(r.childId);
    await run(() => remindRenewal(r.childId, r.kind), "Reminder sent", reload);
    setSending("");
  }

  const whatsapp = (r: Renewal) => whatsAppLink(r.phone, `Hi ${r.parentName}, ${r.detail} Shall we renew?`);

  return (
    <div>
      {error && <InlineAlert variant="error" className="mb-4">{error}</InlineAlert>}
      <div className="stats">
        <Stat icon={<AlarmClock size={18} />} label="Due to renew" value={data.due.length} tone={data.due.length ? "hot" : ""} />
        <Stat icon={<Send size={18} />} label="Reminded" value={data.due.filter((r) => r.lastRemindedAtUtc).length} />
        <Stat icon={<CalendarPlus size={18} />} label="Batches opening soon" value={data.upcomingBatches.length} />
      </div>
      <Card title="Automatic reminders">
        <label className="chk">
          <input
            type="checkbox"
            checked={automatic}
            onChange={(e) =>
              run(() => updateSettings([{ key: KEY, value: String(e.target.checked), category: "Notifications", isPublic: false }]), "Saved", settings.reload)
            }
          />
          Email families automatically, at most once a fortnight for each child
        </label>
      </Card>
      <Card title="Families due to renew">
        {loading ? (
          <Loading />
        ) : error ? null : !data.due.length ? (
          <Empty icon={CalendarCheck} title="Nobody is due" description="No plan ends within 14 days and no batch is down to its last 3 classes." />
        ) : (
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th>Child</th><th>Why</th><th>Last reminded</th><th /></tr></thead>
              <tbody>
                {data.due.map((r) => (
                  <tr key={`${r.childId}-${r.kind}-${r.detail}`}>
                    <td><b>{r.childName}</b><small>{r.parentName}</small></td>
                    <td data-label="Why"><Pill tone={r.kind === "Plan" ? "amber" : "gray"}>{r.kind === "Plan" ? "Plan ending" : "Classes ending"}</Pill><small>{r.detail}</small></td>
                    <td data-label="Last reminded">{r.lastRemindedAtUtc ? formatDate(r.lastRemindedAtUtc.slice(0, 10)) : "—"}</td>
                    <td className="acts">
                      {whatsapp(r) && <a className="btn small ghost" href={whatsapp(r)!} target="_blank" rel="noreferrer">WhatsApp</a>}
                      <button type="button" className="btn small" disabled={!!sending} onClick={() => remind(r)}>Email</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <Card title="Upcoming batch admissions (next 45 days)">
        {loading ? (
          <Loading />
        ) : error ? null : !data.upcomingBatches.length ? (
          <Empty icon={CalendarPlus} title="No batches opening" description="No batch with free seats starts in this period." />
        ) : (
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th>Batch</th><th>Course</th><th>Starts</th><th>Seats left</th></tr></thead>
              <tbody>
                {data.upcomingBatches.map((b) => (
                  <tr key={`${b.name}-${b.startDate}`}>
                    <td><b>{b.name}</b></td>
                    <td data-label="Course">{b.course}</td>
                    <td data-label="Starts">{formatDate(b.startDate)}</td>
                    <td data-label="Seats left">{b.seatsLeft}</td>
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
