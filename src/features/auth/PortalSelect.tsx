import { Link, Navigate, useNavigate } from "react-router-dom";
import { ArrowRight, Sparkles } from "lucide-react";
import { Logo } from "@/components/Logo";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ROLE_META, ROLE_ORDER } from "@/lib/roles";
import { useSession } from "@/state/session";
import { apiEnabled } from "@/lib/api";
import { useBrand } from "@/lib/branding";
import { useLightBrandScope } from "@/lib/theme";
import "./auth.css";

export default function PortalSelect() {
  useLightBrandScope();
  const navigate = useNavigate();
  const { setRole } = useSession();
  const brand = useBrand();

  // The multi-portal picker is a demo/exploration aid only. In production every
  // user signs in and is routed to the single portal their role grants.
  if (apiEnabled()) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="theme-light-scope auth-skin min-h-screen px-6 py-12">
      <div className="mx-auto max-w-6xl">
        <div className="mb-10 flex flex-col items-center text-center">
          <Logo className="mb-6" />
          <h1 className="text-3xl sm:text-4xl">Choose a portal to explore</h1>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            {brand.name} ships as eight role-based portals on one platform, all live in this release.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ROLE_ORDER.map((r) => {
            const meta = ROLE_META[r];
            return (
              <Card
                key={r}
                role="button"
                tabIndex={0}
                onClick={() => {
                  setRole(r);
                  navigate(meta.homePath);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setRole(r);
                    navigate(meta.homePath);
                  }
                }}
                // Each portal's card is a pale wash of its own colour.
                style={{ backgroundColor: `color-mix(in srgb, ${meta.hex} 14%, #fff)`, borderColor: `color-mix(in srgb, ${meta.hex} 35%, #fff)` }}
                className="group flex cursor-pointer flex-col gap-4 p-5 transition-all hover:shadow-pop focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 motion-safe:hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between">
                  <span
                    className="flex h-11 w-11 items-center justify-center rounded-xl text-white"
                    style={{ backgroundColor: meta.hex }}
                  >
                    <meta.icon className="h-[22px] w-[22px]" />
                  </span>
                  {meta.available ? (
                    <Badge variant="success" className="bg-white">Live</Badge>
                  ) : (
                    <Badge variant="muted" className="gap-1">
                      <Sparkles className="h-3 w-3" /> Preview
                    </Badge>
                  )}
                </div>
                <div>
                  <h3 className="text-lg leading-tight text-foreground">{meta.label}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-foreground">{meta.description}</p>
                </div>
                <span className="mt-auto flex items-center gap-1 text-xs font-semibold text-primary">
                  Enter portal <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Card>
            );
          })}
        </div>

        <p className="mt-10 text-center text-xs text-muted-foreground">
          Prefer signing in normally? <Link to="/login" className="font-semibold text-primary hover:underline">Back to login</Link>
        </p>
      </div>
    </div>
  );
}
