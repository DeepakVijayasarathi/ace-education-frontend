import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { setTextSize, TEXT_SIZES, useTextSize, type TextSize } from "@/lib/textSize";

/** Personal text size for this device. Applies on change, so it needs no Save button. */
export function TextSizeField({ id }: { id: string }) {
  const textSize = useTextSize();
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>Text size</Label>
      <Select value={textSize} onValueChange={(v) => setTextSize(v as TextSize)}>
        <SelectTrigger id={id}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {TEXT_SIZES.map((s) => (
            <SelectItem key={s.value} value={s.value}>
              {s.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <p className="text-xs text-muted-foreground">Changes straight away and is remembered on this device.</p>
    </div>
  );
}
