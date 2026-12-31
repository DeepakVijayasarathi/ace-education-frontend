/** Public account deletion request (/delete-account), required by Google Play. No login. */
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { HEADING, Mark, SiteLayout } from "@/features/marketing/site";
import { requestDeletionFromWeb } from "@/api/accountDeletion";
import { DELETION_TEXT } from "@/features/shared/deletionText";
import { userMessage } from "@/lib/api";

export default function DeleteAccountRequest() {
  const [identifier, setIdentifier] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await requestDeletionFromWeb(identifier.trim(), reason.trim() || undefined);
      setSent(true);
    } catch (err) {
      setError(userMessage(err, "We could not send your request. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <SiteLayout>
      <article className="mx-auto max-w-2xl px-4 py-12 text-sm leading-relaxed sm:px-6">
        <h1 className={HEADING}>
          <Mark>Delete your ACE Education (I) account</Mark>
        </h1>
        <p className="mt-4">
          This is for student and teacher accounts of the ACE Education (I) website and apps. If you can sign in, open My Account and choose
          "Delete my account". Otherwise, send the request below. We will contact you to confirm it is you before anything is deleted.
        </p>
        {(["parent", "teacher"] as const).map((kind) => (
          <section key={kind} className="mt-6">
            <h2 className="text-lg font-semibold text-brand-primary">{kind === "parent" ? "Student accounts" : "Teacher accounts"}</h2>
            <p className="mt-2 font-semibold">Deleted</p>
            <ul className="list-disc pl-5">
              {DELETION_TEXT[kind].removed.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <p className="mt-2 font-semibold">Kept</p>
            <ul className="list-disc pl-5">
              {DELETION_TEXT[kind].kept.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
        ))}
        <p className="mt-4">{DELETION_TEXT.alsoKept}</p>

        {sent ? (
          <p role="status" className="mt-8 rounded-2xl bg-white p-5 font-semibold shadow-soft">
            Thank you. If there is an account for those details, our team will contact you to confirm the request.
          </p>
        ) : (
          <form onSubmit={submit} className="mt-8 space-y-4 rounded-2xl bg-white p-5 shadow-soft">
            <div className="grid gap-1.5">
              <Label htmlFor="pub-id">Email or mobile number of the account</Label>
              <Input id="pub-id" required maxLength={256} value={identifier} onChange={(e) => setIdentifier(e.target.value)} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="pub-reason">Reason (optional)</Label>
              <Textarea id="pub-reason" maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
            </div>
            {error && (
              <p role="alert" className="font-medium text-destructive">
                {error}
              </p>
            )}
            <Button type="submit" disabled={busy || !identifier.trim()}>
              {busy ? "Sending…" : "Send request"}
            </Button>
          </form>
        )}
      </article>
    </SiteLayout>
  );
}
