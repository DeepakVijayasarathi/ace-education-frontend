import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { saveClassLink } from "@/api/classLinks";
import { userMessage } from "@/lib/api";
import { formatDate, formatTimeLabel } from "@/lib/utils";
import type { ClassSession } from "@/types";

interface Props {
  session: ClassSession;
  onClose: () => void;
  onSaved: () => void;
}

/** The teacher (or office) pastes a Zoom, Google Meet or other link; "Join" then opens it for everyone. */
export function ClassLinkDialog({ session, onClose, onSaved }: Props) {
  const { toast } = useToast();
  const [link, setLink] = useState(session.meetingLink ?? "");
  const [repeat, setRepeat] = useState(!!session.batchId);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(value: string) {
    setBusy(true);
    setError(null);
    try {
      const { classCount, sentToParent } = await saveClassLink(session.id, value, repeat);
      const classes = classCount === 1 ? "1 class" : `${classCount} classes`;
      toast({
        variant: "success",
        title: value ? `Link added to ${classes}` : `Link removed from ${classes}`,
        description:
          sentToParent === true
            ? "The link was sent to the parent on WhatsApp."
            : sentToParent === false
              ? "It was not sent on WhatsApp. Please send it to the parent yourself: use Copy Link in Demo Scheduling."
              : undefined,
      });
      onSaved();
      onClose();
    } catch (err) {
      setError(userMessage(err, "Couldn't save the link."));
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Class link</DialogTitle>
          <DialogDescription>
            {session.title} · {formatDate(session.date, "short")} · {formatTimeLabel(session.startTime)}
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            void save(link.trim());
          }}
        >
          <div className="grid gap-1.5">
            <Label htmlFor="class-link">Zoom, Google Meet or other link</Label>
            <Input id="class-link" autoFocus required inputMode="url" maxLength={1000} placeholder="https://zoom.us/j/123456789" value={link} onChange={(e) => setLink(e.target.value)} />
            <p className="text-xs text-muted-foreground">Students go to this link when they press Join.</p>
          </div>
          {session.batchId && (
            <div className="flex items-start gap-2.5">
              <Checkbox id="class-link-repeat" className="mt-0.5" checked={repeat} onCheckedChange={(v) => setRepeat(v === true)} />
              <Label htmlFor="class-link-repeat" className="leading-snug">
                Repeat for all classes of this batch for 30 days
              </Label>
            </div>
          )}
          {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}
          <DialogFooter>
            {session.meetingLink && (
              <Button type="button" variant="outline" className="text-destructive hover:text-destructive" disabled={busy} onClick={() => void save("")}>
                Remove link
              </Button>
            )}
            <Button type="submit" disabled={busy || !link.trim()}>
              {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Save link
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
