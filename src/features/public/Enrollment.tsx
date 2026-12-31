import { cloneElement, isValidElement, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Loader2 } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { COURSES } from "@/data/courses";
import { cn } from "@/lib/utils";
import { apiEnabled, userMessage } from "@/lib/api";
import { useBrand } from "@/lib/branding";
import { useLightBrandScope } from "@/lib/theme";
import { PROGRAMS } from "@/features/marketing/content";
import { useApiData } from "@/api/hooks";
import { listCourseOptions } from "@/api/courses";
import { submitPublicEnrollmentForm } from "@/api/parentPortal";
import {
  DAYS_PER_WEEK_OPTIONS,
  GROUP_SLOTS_PER_DAY,
  SCHEDULE_DAYS,
  classHoursLabel,
  daySlotsComplete,
  splitSlots,
  timeBucket,
  timeOptionsFor,
} from "@/lib/schedulePreference";
import { getUserTimeZone } from "@/lib/datetime";
import { isAcademyClock, zoneCity } from "@/lib/familyTime";

const STEPS = ["Student Details", "Parent & Contact", "Course & Consent"] as const;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function phoneDigits(value: string): string {
  return value.replace(/\D/g, "");
}

/** Today as yyyy-MM-dd on the family's own clock. */
function todayLocal(): string {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

/** 10 local digits, or up to 13 with a country code (e.g. +91 98765 43210). */
function phoneError(value: string, label: string): string | undefined {
  if (!value.trim()) return undefined;
  if (/[^\d\s()+-]/.test(value.trim())) return `${label} can only contain digits, spaces, + ( ) -.`;
  const digits = phoneDigits(value);
  if (digits.length < 10 || digits.length > 13) return `Enter a valid ${label.toLowerCase()} (10 digits, or up to 13 with country code).`;
  return undefined;
}

interface EnrollmentForm {
  // Student
  childName: string;
  dob: string;
  grade: string;
  gender: string;
  schoolName: string;
  priorExperience: string;
  // Guardian & contact
  guardianName: string;
  relationship: string;
  guardianPhone: string;
  guardianEmail: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  address: string;
  // Course & consent
  courseInterest: string;
  batchType: "group" | "individual" | "";
  /** How many days a week (1-7); the family then picks exactly that many days and a time for each. */
  daysPerWeek: number | null;
  preferredDays: string[];
  /** Preferred start time per chosen day, e.g. { Mon: "16:00" }. */
  dayTimes: Record<string, string>;
  /** Coarse morning/afternoon/evening bucket of the earliest chosen day -- kept for older readers. */
  preferredTime: string;
  /** Date the family would like classes to start (yyyy-MM-dd). */
  startDate: string;
  allergies: string;
  notes: string;
  consent: boolean;
}

function buildInitialForm(): EnrollmentForm {
  return {
    childName: "",
    dob: "",
    grade: "",
    gender: "",
    schoolName: "",
    priorExperience: "",
    guardianName: "",
    relationship: "",
    guardianPhone: "",
    guardianEmail: "",
    emergencyContactName: "",
    emergencyContactPhone: "",
    address: "",
    courseInterest: "",
    batchType: "",
    daysPerWeek: null,
    preferredDays: [],
    dayTimes: {},
    preferredTime: "",
    startDate: "",
    allergies: "",
    notes: "",
    consent: false,
  };
}

/**
 * Public, no-login enrollment form: any prospective family can fill this in. Admission reviews
 * every submission and approving it is what creates the student's own account — there's nothing
 * to sign in to beforehand. A rejected submission can be corrected by resubmitting with the same
 * `formId` (handed back in the original submit response, or shared by admission when asking for
 * corrections) — see EnrollmentService.ResubmitAsync on the backend.
 */
export default function PublicEnrollment() {
  useLightBrandScope();
  const { toast } = useToast();
  const brand = useBrand();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const usingApi = apiEnabled();
  const formId = params.get("formId") || undefined;

  const familyZone = getUserTimeZone();

  const [step, setStep] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<EnrollmentForm>(buildInitialForm);

  // Real course catalogue in API mode; the mock list is demo-only.
  const { data: apiCourseOptions, loading: coursesLoading } = useApiData(() => listCourseOptions(), []);
  // Without that list (it needs a login today) offer the website's own programmes, otherwise a
  // family cannot pick a course and so can never send the form.
  const useWebsiteCourses = usingApi && !coursesLoading && apiCourseOptions.length === 0;
  const courseOptions = useMemo<{ id: string; label: string; type?: "individual" | "group" }[]>(
    () =>
      useWebsiteCourses
        ? PROGRAMS.map((p) => ({ id: p.title, label: p.title }))
        : usingApi
        ? apiCourseOptions.map((c) => ({ id: c.id, label: c.name, type: c.type === "Individual" ? ("individual" as const) : ("group" as const) }))
        : COURSES.filter((c) => c.type !== "demo" && c.status === "active").map((c) => ({
            id: c.id,
            label: `${c.name} · ${c.category}`,
            type: c.type === "1:1" ? ("individual" as const) : ("group" as const),
          })),
    [useWebsiteCourses, usingApi, apiCourseOptions]
  );

  const slotsPerDay = form.batchType === "group" ? GROUP_SLOTS_PER_DAY : 1;

  type FieldErrors = Partial<Record<keyof EnrollmentForm | "schedule" | "guardianContact", string>>;
  const [errors, setErrors] = useState<FieldErrors>({});

  const formRef = useRef<HTMLFormElement>(null);

  // A new step (and the thank-you card) starts at its top, not where the last button was tapped.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [step, submitted]);

  /** Shows the messages and brings the first one into view: on a phone it is often off screen. */
  function showErrors(next: FieldErrors) {
    setErrors(next);
    requestAnimationFrame(() => {
      const message = formRef.current?.querySelector<HTMLElement>('[role="alert"]');
      message?.scrollIntoView?.({ block: "center" });
      // "dob-error" belongs to the field "dob".
      if (message?.id) document.getElementById(message.id.replace(/-error$/, ""))?.focus({ preventScroll: true });
    });
  }

  function update<K extends keyof EnrollmentForm>(key: K, value: EnrollmentForm[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({
      ...e,
      [key]: undefined,
      ...(key === "guardianPhone" || key === "guardianEmail" ? { guardianContact: undefined } : {}),
    }));
  }

  function validateStep(target: number): FieldErrors {
    const next: FieldErrors = {};
    if (target === 0) {
      if (form.childName.trim().length < 2) next.childName = "Enter the student's full name.";
      if (!form.dob) {
        next.dob = "Date of birth is required.";
      } else {
        const dob = new Date(form.dob);
        const ageYears = (Date.now() - dob.getTime()) / (365.25 * 86400_000);
        if (Number.isNaN(dob.getTime()) || ageYears < 0) next.dob = "Date of birth must be in the past.";
        else if (ageYears < 1 || ageYears > 18) next.dob = "The student's age must be between 1 and 18.";
      }
      if (!form.gender) next.gender = "Select a gender.";
      if (!form.grade.trim()) next.grade = "Grade / class is required.";
      if (!form.schoolName.trim()) next.schoolName = "Current school is required.";
    } else if (target === 1) {
      if (form.guardianName.trim().length < 2) next.guardianName = "Parent / guardian name is required.";
      if (!form.relationship) next.relationship = "Select your relationship to the student.";
      const guardianPhoneError = phoneError(form.guardianPhone, "Contact number");
      if (guardianPhoneError) next.guardianPhone = guardianPhoneError;
      if (form.guardianEmail.trim() && !EMAIL_RE.test(form.guardianEmail.trim())) next.guardianEmail = "Enter a valid email address.";
      if (!form.guardianPhone.trim() && !form.guardianEmail.trim())
        next.guardianContact = "Give an email or a mobile number so we can reach you.";
      if (form.emergencyContactName.trim().length < 2) next.emergencyContactName = "Emergency contact name is required.";
      const emergencyPhoneError = phoneError(form.emergencyContactPhone, "Emergency contact number");
      if (!form.emergencyContactPhone.trim()) next.emergencyContactPhone = "Emergency contact number is required.";
      else if (emergencyPhoneError) next.emergencyContactPhone = emergencyPhoneError;
      else if (phoneDigits(form.emergencyContactPhone) === phoneDigits(form.guardianPhone) && form.guardianPhone.trim())
        next.emergencyContactPhone = "The emergency contact should be a different number from your own.";
      if (form.address.trim().length > 0 && form.address.trim().length < 10)
        next.address = "Enter the full home address (street, city, PIN), or leave it blank.";
    } else {
      if (!form.courseInterest) next.courseInterest = "Select a course to continue.";
      if (!form.batchType) next.batchType = "Select Group or Personal.";
      if (!form.daysPerWeek) next.schedule = "Select how many days a week you'd like classes.";
      else if (form.preferredDays.length !== form.daysPerWeek)
        next.schedule = `Choose exactly ${form.daysPerWeek} preferred day${form.daysPerWeek === 1 ? "" : "s"} (${form.preferredDays.length} selected).`;
      else if (form.preferredDays.some((d) => !daySlotsComplete(form.dayTimes[d], slotsPerDay)))
        next.schedule =
          slotsPerDay > 1
            ? `Choose ${slotsPerDay} different preferred time slots for each selected day.`
            : "Choose a preferred time for each selected day.";
      if (!form.startDate) next.startDate = "Choose the date you'd like classes to start.";
      else if (form.startDate < todayLocal()) next.startDate = "The start date can't be in the past.";
      if (!form.consent) next.consent = "Please confirm the details and give consent to submit.";
    }
    return next;
  }

  function pickCourse(courseId: string) {
    const matched = courseOptions.find((c) => c.id === courseId);
    setForm((f) => ({
      ...f,
      courseInterest: courseId,
      batchType: f.batchType || matched?.type || f.batchType,
    }));
    setErrors((e) => (e.courseInterest ? { ...e, courseInterest: undefined } : e));
  }

  function handleNext() {
    const stepErrors = validateStep(step);
    if (Object.values(stepErrors).some(Boolean)) {
      showErrors(stepErrors);
      return;
    }
    setErrors({});
    setStep((s) => s + 1);
  }

  function setDaysPerWeek(count: number) {
    setForm((f) => {
      const days = f.preferredDays.slice(0, count);
      const dayTimes = Object.fromEntries(Object.entries(f.dayTimes).filter(([d]) => days.includes(d)));
      return { ...f, daysPerWeek: count, preferredDays: days, dayTimes };
    });
    setErrors((e) => (e.schedule ? { ...e, schedule: undefined } : e));
  }

  function toggleDay(day: string) {
    setForm((f) => {
      if (f.preferredDays.includes(day)) {
        const dayTimes = Object.fromEntries(Object.entries(f.dayTimes).filter(([d]) => d !== day));
        return { ...f, preferredDays: f.preferredDays.filter((d) => d !== day), dayTimes };
      }
      if (f.daysPerWeek !== null && f.preferredDays.length >= f.daysPerWeek) return f;
      return { ...f, preferredDays: [...f.preferredDays, day] };
    });
    setErrors((e) => (e.schedule ? { ...e, schedule: undefined } : e));
  }

  function setDayTime(day: string, slotIndex: number, time: string) {
    setForm((f) => {
      const slots = splitSlots(f.dayTimes[day]);
      slots[slotIndex] = time;
      const filled = Array.from({ length: Math.max(slots.length, slotIndex + 1) }, (_, i) => slots[i] ?? "");
      return { ...f, dayTimes: { ...f.dayTimes, [day]: filled.join(",") } };
    });
    setErrors((e) => (e.schedule ? { ...e, schedule: undefined } : e));
  }

  function setBatchType(type: "group" | "individual") {
    setForm((f) => {
      if (f.batchType === type) return f;
      const allowed = new Set(timeOptionsFor(type, familyZone).map((t) => t.value));
      const max = type === "group" ? GROUP_SLOTS_PER_DAY : 1;
      const dayTimes = Object.fromEntries(
        Object.entries(f.dayTimes)
          .map(([d, v]) => [d, splitSlots(v).filter((t) => allowed.has(t)).slice(0, max).join(",")] as const)
          .filter(([, v]) => v)
      );
      return { ...f, batchType: type, dayTimes };
    });
    setErrors((e) => (e.batchType || e.schedule ? { ...e, batchType: undefined, schedule: undefined } : e));
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    for (const target of [0, 1, 2]) {
      const stepErrors = validateStep(target);
      if (Object.values(stepErrors).some(Boolean)) {
        setStep(target);
        showErrors(stepErrors);
        return;
      }
    }

    if (submitting) return;
    setSubmitting(true);
    setError(null);
    const orderedDays = SCHEDULE_DAYS.filter((d) => form.preferredDays.includes(d));
    const earliest = orderedDays.flatMap((d) => splitSlots(form.dayTimes[d])).sort()[0] ?? "";
    // The admission screens only recognise a course by its id, so a website programme goes in the notes too.
    const notes = useWebsiteCourses ? [`Course asked for: ${form.courseInterest}`, form.notes.trim()].filter(Boolean).join("\n") : form.notes;
    submitPublicEnrollmentForm(
      { ...form, notes, preferredDays: orderedDays, preferredTime: timeBucket(earliest), timeZoneId: familyZone },
      {
        guardianName: form.guardianName,
        guardianEmail: form.guardianEmail.trim() || undefined,
        guardianPhone: form.guardianPhone.trim() || undefined,
      },
      formId
    )
      .then(() => {
        setSubmitted(true);
        toast({ variant: "success", title: "Enrollment submitted" });
      })
      .catch((err: Error) => {
        const message = userMessage(err, "Could not submit the form. Please try again.");
        setError(message);
        toast({ variant: "error", title: "Couldn't submit enrollment", description: message });
      })
      .finally(() => setSubmitting(false));
  }

  const displayFirstName = form.childName.trim().split(" ")[0] || "Your child";

  if (submitted) {
    return (
      <div className="theme-light-scope min-h-screen bg-background [color-scheme:light]">
      <div className="mx-auto max-w-lg px-4 py-10">
        <Card className="p-6 text-center sm:p-8">
          <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-success/15 text-success">
            <CheckCircle2 className="h-7 w-7" />
          </span>
          <h2 className="text-lg font-bold text-foreground">{displayFirstName}'s enrollment has been sent!</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Our admission team will review it and reach out with next steps.
          </p>
          <Button className="mt-6 !bg-brand-primary !text-white hover:!bg-brand-yellow hover:!text-brand-primary" onClick={() => navigate("/")}>
            Back to Home
          </Button>
        </Card>
      </div>
      </div>
    );
  }

  return (
    <div className="theme-light-scope min-h-screen bg-background [color-scheme:light]">
    <div className="mx-auto max-w-2xl px-4 py-10">
      <PageHeader
        eyebrow="Enrollment"
        title={formId ? `Update ${displayFirstName}'s Enrollment` : "Enrol a New Student"}
        description={
          formId
            ? "Correct what's needed, confirm your consent and send it again."
            : "A few quick details so our admission team can review and set up classes."
        }
      />

      <Card className="mt-4">
        <CardHeader className="gap-3">
          <p aria-live="polite" className="sr-only">
            Step {step + 1} of {STEPS.length}: {STEPS[step]}
          </p>
          <ol className="flex">
            {STEPS.map((label, i) => {
              const isCompleted = i < step;
              const isCurrent = i === step;
              return (
                <li key={label} className="relative flex-1 text-center">
                  {i > 0 && (
                    <div className={cn("absolute left-0 right-1/2 top-4 h-0.5", i - 1 < step ? "bg-brand-primary" : "bg-border")} />
                  )}
                  {i < STEPS.length - 1 && (
                    <div className={cn("absolute left-1/2 right-0 top-4 h-0.5", i < step ? "bg-brand-primary" : "bg-border")} />
                  )}
                  <span
                    aria-current={isCurrent ? "step" : undefined}
                    className={cn(
                      "relative z-10 mx-auto flex h-8 w-8 items-center justify-center rounded-full border-2 bg-card text-xs font-bold transition-colors",
                      isCompleted
                        ? "border-brand-primary bg-brand-primary text-white"
                        : isCurrent
                          ? "border-brand-primary text-brand-primary"
                          : "border-border text-muted-foreground"
                    )}
                  >
                    {isCompleted ? <Check className="h-4 w-4" /> : i + 1}
                  </span>
                  <span
                    className={cn(
                      "mx-auto mt-1.5 block max-w-[6.5rem] text-[11px] font-semibold leading-tight",
                      isCurrent ? "text-foreground" : "text-muted-foreground"
                    )}
                  >
                    {label}
                  </span>
                </li>
              );
            })}
          </ol>
        </CardHeader>
        <CardContent>
          <form ref={formRef} noValidate onSubmit={handleSubmit} className="flex flex-col gap-5">
            {step === 0 && (
              <div className="flex flex-col gap-4">
                <Field label="Student's full name" htmlFor="childName" required error={errors.childName}>
                  <Input
                    id="childName"
                    maxLength={150}
                    required
                    value={form.childName}
                    onChange={(e) => update("childName", e.target.value)}
                    placeholder="e.g. Aarav Kapoor"
                  />
                </Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Date of birth" htmlFor="dob" required error={errors.dob}>
                    <Input id="dob" type="date" required value={form.dob} onChange={(e) => update("dob", e.target.value)} />
                  </Field>
                  <Field label="Gender" htmlFor="gender" required error={errors.gender}>
                    <Select required value={form.gender} onValueChange={(v) => update("gender", v)}>
                      <SelectTrigger id="gender">
                        <SelectValue placeholder="Select gender" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="female">Female</SelectItem>
                        <SelectItem value="male">Male</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Grade / class" htmlFor="grade" required error={errors.grade}>
                    <Input
                      id="grade"
                      required
                      value={form.grade}
                      onChange={(e) => update("grade", e.target.value)}
                      placeholder="e.g. Pre-K, Grade 2"
                    />
                  </Field>
                  <Field label="Current school" htmlFor="schoolName" required error={errors.schoolName}>
                    <Input
                      id="schoolName"
                      required
                      value={form.schoolName}
                      onChange={(e) => update("schoolName", e.target.value)}
                      placeholder="e.g. Green Valley School"
                    />
                  </Field>
                </div>
                <Field label="Prior experience in this subject" htmlFor="priorExperience">
                  <Select value={form.priorExperience} onValueChange={(v) => update("priorExperience", v)}>
                    <SelectTrigger id="priorExperience">
                      <SelectValue placeholder="Select level (optional)" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Complete beginner</SelectItem>
                      <SelectItem value="some">Some exposure</SelectItem>
                      <SelectItem value="confident">Confident / advanced</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              </div>
            )}

            {step === 1 && (
              <div className="flex flex-col gap-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Parent / guardian name" htmlFor="guardianName" required error={errors.guardianName}>
                    <Input
                      id="guardianName"
                      autoComplete="name"
                      required
                      value={form.guardianName}
                      onChange={(e) => update("guardianName", e.target.value)}
                      placeholder="e.g. Priya Kapoor"
                    />
                  </Field>
                  <Field label="Relationship to student" htmlFor="relationship" required error={errors.relationship}>
                    <Select required value={form.relationship} onValueChange={(v) => update("relationship", v)}>
                      <SelectTrigger id="relationship">
                        <SelectValue placeholder="Select relationship" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="mother">Mother</SelectItem>
                        <SelectItem value="father">Father</SelectItem>
                        <SelectItem value="guardian">Guardian</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Contact number" htmlFor="guardianPhone" error={errors.guardianPhone}>
                    <Input
                      id="guardianPhone"
                      type="tel"
                      autoComplete="tel"
                      value={form.guardianPhone}
                      onChange={(e) => update("guardianPhone", e.target.value)}
                      placeholder="+91 98765 43210"
                    />
                  </Field>
                  <Field label="Email" htmlFor="guardianEmail" error={errors.guardianEmail}>
                    <Input
                      id="guardianEmail"
                      autoComplete="email"
                      type="email"
                      value={form.guardianEmail}
                      onChange={(e) => update("guardianEmail", e.target.value)}
                      placeholder="you@email.com"
                    />
                  </Field>
                </div>
                {errors.guardianContact && (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {errors.guardianContact}
                  </p>
                )}
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Emergency contact name" htmlFor="emergencyContactName" required error={errors.emergencyContactName}>
                    <Input
                      id="emergencyContactName"
                      required
                      value={form.emergencyContactName}
                      onChange={(e) => update("emergencyContactName", e.target.value)}
                      placeholder="Another guardian / relative"
                    />
                  </Field>
                  <Field label="Emergency contact number" htmlFor="emergencyContactPhone" required error={errors.emergencyContactPhone}>
                    <Input
                      id="emergencyContactPhone"
                      type="tel"
                      required
                      value={form.emergencyContactPhone}
                      onChange={(e) => update("emergencyContactPhone", e.target.value)}
                      placeholder="+91 98765 43210"
                    />
                  </Field>
                </div>
                <Field label="Home address (optional)" htmlFor="address" error={errors.address}>
                  <Textarea
                    id="address"
                    value={form.address}
                    onChange={(e) => update("address", e.target.value)}
                    placeholder="Street, city, state, PIN"
                  />
                </Field>
              </div>
            )}

            {step === 2 && (
              <div className="flex flex-col gap-4">
                <Field label="Course of interest" htmlFor="courseInterest" required error={errors.courseInterest}>
                  <Select required value={form.courseInterest} onValueChange={pickCourse}>
                    <SelectTrigger id="courseInterest">
                      <SelectValue placeholder="Select a course" />
                    </SelectTrigger>
                    <SelectContent>
                      {courseOptions.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>

                <fieldset className="flex flex-col gap-1.5">
                  <legend className="mb-1.5 text-sm font-medium leading-none text-foreground/90">
                    Batch type<span className="ml-0.5 text-destructive">*</span>
                  </legend>
                  <div className="flex flex-wrap gap-1.5">
                    <Button
                      type="button"
                      variant="pill"
                      size="pill"
                      aria-pressed={form.batchType === "group"}
                      onClick={() => setBatchType("group")}
                    >
                      Group
                    </Button>
                    <Button
                      type="button"
                      variant="pill"
                      size="pill"
                      aria-pressed={form.batchType === "individual"}
                      onClick={() => setBatchType("individual")}
                    >
                      Personal
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Group learns alongside other students; Personal is one-on-one with the teacher.
                  </p>
                  {errors.batchType && (
                    <p role="alert" className="text-xs font-medium text-destructive">
                      {errors.batchType}
                    </p>
                  )}
                </fieldset>

                <fieldset className="flex flex-col gap-3 rounded-xl border border-border p-4">
                  <legend className="px-1 text-sm font-semibold text-foreground">Schedule preference</legend>
                  <p className="text-xs text-muted-foreground">
                    Tell us when you'd like classes so our team can find a teacher and set up the schedule without calling you.
                  </p>

                  <div className="flex flex-col gap-1.5">
                    <span className="text-sm font-medium leading-none text-foreground/90">
                      How many days per week? <span className="text-destructive">*</span>
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {DAYS_PER_WEEK_OPTIONS.map((n) => (
                        <Button
                          key={n}
                          type="button"
                          variant="pill"
                          size="pill"
                          aria-pressed={form.daysPerWeek === n}
                          onClick={() => setDaysPerWeek(n)}
                        >
                          {n} day{n === 1 ? "" : "s"}
                        </Button>
                      ))}
                    </div>
                  </div>

                  {form.daysPerWeek !== null && (
                    <div className="flex flex-col gap-1.5">
                      <span className="text-sm font-medium leading-none text-foreground/90">
                        Preferred days ({form.preferredDays.length} of {form.daysPerWeek} chosen)
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {SCHEDULE_DAYS.map((d) => (
                          <Button
                            key={d}
                            type="button"
                            variant="pill"
                            size="pill"
                            aria-pressed={form.preferredDays.includes(d)}
                            disabled={!form.preferredDays.includes(d) && form.preferredDays.length >= form.daysPerWeek!}
                            onClick={() => toggleDay(d)}
                          >
                            {d}
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}

                  {form.preferredDays.length > 0 && (
                    <div className="flex flex-col gap-2">
                      <span className="text-sm font-medium leading-none text-foreground/90">
                        {slotsPerDay > 1 ? `${slotsPerDay} preferred time slots for each day` : "Preferred time for each day"}
                      </span>
                      {!isAcademyClock(familyZone) && (
                        <span className="text-xs text-muted-foreground">
                          Times are in your local time ({zoneCity(familyZone)}). Classes run {classHoursLabel(form.batchType, "Asia/Kolkata")} India time, which is{" "}
                          {classHoursLabel(form.batchType, familyZone)} for you.
                        </span>
                      )}
                      {SCHEDULE_DAYS.filter((d) => form.preferredDays.includes(d)).map((d) => (
                        <div key={d} className="flex flex-wrap items-center gap-3">
                          <span className="w-12 text-sm font-semibold text-foreground">{d}</span>
                          {Array.from({ length: slotsPerDay }, (_, i) => (
                            <Select key={i} value={splitSlots(form.dayTimes[d])[i] ?? ""} onValueChange={(v) => setDayTime(d, i, v)}>
                              <SelectTrigger
                                aria-label={slotsPerDay > 1 ? `${i === 0 ? "First" : "Second"} preferred time on ${d}` : `Preferred time on ${d}`}
                                className="max-w-[200px]"
                              >
                                <SelectValue placeholder={slotsPerDay > 1 ? `${i === 0 ? "1st" : "2nd"} choice` : "Select time"} />
                              </SelectTrigger>
                              <SelectContent>
                                {timeOptionsFor(form.batchType, familyZone).map((t) => (
                                  <SelectItem key={t.value} value={t.value} disabled={splitSlots(form.dayTimes[d]).some((s, j) => j !== i && s === t.value)}>
                                    {t.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          ))}
                        </div>
                      ))}
                    </div>
                  )}

                  {errors.schedule && (
                    <p role="alert" className="text-xs font-medium text-destructive">
                      {errors.schedule}
                    </p>
                  )}
                </fieldset>

                <Field label="Preferred start date" htmlFor="startDate" required error={errors.startDate}>
                  <Input
                    id="startDate"
                    type="date"
                    required
                    min={todayLocal()}
                    value={form.startDate}
                    onChange={(e) => update("startDate", e.target.value)}
                  />
                </Field>

                <Field label="Allergies or medical notes (optional)" htmlFor="allergies">
                  <Textarea
                    id="allergies"
                    value={form.allergies}
                    onChange={(e) => update("allergies", e.target.value)}
                    placeholder="e.g. None, or specify allergies"
                  />
                </Field>
                <Field label="Anything else we should know? (optional)" htmlFor="notes">
                  <Textarea
                    id="notes"
                    value={form.notes}
                    onChange={(e) => update("notes", e.target.value)}
                    placeholder="Learning style, prior experience, goals…"
                  />
                </Field>

                <label
                  className={cn(
                    "flex items-start gap-3 rounded-lg border bg-muted/30 p-3",
                    errors.consent ? "border-destructive" : "border-border"
                  )}
                >
                  <Checkbox
                    id="consent"
                    checked={form.consent}
                    onCheckedChange={(v) => update("consent", v === true)}
                    className="mt-0.5"
                  />
                  <span className="text-sm text-muted-foreground">
                    I confirm the details above are correct, and I consent to my child attending online classes that may be
                    recorded for learning and quality purposes, per {brand.name}'s terms.
                  </span>
                </label>
                {errors.consent && <p role="alert" className="text-xs font-medium text-destructive">{errors.consent}</p>}
              </div>
            )}

            {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}

            <div className="mt-2 flex items-center justify-between gap-3">
              <Button type="button" variant="outline" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>
                <ArrowLeft className="h-4 w-4" /> Back
              </Button>
              {step < STEPS.length - 1 ? (
                <Button type="button" onClick={handleNext} className="!bg-brand-primary !text-white hover:!bg-brand-yellow hover:!text-brand-primary">
                  Next <ArrowRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button
                  type="submit"
                  disabled={submitting}
                  className="!bg-brand-primary !text-white hover:!bg-brand-yellow hover:!text-brand-primary"
                >
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                  {submitting ? "Submitting…" : (<><span className="sm:hidden">Submit</span><span className="hidden sm:inline">{formId ? "Resubmit Enrollment" : "Submit Enrollment"}</span></>)}
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
    </div>
  );
}

function Field({
  label,
  htmlFor,
  required,
  error,
  children,
}: {
  label: string;
  htmlFor: string;
  required?: boolean;
  error?: string;
  children: ReactNode;
}) {
  const errorId = `${htmlFor}-error`;
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={htmlFor} className={cn("leading-snug", error && "text-destructive")}>
        {label}
        {required && <span className="ml-0.5 text-destructive">*</span>}
      </Label>
      {isValidElement<{ "aria-describedby"?: string; "aria-invalid"?: boolean }>(children)
        ? cloneElement(children, {
            "aria-describedby": error ? errorId : undefined,
            "aria-invalid": !!error,
          })
        : children}
      {error && (
        <p id={errorId} role="alert" className="text-xs font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
