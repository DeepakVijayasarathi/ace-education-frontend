import { Link } from "react-router-dom";
import { Compass } from "lucide-react";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { isMobileApp } from "@/lib/appShell";
import { useSession } from "@/state/session";
import { useLightBrandScope } from "@/lib/theme";
import "./auth.css";

export default function NotFound() {
  useLightBrandScope();
  const { role } = useSession();
  // /login sends anyone already signed in on to their own portal; the app has no website home page.
  const toLogin = !!role || isMobileApp();
  return (
    <div className="theme-light-scope auth-skin flex min-h-screen flex-col items-center justify-center gap-8 px-6 py-10">
      <Logo />
      <div className="auth-card w-full max-w-md p-8 text-center">
        <span className="auth-icon">
          <Compass className="h-7 w-7" />
        </span>
        <h1 className="text-2xl sm:text-3xl">404 — Page not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">The page you're looking for doesn't exist or has moved.</p>
        <Button asChild size="lg" className="mt-6">
          <Link to={toLogin ? "/login" : "/"}>{role ? "Back to my portal" : toLogin ? "Back to login" : "Go to home page"}</Link>
        </Button>
      </div>
    </div>
  );
}
