/** Payment links are valid for 48 hours from when they're made (client, 2026-10-16). */
export const PAYMENT_LINK_VALID_HOURS = 48;

/**
 * "Valid until 18 Oct, 4:30 pm" / "Expired on 18 Oct, 4:30 pm" for a link's end time, or null
 * when no link has been made since the 48-hour rule began.
 */
export function paymentLinkValidity(expiresAtIso: string | null | undefined, now: Date = new Date()): { expired: boolean; text: string } | null {
  if (!expiresAtIso) return null;
  const expiresAt = new Date(expiresAtIso);
  if (Number.isNaN(expiresAt.getTime())) return null;
  const when = expiresAt.toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
  const expired = expiresAt.getTime() <= now.getTime();
  return { expired, text: expired ? `Link expired on ${when}` : `Link valid until ${when}` };
}
