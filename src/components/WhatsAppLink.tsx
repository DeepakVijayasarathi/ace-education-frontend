import { MessageCircle } from "lucide-react";

/** Opens a WhatsApp chat with the number. A plain ten-digit number is taken as Indian. */
export function WhatsAppLink({ phone }: { phone?: string | null }) {
  const digits = (phone ?? "").replace(/\D/g, "");
  if (!digits) return <span className="text-muted-foreground">—</span>;
  return (
    <a
      href={`https://wa.me/${digits.length === 10 ? `91${digits}` : digits}`}
      target="_blank"
      rel="noreferrer"
      className="flex w-fit items-center gap-1.5 [@media(pointer:coarse)]:min-h-9 whitespace-nowrap text-sm font-semibold text-emerald-700 hover:underline dark:text-emerald-300"
    >
      <MessageCircle className="h-4 w-4 shrink-0" aria-hidden />
      {phone}
    </a>
  );
}
