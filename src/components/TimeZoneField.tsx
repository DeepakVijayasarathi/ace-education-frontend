import { Label } from "@/components/ui/label";
import { BATCH_ZONES } from "@/lib/batchTime";

export function TimeZoneField({ id, value, onChange, disabled }: { id: string; value: string; onChange: (zone: string) => void; disabled?: boolean }) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>Time zone</Label>
      <select id={id} className="h-10 rounded-md border border-input bg-background px-3 text-sm" value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)}>
        {BATCH_ZONES.map((z) => <option key={z.value} value={z.value}>{z.label}</option>)}
      </select>
      <p className="text-xs text-muted-foreground">Class times are set on this clock. Upcoming classes move only when you adjust the schedule.</p>
    </div>
  );
}
