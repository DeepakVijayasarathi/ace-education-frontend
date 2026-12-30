/** A family's share link and the cashback it has earned. */
import { Copy, MessageCircle } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { ErrorState } from "@/components/ErrorState";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useApiData } from "@/api/hooks";
import { getMyReferrals, type Referral } from "@/api/leads";
import { formatCurrency, formatDate } from "@/lib/utils";

export const REFERRAL_STATUS: Record<Referral["status"], string> = {
  Waiting: "Waiting to join",
  Earned: "Joined — cashback due",
  Paid: "Cashback paid",
  NotJoined: "Did not join",
};

type Mine = Awaited<ReturnType<typeof getMyReferrals>>;

const NONE: Mine = { code: "", cashbackPerJoin: 0, referrals: [] };
const DEMO: Mine = {
  code: "DEMO123",
  cashbackPerJoin: 500,
  referrals: [
    { leadId: "demo-1", createdAtUtc: "2026-07-02T09:00:00Z", name: "Meera S.", referrerName: null, status: "Earned", cashback: 500 },
    { leadId: "demo-2", createdAtUtc: "2026-07-06T09:00:00Z", name: "Rohit P.", referrerName: null, status: "Waiting", cashback: null },
  ],
};

export default function ParentReferrals() {
  const { toast } = useToast();
  const { data, loading, error, reload } = useApiData<Mine>(getMyReferrals, DEMO, NONE);
  const link = data.code ? `${window.location.origin}/enroll?ref=${data.code}` : "";
  const message = `My child learns with ACE Education (I). Take a look: ${link}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      toast({ title: "Link copied", variant: "success" });
    } catch {
      toast({ title: "Could not copy. Select the link and copy it.", variant: "error" });
    }
  }

  if (error) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader eyebrow="Account" title="Refer a Friend" description="Share your link with families who may enjoy our classes." />
        <ErrorState title="Couldn't load your referral link" description={error} onRetry={reload} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Account"
        title="Refer a Friend"
        description={data.cashbackPerJoin > 0 ? `Get ${formatCurrency(data.cashbackPerJoin)} cashback for each family that joins through your link.` : "Share your link with families who may enjoy our classes."}
      />
      <Card>
        <CardContent className="flex flex-col gap-3 pt-6">
          <p className="text-sm text-muted-foreground">Your link</p>
          <p className="break-all rounded-lg border bg-muted/30 px-3 py-2 font-medium">{link || (loading ? "Loading…" : "Your link isn't ready yet.")}</p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={copy} disabled={!link}>
              <Copy className="h-4 w-4" /> Copy link
            </Button>
            {link ? (
              <Button variant="outline" asChild>
                <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer">
                  <MessageCircle className="h-4 w-4" /> Share on WhatsApp
                </a>
              </Button>
            ) : (
              <Button variant="outline" disabled>
                <MessageCircle className="h-4 w-4" /> Share on WhatsApp
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="pt-6">
          {!data.referrals.length ? (
            <p className="text-sm text-muted-foreground">{loading ? "Loading…" : "Nobody has used your link yet."}</p>
          ) : (
            <ul className="divide-y">
              {data.referrals.map((r) => (
                <li key={r.leadId} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                  <span className="font-medium">{r.name}</span>
                  <span className="text-muted-foreground">{formatDate(r.createdAtUtc.slice(0, 10))}</span>
                  <Badge variant="secondary">
                    {REFERRAL_STATUS[r.status]}
                    {r.cashback ? ` · ${formatCurrency(r.cashback)}` : ""}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
