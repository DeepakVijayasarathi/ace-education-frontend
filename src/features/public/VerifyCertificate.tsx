/** Public check of a printed certificate (/verify-certificate/:code). No login. */
import { useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { BadgeCheck, CircleX, Loader2 } from "lucide-react";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useApiData } from "@/api/hooks";
import { verifyCertificate, type CertificateCheck } from "@/api/academics";
import { useLightBrandScope } from "@/lib/theme";
import { formatDate } from "@/lib/utils";

export default function VerifyCertificate() {
  useLightBrandScope();
  const { code = "" } = useParams();
  const navigate = useNavigate();
  const [typed, setTyped] = useState(code);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (typed.trim()) navigate(`/verify-certificate/${encodeURIComponent(typed.trim().toUpperCase())}`);
  }

  return (
    <div className="theme-light-scope min-h-screen bg-brand-page px-4 py-10">
      <main className="mx-auto w-full max-w-md rounded-3xl bg-white p-6 shadow-lg sm:p-8">
        <Logo className="mb-6 justify-center" />
        <h1 className="text-center text-xl font-semibold text-brand-ink">Check a certificate</h1>
        <form onSubmit={submit} className="mt-4 flex gap-2">
          <Input required aria-label="Certificate code" placeholder="Certificate code" maxLength={32} value={typed} onChange={(e) => setTyped(e.target.value)} />
          <Button type="submit">Check</Button>
        </form>
        {code && <Result key={code} code={code} />}
      </main>
    </div>
  );
}

function Result({ code }: { code: string }) {
  const { data, loading, error } = useApiData<CertificateCheck | null>(() => verifyCertificate(code), null);
  if (loading) return <Loader2 className="mx-auto mt-6 h-6 w-6 animate-spin" aria-label="Loading" />;
  if (error || !data) return <p role="alert" className="mt-6 text-center text-sm text-destructive">{error ?? "No certificate has this code."}</p>;
  return (
    <div className="mt-6 text-center text-sm text-brand-ink">
      {data.revoked ? <CircleX className="mx-auto h-10 w-10 text-destructive" /> : <BadgeCheck className="mx-auto h-10 w-10 text-success" />}
      <p className="mt-2 text-base font-semibold">{data.revoked ? "This certificate has been withdrawn" : "This certificate is genuine"}</p>
      <p className="mt-3 font-medium">{data.studentName}</p>
      <p>{data.title} · {data.courseName}</p>
      <p className="text-brand-ink/70">Issued on {formatDate(data.issuedOn)}</p>
    </div>
  );
}
