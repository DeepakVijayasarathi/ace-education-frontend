import type { LucideIcon } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { Skeleton } from "@/components/ui/skeleton";
import { useSession } from "@/state/session";

/** Shown when a parent page has no child: still loading, failed to load, or really none. */
export function NoChild({ icon }: { icon: LucideIcon }) {
  const { childrenLoading, childrenError, reloadChildren } = useSession();
  if (childrenLoading) return <Skeleton className="mt-6 h-40 w-full rounded-xl" />;
  if (childrenError) {
    return <ErrorState title="Couldn't load your children" description={childrenError} onRetry={reloadChildren} className="mt-6" />;
  }
  return <EmptyState icon={icon} title="No child selected" className="mt-6" />;
}
