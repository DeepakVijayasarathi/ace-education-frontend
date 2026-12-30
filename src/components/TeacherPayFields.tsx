import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { TeacherPayBasis } from "@/api/batches";

const BASIS: Record<TeacherPayBasis, { label: string; amount: string; hint: string }> = {
  PerClass: { label: "Per class", amount: "Amount per class", hint: "A flat amount for each completed class." },
  PerStudent: { label: "Per student", amount: "Amount per student, per class", hint: "Each completed class pays this for every student enrolled in the batch." },
  PerCourse: { label: "Per course", amount: "Amount for the whole course", hint: "Paid in equal parts as classes complete, using the course's total number of classes." },
};

export function TeacherPayFields({
  id,
  basis,
  onBasis,
  amount,
  onAmount,
  disabled,
}: {
  id: string;
  basis: TeacherPayBasis;
  onBasis: (value: TeacherPayBasis) => void;
  amount: string;
  onAmount: (value: string) => void;
  disabled?: boolean;
}) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={`${id}-basis`}>Teacher payment</Label>
      <Select value={basis} onValueChange={(v) => onBasis(v as TeacherPayBasis)} disabled={disabled}>
        <SelectTrigger id={`${id}-basis`}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {(Object.keys(BASIS) as TeacherPayBasis[]).map((key) => (
            <SelectItem key={key} value={key}>{BASIS[key].label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Label htmlFor={id} className="mt-2">{BASIS[basis].amount} (optional)</Label>
      <Input
        id={id}
        type="number"
        min={0}
        step="0.01"
        placeholder="Leave blank to use the teacher's rate card"
        value={amount}
        onChange={(e) => onAmount(e.target.value)}
        disabled={disabled}
      />
      <p className="text-xs text-muted-foreground">
        {BASIS[basis].hint} Leave blank only if the teacher has a per-minute rate card — with neither, completed classes earn ₹0.
      </p>
    </div>
  );
}
