import { Link } from "react-router-dom";
import { Lock } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";

/** Shown instead of a page the signed-in account has no permission for (see canOpenPage in lib/nav). */
export function NoAccess({ home, permissionsPath }: { home: string; permissionsPath?: string }) {
  return (
    <EmptyState
      icon={Lock}
      title="Your account doesn't have access to this page"
      description="If you need it for your work, ask your administrator to give you access."
      action={
        <div className="flex flex-wrap justify-center gap-2">
          <Button asChild>
            <Link to={home}>Go to my dashboard</Link>
          </Button>
          {permissionsPath && (
            <Button asChild variant="outline">
              <Link to={permissionsPath}>See my permissions</Link>
            </Button>
          )}
        </div>
      }
    />
  );
}
