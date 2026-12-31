import type { LucideIcon } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { Skeleton } from "@/components/ui/skeleton";
import { useSession } from "@/state/session";

/** Shown when a student page has no student record: still loading, failed to load, or really none. */
export function NoChild({ icon }: { icon: LucideIcon }) {
  const { childrenLoading, childrenError, reloadChildren } = useSession();
  if (childrenLoading) return <Skeleton className="mt-6 h-40 w-full rounded-xl" />;
  if (childrenError) {
    return <ErrorState title="Couldn't load your details" description={childrenError} onRetry={reloadChildren} className="mt-6" />;
  }
  return <EmptyState icon={icon} title="Your student record isn't ready yet" description="Please contact the ACE Education (I) team so they can set it up." className="mt-6" />;
}
