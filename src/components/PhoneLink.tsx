import { Phone } from "lucide-react";
import { cn } from "@/lib/utils";

/** A phone number that calls when tapped; a dash when there is none. */
export function PhoneLink({ phone, className }: { phone?: string | null; className?: string }) {
  if (!phone?.trim()) return <span className="text-sm text-muted-foreground">—</span>;
  return (
    <a
      href={`tel:${phone.replace(/[^\d+]/g, "")}`}
      onClick={(e) => e.stopPropagation()}
      className={cn("flex w-fit items-center gap-1.5 [@media(pointer:coarse)]:min-h-9 whitespace-nowrap text-sm font-semibold text-primary hover:underline", className)}
    >
      <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden />
      {phone}
    </a>
  );
}
