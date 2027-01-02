import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/Logo";
import { apiEnabled, userMessage } from "@/lib/api";
import { classLinkGuestJoin } from "@/api/classLinks";

/** How often a guest waiting for the link checks whether it has been added. */
const WAIT_MS = 30_000;

/**
 * Where a copied guest link or an emailed demo link lands. No login: the `token` in the address is the
 * only credential, and the backend checks the class again on every open. The guest is then sent to
 * the meeting link the teacher or the office added, or waits here until there is one.
 */
export default function GuestJoin() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const [waiting, setWaiting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!apiEnabled()) return setError("Guest links aren't available in demo mode.");
    if (!token) return setError("This link is missing its access code — ask for a fresh one.");
    classLinkGuestJoin(token)
      .then((link) => {
        if (link.url) window.location.replace(link.url);
        else setWaiting(true);
      })
      .catch((err: unknown) => {
        setWaiting(false);
        setError(userMessage(err, "This link is invalid or has expired."));
      });
  }, [token]);

  useEffect(load, [load]);

  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(load, WAIT_MS);
    return () => clearInterval(timer);
  }, [waiting, load]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-brand-navyDark px-4 text-center">
      <div className="flex w-full max-w-sm flex-col items-center gap-4">
        <Logo variant="light" />
        {error ? (
          <>
            <p className="text-lg font-semibold text-white">Can't join this class</p>
            <p role="alert" className="text-sm text-white/70">{error}</p>
          </>
        ) : waiting ? (
          <>
            <p className="text-lg font-semibold text-white">This class has no link yet</p>
            <p className="text-sm text-white/70">
              The teacher has not added the class link yet. Keep this page open and the class will open when it is ready.
            </p>
            <Button onClick={load}>Check again</Button>
          </>
        ) : (
          <>
            <Loader2 className="h-6 w-6 animate-spin text-white/70" />
            <p className="text-sm text-white/70">Checking your link…</p>
          </>
        )}
      </div>
    </div>
  );
}
