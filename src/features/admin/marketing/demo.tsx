import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { CalendarPlus } from "lucide-react";
import { useApiData } from "@/api/hooks";
import { bookLeadDemo, type Lead } from "@/api/leads";
import { listDemoAvailability, listStoreDepartments, type ApiAvailableDemoSlot, type ApiPublicDepartment } from "@/api/store";
import { DEMO_DEPARTMENTS } from "@/data/departments";
import { ApiError, apiEnabled, userMessage } from "@/lib/api";
import { usePortalBase } from "@/lib/portalBase";
import { ageNumber, canBookDemo, demoStageLabel, isDemoCancelled, indiaDateTime, indiaDay, indiaTime, sampleSlots } from "./shared";

/** The server offers demo times up to this many days ahead. */
const DAYS_AHEAD = 30;

interface Props {
  lead: Lead;
  /** Shared with the panel, so nothing else is saved while a demo is being booked. */
  busy: boolean;
  setBusy: (busy: boolean) => void;
  onBooked: (lead: Lead) => void;
}

/** The booked demo, or the form to book one. Changing a booked demo stays on the existing admission screens. */
export function DemoSection({ startOpen, ...props }: Props & { startOpen: boolean }) {
  const { lead, busy } = props;
  const base = usePortalBase();
  const [open, setOpen] = useState(startOpen);
  const bookable = canBookDemo(lead);
  const cancelled = isDemoCancelled(lead);

  return (
    <section className="dm" aria-label="Demo class">
      <h4>Demo class</h4>
      {cancelled && <div className="dm-when"><b>{demoStageLabel(lead)}</b></div>}
      {lead.demoBookingId && !cancelled && (
        <>
          <div className="dm-when">
            <b>{lead.demoAtUtc ? `${indiaDateTime(lead.demoAtUtc)} (India time)` : "No time set"}</b>
            <small>{demoStageLabel(lead)}</small>
          </div>
          <div className="dm-links">
            <Link className="btn small ghost" to={`${base}/demo-scheduling`}>Reschedule or change teacher</Link>
            <Link className="btn small ghost" to={`${base}/leads`}>Payment link and enrolment</Link>
          </div>
        </>
      )}
      {bookable && (open ? <BookDemo {...props} onCancel={() => setOpen(false)} /> : (
        <button type="button" className="btn" disabled={busy} onClick={() => setOpen(true)}><CalendarPlus size={17} />{lead.demoBookingId && !cancelled ? "Book another demo" : "Book demo"}</button>
      ))}
    </section>
  );
}

function BookDemo({ lead, busy, setBusy, onBooked, onCancel }: Props & { onCancel: () => void }) {
  const [childName, setChildName] = useState(lead.childName ?? "");
  const [age, setAge] = useState(ageNumber(lead.childAge));
  const [department, setDepartment] = useState("");
  const [date, setDate] = useState(() => indiaDay(1));
  const [start, setStart] = useState("");
  const [error, setError] = useState("");
  const { data: departments } = useApiData<ApiPublicDepartment[]>(listStoreDepartments, DEMO_DEPARTMENTS);
  const { slots, loading, failed, inRange, reload } = useFreeTimes(date, department);
  // A time that has gone from the list is no longer chosen.
  const chosen = slots.some((s) => s.startAtUtc === start) ? start : "";

  async function book(e: FormEvent) {
    e.preventDefault();
    if (busy || !chosen) return;
    if (!childName.trim()) return setError("Please enter the child's name.");
    if (!apiEnabled()) return setError("Demo mode — the demo was not booked.");
    setBusy(true);
    setError("");
    try {
      onBooked(await bookLeadDemo(lead.id, {
        childName: childName.trim(),
        childAge: age ? Number(age) : undefined,
        departmentId: department || undefined,
        startAtUtc: chosen,
      }));
    } catch (err) {
      setError(userMessage(err, "Couldn't book this demo. Please try again."));
      if (err instanceof ApiError && (err.status === 400 || err.status === 409)) reload();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={book}>
      <div className="fld wide">
        <label htmlFor="dm-child">Child's name</label>
        <input id="dm-child" type="text" autoFocus required maxLength={100} value={childName} onChange={(e) => setChildName(e.target.value)} />
      </div>
      <div className="fld">
        <label htmlFor="dm-age">Age (optional)</label>
        <input id="dm-age" type="number" min={1} max={18} step={1} value={age} onChange={(e) => setAge(e.target.value)} />
      </div>
      <div className="fld">
        <label htmlFor="dm-dept">Department (optional)</label>
        <select id="dm-dept" value={department} onChange={(e) => setDepartment(e.target.value)}>
          <option value="">Any department</option>
          {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
      </div>
      <div className="fld">
        <label htmlFor="dm-day">Day</label>
        <input id="dm-day" type="date" required min={indiaDay()} max={indiaDay(DAYS_AHEAD)} value={date} onChange={(e) => setDate(e.target.value)} />
      </div>
      <div className="fld">
        <label htmlFor="dm-time">Free time (India time)</label>
        <select id="dm-time" required disabled={!slots.length} value={chosen} onChange={(e) => setStart(e.target.value)}>
          <option value="">{loading ? "Loading…" : slots.length ? "Choose a time" : "No times"}</option>
          {slots.map((s) => <option key={s.startAtUtc} value={s.startAtUtc}>{indiaTime(s.startAtUtc)}</option>)}
        </select>
      </div>
      <div className="wide dm-note" role="status">
        {!inRange ? <p>Choose a day from today to {DAYS_AHEAD} days ahead.</p>
          : loading ? <p>Looking for free times…</p>
          : failed ? <><p className="err">{failed}</p><button type="button" className="btn small ghost" onClick={reload}>Try again</button></>
          : !slots.length && <p>No free times on this day. Try another day or department.</p>}
      </div>
      {error && <p className="err wide" role="alert">{error}</p>}
      <div className="dm-links wide">
        <button type="submit" className="btn" disabled={busy || !chosen}>{busy ? "Booking…" : "Book demo"}</button>
        <button type="button" className="btn ghost" disabled={busy} onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

/** Free times for a day. Days already looked at are remembered: the server limits how often it can be asked. */
function useFreeTimes(date: string, department: string) {
  const known = useRef(new Map<string, ApiAvailableDemoSlot[]>());
  const [attempt, setAttempt] = useState(0);
  const [answer, setAnswer] = useState<{ key: string; slots: ApiAvailableDemoSlot[]; failed: string } | null>(null);
  const inRange = date >= indiaDay() && date <= indiaDay(DAYS_AHEAD);
  const query = `${date}|${department}`;
  const key = `${query}|${attempt}`;

  useEffect(() => {
    if (!inRange) return;
    const remembered = apiEnabled() ? known.current.get(query) : sampleSlots(date);
    if (remembered) return setAnswer({ key, slots: remembered, failed: "" });
    let cancelled = false;
    listDemoAvailability(date, department || undefined)
      .then((slots) => {
        known.current.set(query, slots);
        if (!cancelled) setAnswer({ key, slots, failed: "" });
      })
      .catch((err) => {
        if (!cancelled) setAnswer({ key, slots: [], failed: userMessage(err, "Couldn't load the free times.") });
      });
    return () => { cancelled = true; };
  }, [date, department, query, key, inRange]);

  const current = inRange && answer?.key === key ? answer : null;
  return {
    inRange,
    loading: inRange && !current,
    slots: current?.slots ?? [],
    failed: current?.failed ?? "",
    reload: () => {
      known.current.delete(query);
      setAttempt((n) => n + 1);
    },
  };
}
