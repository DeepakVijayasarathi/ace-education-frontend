import { Plus, X } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { WEEK } from "@/lib/teacherSlots";
import type { WorkingHour } from "@/api/teacherDetails";

/** Tick a day, then give one or more start and end times for it. */
export function WorkingHoursEditor({ value, onChange }: { value: WorkingHour[]; onChange: (next: WorkingHour[]) => void }) {
  const patch = (target: WorkingHour, change: Partial<WorkingHour>) => onChange(value.map((h) => (h === target ? { ...h, ...change } : h)));
  return (
    <div className="divide-y divide-border rounded-xl border border-border">
      {WEEK.map(({ day, label }) => {
        const periods = value.filter((h) => h.day === day);
        const last = value[value.length - 1];
        return (
          <div key={day} className="flex flex-col gap-2 px-3 py-2.5 sm:flex-row sm:items-start">
            <label className="flex w-32 shrink-0 items-center gap-2 py-1.5 text-sm font-medium text-foreground">
              <Checkbox
                checked={periods.length > 0}
                onCheckedChange={(on) =>
                  onChange(on === true ? [...value, { day, from: last?.from ?? "10:00", to: last?.to ?? "18:00" }] : value.filter((h) => h.day !== day))
                }
              />
              {label}
            </label>
            {periods.length > 0 && (
              <div className="flex flex-1 flex-col gap-2">
                {periods.map((h, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <Input type="time" aria-label={`${label} from`} className="h-9 min-w-0 flex-1 px-2" value={h.from} onChange={(e) => patch(h, { from: e.target.value })} />
                    <span className="text-sm text-muted-foreground">to</span>
                    <Input type="time" aria-label={`${label} to`} className="h-9 min-w-0 flex-1 px-2" value={h.to} onChange={(e) => patch(h, { to: e.target.value })} />
                    {i === 0 ? (
                      <button type="button" className="rounded-md p-1.5 text-primary hover:bg-accent" aria-label={`Add another time on ${label}`} title="Add another time" onClick={() => onChange([...value, { day, from: "", to: "" }])}>
                        <Plus className="h-4 w-4" />
                      </button>
                    ) : (
                      <button type="button" className="rounded-md p-1.5 text-muted-foreground hover:bg-accent" aria-label={`Remove this time on ${label}`} title="Remove" onClick={() => onChange(value.filter((x) => x !== h))}>
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
