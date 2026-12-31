import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, ChevronsUp, Loader2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { NavItem } from "@/lib/nav";

interface CustomiseMenuDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The menu as currently shown (already in the user's order, if they have one). */
  items: NavItem[];
  /** Whether a custom order is saved now (enables "Reset to default"). */
  customised: boolean;
  /** Saves the order; an empty list goes back to the default menu. */
  onSave: (paths: string[]) => Promise<void>;
}

/**
 * Client request: let the admin rearrange the long left-side menu -- daily pages at the top,
 * monthly ones further down. Saved on the account, so it follows them to any device.
 */
export function CustomiseMenuDialog({ open, onOpenChange, items, customised, onSave }: CustomiseMenuDialogProps) {
  const [order, setOrder] = useState<NavItem[]>(items);
  const [saving, setSaving] = useState(false);

  // Only when it opens: the menu can be re-fetched in the background while the dialog is open,
  // and that must not throw away the moves made so far.
  useEffect(() => {
    if (open) setOrder(items);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function move(index: number, to: number) {
    setOrder((prev) => {
      if (to < 0 || to >= prev.length) return prev;
      const next = [...prev];
      const [picked] = next.splice(index, 1);
      next.splice(to, 0, picked);
      return next;
    });
  }

  async function save(paths: string[]) {
    setSaving(true);
    try {
      await onSave(paths);
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Customise menu</DialogTitle>
          <DialogDescription>Move the pages you use most to the top. Only you see this order.</DialogDescription>
        </DialogHeader>

        <ol className="max-h-[55vh] space-y-1 overflow-y-auto pr-1">
          {order.map((item, i) => (
            <li key={item.to} className="flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1.5 sm:gap-2">
              <span className="hidden w-5 text-right sm:inline text-xs text-muted-foreground">{i + 1}</span>
              <item.icon className="hidden h-4 w-4 shrink-0 sm:block text-muted-foreground" />
              <span className="min-w-0 flex-1 text-sm sm:truncate">{item.label}</span>
              <Button size="icon" variant="ghost" className="h-7 w-7" disabled={i === 0} onClick={() => move(i, 0)} aria-label={`Move ${item.label} to the top`} title="Move to top">
                <ChevronsUp className="h-4 w-4" />
              </Button>
              <Button size="icon" variant="ghost" className="h-7 w-7" disabled={i === 0} onClick={() => move(i, i - 1)} aria-label={`Move ${item.label} up`} title="Move up">
                <ArrowUp className="h-4 w-4" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                className="h-7 w-7"
                disabled={i === order.length - 1}
                onClick={() => move(i, i + 1)}
                aria-label={`Move ${item.label} down`}
                title="Move down"
              >
                <ArrowDown className="h-4 w-4" />
              </Button>
            </li>
          ))}
        </ol>

        <DialogFooter className="gap-2 sm:justify-between">
          <Button variant="ghost" onClick={() => save([])} disabled={saving || !customised}>
            <RotateCcw className="h-4 w-4" />
            Reset to default
          </Button>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={() => save(order.map((i) => i.to))} disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Save order
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
