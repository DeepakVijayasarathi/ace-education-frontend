/** The form the academy sends its teachers (/teacher-form/<secret>). No login. */
import { useEffect, useState, type FormEvent } from "react";
import { useParams } from "react-router-dom";
import { CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { WorkingHoursEditor } from "@/components/WorkingHoursEditor";
import { HEADING, Mark, SiteLayout } from "@/features/marketing/site";
import { checkTeacherForm, submitTeacherForm, type WorkingHour } from "@/api/teacherDetails";
import { userMessage } from "@/lib/api";
import { workingHoursProblem } from "@/lib/teacherSlots";

const EMPTY = { fullName: "", phone: "", guardianName: "", city: "", postalAddress: "", aadhaarNumber: "" };
const Star = () => <span className="text-destructive">*</span>;

export default function TeacherForm() {
  const { token = "" } = useParams();
  const [link, setLink] = useState<"checking" | "ok" | string>("checking");
  const [form, setForm] = useState(EMPTY);
  const [hours, setHours] = useState<WorkingHour[]>([]);
  const [card, setCard] = useState<File | null>(null);
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    checkTeacherForm(token).then(
      () => live && setLink("ok"),
      (err) => live && setLink(userMessage(err, "This form could not be opened. Please try again."))
    );
    return () => {
      live = false;
    };
  }, [token]);

  const field = (key: keyof typeof EMPTY) => ({ id: `tf-${key}`, value: form[key], onChange: (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value })) });

  async function submit(e: FormEvent) {
    e.preventDefault();
    const problem =
      form.aadhaarNumber.replace(/[\s-]/g, "").length !== 12 ? "Enter the 12-digit Aadhaar number."
      : !/^[2-9]\d{11}$/.test(form.aadhaarNumber.replace(/[\s-]/g, "")) ? "That Aadhaar number is not valid. Please check it against your card."
      : !card ? "Upload a photo or PDF of your Aadhaar card."
      : card.size > 5 * 1024 * 1024 ? "The Aadhaar file is larger than 5 MB. Please choose a smaller photo or PDF."
      : workingHoursProblem(hours) ?? (agreed ? null : "Please tick the box at the end to agree.");
    if (problem || !card) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await submitTeacherForm(token, form, hours, card);
      setSent(true);
      window.scrollTo({ top: 0 });
    } catch (err) {
      setError(userMessage(err, "The form could not be sent. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <SiteLayout>
      <article className="mx-auto max-w-2xl px-4 py-12 text-sm leading-relaxed sm:px-6">
        <h1 className={HEADING}><Mark>Teacher details form</Mark></h1>
        {link === "checking" ? (
          <Loader2 className="mx-auto mt-12 h-6 w-6 animate-spin text-muted-foreground" aria-label="Loading" />
        ) : link !== "ok" ? (
          <p role="alert" className="mt-8 rounded-2xl bg-white p-5 font-semibold shadow-soft">{link}</p>
        ) : sent ? (
          <p role="status" className="mt-8 flex items-center gap-3 rounded-2xl bg-white p-5 font-semibold shadow-soft">
            <CheckCircle2 className="h-6 w-6 shrink-0 text-success" /> Thank you. ACE Education (I) has received your details.
          </p>
        ) : (
          <>
            <p className="mt-4">Please fill in your details for ACE Education (I). Only the academy&apos;s admins can see them. Fields marked <Star /> are needed.</p>
            <form onSubmit={submit} className="mt-8 grid gap-4 rounded-2xl bg-white p-5 shadow-soft sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="tf-fullName">Your full name <Star /></Label>
                <Input required maxLength={150} autoComplete="name" {...field("fullName")} />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="tf-phone">Mobile number <Star /></Label>
                <Input required type="tel" maxLength={20} autoComplete="tel" placeholder="10-digit number" {...field("phone")} />
              </div>
              <div className="grid gap-1.5 sm:col-span-2">
                <Label htmlFor="tf-guardianName">Husband&apos;s or father&apos;s name (optional)</Label>
                <Input maxLength={150} {...field("guardianName")} />
              </div>
              <div className="grid gap-1.5 sm:col-span-2">
                <Label htmlFor="tf-city">City you live in <Star /></Label>
                <Input required maxLength={100} {...field("city")} />
              </div>
              <div className="grid gap-1.5 sm:col-span-2">
                <Label htmlFor="tf-postalAddress">Full postal address with PIN code <Star /></Label>
                <Textarea required maxLength={500} rows={3} {...field("postalAddress")} />
              </div>
              <div className="grid content-start gap-1.5">
                <Label htmlFor="tf-aadhaarNumber">Aadhaar number <Star /></Label>
                <Input required inputMode="numeric" autoComplete="off" maxLength={14} placeholder="1234 5678 9012" {...field("aadhaarNumber")} />
              </div>
              <div className="grid content-start gap-1.5">
                <Label htmlFor="tf-card">Aadhaar card photo or PDF <Star /></Label>
                <Input id="tf-card" type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setCard(e.target.files?.[0] ?? null)} />
                <p className="text-xs text-muted-foreground">JPG, PNG or PDF, up to 5 MB.</p>
              </div>
              <fieldset className="sm:col-span-2">
                <legend className="mb-1.5 text-sm font-medium">Your working hours for ACE Education (I) <Star /></legend>
                <p className="mb-2 text-xs text-muted-foreground">Tick each day you can teach and set the time (India time). Use + for a second time on the same day.</p>
                <WorkingHoursEditor value={hours} onChange={setHours} />
              </fieldset>
              <label className="flex items-start gap-2 sm:col-span-2">
                <Checkbox className="mt-0.5" checked={agreed} onCheckedChange={(v) => setAgreed(v === true)} />
                <span>I agree that ACE Education (I) keeps these details, including my Aadhaar, for its teacher records. I can ask the academy to delete them.</span>
              </label>
              {error && <p role="alert" className="font-medium text-destructive sm:col-span-2">{error}</p>}
              <Button type="submit" disabled={busy} className="justify-self-start sm:col-span-2">
                {busy && <Loader2 className="h-4 w-4 animate-spin" />} {busy ? "Sending…" : "Send my details"}
              </Button>
            </form>
          </>
        )}
      </article>
    </SiteLayout>
  );
}
