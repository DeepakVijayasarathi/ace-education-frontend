/** The website's inner pages: Courses, Gallery, About, Contact, Enroll, Terms and Privacy. */
import { useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { apiEnabled } from "@/lib/api";
import { submitPublicLead } from "@/api/leads";
import { attribution } from "./attribution";
import { PRIVACY, PROGRAMS, TERMS, type PolicySection } from "./content";
import { FOUNDERS, HEADING, INTRO, Mark, PointList, SiteLayout, STATS, Testimonials, YELLOW_BUTTON } from "./site";

const WHATSAPP = "919823489777";
const EMAIL = "info@aceeducations.com";
const WAVES = "bg-[url('/landing/waves.webp')] bg-cover bg-bottom";
const LEAD = "mt-5 text-sm leading-relaxed text-brand-ink/70";

function Hero({ title, text, image, alt }: { title: ReactNode; text: string; image: string; alt: string }) {
  return (
    <section className={WAVES}>
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-8 px-6 pb-20 pt-10 lg:grid-cols-2">
        <div>
          <h1 className="text-4xl leading-tight sm:text-5xl">{title}</h1>
          <p className={cn(LEAD, "max-w-lg")}>{text}</p>
          <Link to="/enroll" className={cn(YELLOW_BUTTON, "mt-6")}>
            Join Program
          </Link>
        </div>
        <img src={image} alt={alt} className="mx-auto h-auto w-full max-w-lg" />
      </div>
    </section>
  );
}

const WHY = ["Certified Trainers", "Proven Phonics Method", "Small Batch Learning", "Playful & Engaging Classes", "Visible Student Progress", "Trusted by 1000+ Parents"];

export function Courses() {
  return (
    <SiteLayout>
      <Hero
        title={
          <>
            <Mark>Programs designed</Mark> to make learning fun, structured, and meaningful.
          </>
        }
        text={INTRO}
        image="/landing/programs-hero.webp"
        alt="A child learning with a teacher"
      />

      {PROGRAMS.map((program, i) => (
        <section key={program.id} id={program.id} className={cn("scroll-mt-20 py-14", i % 2 === 0 && "bg-brand-cream")}>
          <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-8 px-6 lg:grid-cols-2">
            <img
              src={program.image}
              alt=""
              width={718}
              height={618}
              loading="lazy"
              className={cn("mx-auto h-auto w-full max-w-md", i % 2 === 1 && "lg:order-2")}
            />
            <div>
              <h2 className="text-3xl leading-tight sm:text-4xl">
                <Mark>{program.title}</Mark>
              </h2>
              <p className={LEAD}>{program.text}</p>
              <p className="mt-4 inline-block rounded-2xl bg-brand-yellow px-5 py-2 text-sm font-medium text-brand-primary">{program.outcome}</p>
              <PointList points={program.points} />
              <Link to="/contact" className={cn(YELLOW_BUTTON, "mt-7")} aria-label={`Contact us about ${program.title}`}>
                Contact Us
              </Link>
            </div>
          </div>
        </section>
      ))}

      <section className="mx-auto max-w-6xl px-6 py-16 text-center">
        <h2 className={HEADING}>
          Why We’re the <Mark>First Choice</Mark> for Early Learners!
        </h2>
        <p className={cn(LEAD, "mx-auto max-w-2xl")}>{INTRO}</p>
        <ul className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-3">
          {WHY.map((label, i) => (
            <li key={label} className="flex flex-col items-center gap-3 rounded-xl bg-white p-5 text-sm font-medium shadow-card">
              <img src={`/landing/why-${i + 1}.webp`} alt="" width={64} height={64} loading="lazy" />
              {label}
            </li>
          ))}
        </ul>
      </section>
    </SiteLayout>
  );
}

const PHOTOS = Array.from({ length: 27 }, (_, i) => `/landing/gallery/${String(i + 1).padStart(2, "0")}.webp`);

export function Gallery() {
  const [open, setOpen] = useState<number | null>(null);

  return (
    <SiteLayout>
      <section className="mx-auto max-w-6xl px-4 py-12 text-center sm:px-6">
        <h1 className={HEADING}>
          Our <Mark>Gallery</Mark>
        </h1>
        <div className="mt-10 columns-2 gap-3 md:columns-3 lg:columns-4">
          {PHOTOS.map((photo, i) => (
            <button
              key={photo}
              type="button"
              onClick={() => setOpen(i)}
              className="mb-3 block w-full break-inside-avoid overflow-hidden rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
              aria-label={`Open photo ${i + 1} of ${PHOTOS.length}`}
            >
              <img src={photo} alt="" loading="lazy" className="w-full transition-transform hover:scale-105" />
            </button>
          ))}
        </div>
      </section>

      <Dialog open={open !== null} onOpenChange={(next) => !next && setOpen(null)}>
        <DialogContent className="w-[calc(100vw-1rem)] max-w-3xl p-3">
          <DialogTitle className="text-sm">
            Photo {(open ?? 0) + 1} of {PHOTOS.length}
          </DialogTitle>
          {open !== null && <img src={PHOTOS[open]} alt={`ACE Education (I) activity ${open + 1}`} className="mx-auto max-h-[70dvh] w-auto max-w-full rounded-lg" />}
          <div className="flex justify-between">
            <button type="button" className={cn(YELLOW_BUTTON, "py-2")} onClick={() => setOpen((i) => ((i ?? 0) + PHOTOS.length - 1) % PHOTOS.length)}>
              Previous
            </button>
            <button type="button" className={cn(YELLOW_BUTTON, "py-2")} onClick={() => setOpen((i) => ((i ?? 0) + 1) % PHOTOS.length)}>
              Next
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </SiteLayout>
  );
}

const METHOD = ["Play-Based Learning", "Certified & Structured Curriculum", "Progress You Can See", "Small Group Attention", "Practical & Interactive Sessions", "Supportive & Fun Environment"];

export function About() {
  return (
    <SiteLayout>
      <Hero
        title={
          <>
            Making <Mark>Phonics and Grammar</Mark> a joyful journey.
          </>
        }
        text="Through playful lessons and personal attention, we help children fall in love with learning one sound, one word, one smile at a time."
        image="/landing/about-hero.webp"
        alt="Children enjoying a lesson"
      />

      <section className="bg-brand-primary py-10 text-white">
        <dl className="mx-auto grid max-w-5xl grid-cols-2 gap-y-8 px-6 text-center md:grid-cols-4 md:divide-x md:divide-white/30">
          {STATS.map((stat) => (
            <div key={stat.label} className="flex flex-col-reverse">
              <dt className="mt-1 text-sm">{stat.label}</dt>
              <dd className="text-3xl font-semibold sm:text-4xl">{stat.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-6 py-16 lg:grid-cols-[1fr_2fr]">
        <img src="/landing/about-mission.webp" alt="" loading="lazy" className="mx-auto w-full max-w-xs" />
        <p className="text-center text-lg leading-relaxed text-brand-ink/80 lg:text-left">
          To empower children with strong reading, writing, and communication skills through fun, structured, and research-based learning
          methods. We aim to make phonics and grammar, engaging, and effective for every learner helping them build confidence from their very
          first word.
        </p>
      </section>

      <section className="bg-brand-cream px-6 py-16">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className={HEADING}>
            Making Every great learner’s journey <Mark>passionate teacher.</Mark>
          </h2>
          <p className={LEAD}>
            ACE Education (I) was founded in 2010 by Bhavika Manghwani and Vinita Moolrajani with a simple belief—every child deserves to read with
            ease and confidence. What began as small phonics classes with 20–30 students across Mumbai, Jaipur, and Indore soon grew through a
            commitment to quality teaching, personal attention, and consistent results. Today, ACE Education (I) reaches students in 70+ countries
            worldwide.
          </p>
          <p className={LEAD}>
            Over the years, our focus has expanded beyond phonics, grammar, and public speaking. We work towards building confident
            communicators, strong learners, and well-rounded individuals.
          </p>
          <p className={LEAD}>
            Today, ACE Education (I) is a global learning community of 14,000+ students. Yet, our core philosophy remains unchanged—every child
            matters, every class adds value, and every milestone counts.
          </p>
          <Link to="/enroll" className={cn(YELLOW_BUTTON, "mt-7")}>
            Join Program
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-6 py-16 text-center">
        <h2 className={HEADING}>
          Meet Our <Mark>Founders !</Mark>
        </h2>
        <div className="mt-10 grid grid-cols-1 gap-10 md:grid-cols-2">
          {FOUNDERS.map((founder) => (
            <article key={founder.name}>
              <img src={founder.image} alt={founder.name} loading="lazy" className="mx-auto h-auto w-full max-w-md rounded-2xl" />
              <h3 className="mt-5 text-2xl text-brand-primary">{founder.name}</h3>
              <p className="mt-4 text-[15px] leading-relaxed text-brand-ink/75">“{founder.quote}”</p>
            </article>
          ))}
        </div>
      </section>

      <section className="bg-brand-cream py-16">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-6 lg:grid-cols-2">
          <div>
            <h2 className={HEADING}>
              How We Make <Mark>Learning Happen ?</Mark>
            </h2>
            <p className={LEAD}>
              At ACE Education (I), we believe learning should be joyful, meaningful, and structured. Our teaching approach blends play-based
              learning with a certified phonics and grammar curriculum, ensuring that children don’t just memorize they truly understand. Each
              session is designed with songs, stories, games, and hands on practice, making every concept interactive and engaging.
            </p>
            <PointList points={METHOD} />
            <Link to="/contact" className={cn(YELLOW_BUTTON, "mt-7")}>
              Contact Us
            </Link>
          </div>
          <img src="/landing/about-method.webp" alt="" loading="lazy" className="mx-auto h-auto w-full max-w-lg" />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-16 text-center">
        <h2 className={HEADING}>
          What <Mark>Parents Say ?</Mark>
        </h2>
        <p className={cn(LEAD, "mx-auto max-w-2xl")}>{INTRO}</p>
        <Testimonials />
      </section>
    </SiteLayout>
  );
}

interface Field {
  name: string;
  label: string;
  type?: string;
  required?: boolean;
  placeholder?: string;
  autoComplete?: string;
  min?: number;
  max?: number;
}

const INPUT = "h-11 w-full min-w-0 rounded-lg border border-brand-ink/20 bg-white px-3 text-base focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20";

/**
 * The website's forms post to WordPress, which this app cannot use. The details are
 * handed to the visitor's own WhatsApp or email app, so nothing is silently lost.
 */
function LeadForm({ subject, fields, message, submitLabel }: { subject: string; fields: Field[]; message?: boolean; submitLabel: string }) {
  const [sent, setSent] = useState(false);

  function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const lines = [...fields, ...(message ? [{ name: "message", label: "Message" }] : [])]
      .map((f) => [f.label, String(data.get(f.name) ?? "").trim()])
      .filter(([, value]) => value)
      .map(([label, value]) => `${label}: ${value}`);
    const text = [subject, ...lines].join("\n");
    const value = (name: string) => String(data.get(name) ?? "").trim() || undefined;
    // Saved for follow-up. Not awaited: WhatsApp must open straight from the click or it is blocked.
    if (apiEnabled()) {
      submitPublicLead({
        name: [value("name"), value("first"), value("last")].filter(Boolean).join(" ") || "Website visitor",
        phone: value("phone"),
        email: value("email"),
        childAge: value("age"),
        city: value("city"),
        country: value("country"),
        message: value("message"),
        interest: value("program") ?? value("course"),
        website: value("website"),
        ...attribution(),
      }).catch(() => {
        /* the visitor's own WhatsApp or email message still reaches the team */
      });
    }
    const byEmail = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "email";
    if (byEmail) window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
    else window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
    setSent(true);
  }

  return (
    <form onSubmit={send} className="rounded-2xl bg-white p-5 text-left shadow-card sm:p-7">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {fields.map((f) => (
          <label key={f.name} className="flex min-w-0 flex-col gap-1 text-sm font-medium">
            {f.label}
            {f.required ? " *" : ""}
            <input
              name={f.name}
              type={f.type ?? "text"}
              required={f.required}
              min={f.min}
              max={f.max}
              placeholder={f.placeholder}
              autoComplete={f.autoComplete}
              className={INPUT}
            />
          </label>
        ))}
        {message && (
          <label className="flex flex-col gap-1 text-sm font-medium sm:col-span-2">
            Message
            <textarea name="message" maxLength={180} rows={4} placeholder="How can we help your child? (up to 180 characters)" className={cn(INPUT, "h-auto py-2")} />
          </label>
        )}
      </div>
      {/* Honeypot: people never see it, bots fill it in. */}
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        <button type="submit" value="whatsapp" className={cn(YELLOW_BUTTON, "gap-2")}>
          <MessageCircle className="h-4 w-4" /> {submitLabel} on WhatsApp
        </button>
        <button type="submit" value="email" className={cn(YELLOW_BUTTON, "gap-2 bg-brand-cream")}>
          <Mail className="h-4 w-4" /> Send by email
        </button>
      </div>
      <p className="mt-3 text-xs text-brand-ink/75" aria-live="polite">
        {sent
          ? "Your message is ready in WhatsApp or your email app. Press send there to reach us."
          : "We save your details to follow up, and open them in WhatsApp or your email app."}
      </p>
    </form>
  );
}

export function Contact() {
  const details = [
    { icon: MapPin, label: "Address", value: "G-1 20 Shub Appartment, Saket Near Saket Garden, Indore 452018" },
    { icon: Phone, label: "Phone", value: "+91 9823489777, +91 97991 00002" },
    { icon: Mail, label: "Email", value: "Info@aceeducations.com" },
  ];

  return (
    <SiteLayout>
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <h1 className={cn(HEADING, "text-center")}>
          Contact <Mark>Us</Mark>
        </h1>
        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_1.5fr]">
          <ul className="space-y-4">
            {details.map((d) => (
              <li key={d.label} className="flex gap-4 rounded-2xl bg-brand-cream p-5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-primary text-white">
                  <d.icon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <h2 className="font-semibold text-brand-primary">{d.label}</h2>
                  <p className="mt-1 text-sm">{d.value}</p>
                </div>
              </li>
            ))}
          </ul>
          <LeadForm
            subject="Enquiry from the ACE Education (I) website"
            submitLabel="Send"
            message
            fields={[
              { name: "first", label: "First Name", placeholder: "Enter your first name", autoComplete: "given-name" },
              { name: "last", label: "Last Name", placeholder: "Enter your last name", autoComplete: "family-name" },
              { name: "phone", label: "Phone Number", type: "tel", autoComplete: "tel", placeholder: "+91 98765 43210" },
              { name: "email", label: "Email Address", type: "email", required: true, autoComplete: "email", placeholder: "you@example.com" },
              { name: "city", label: "City", required: true, autoComplete: "address-level2", placeholder: "Enter your city" },
              { name: "age", label: "Age of Student", type: "number", min: 1, max: 99, required: true, placeholder: "e.g. 6" },
              { name: "country", label: "Country", required: true, autoComplete: "country-name", placeholder: "Enter your country" },
            ]}
          />
        </div>
        <iframe
          title="Map showing Indore"
          src="https://maps.google.com/maps?q=Indore&t=m&z=17&output=embed&iwloc=near"
          loading="lazy"
          className="mt-8 h-72 w-full rounded-2xl border-0 sm:h-96"
        />
      </section>
    </SiteLayout>
  );
}

export function Enroll() {
  return (
    <SiteLayout>
      <section className={WAVES}>
        <div className="mx-auto max-w-2xl px-4 pb-24 pt-10 text-center sm:px-6">
          <p className="text-sm font-semibold text-brand-primary">🌍 Trusted by 15,000+ Parents Worldwide</p>
          <h1 className="mt-3 text-3xl leading-tight sm:text-4xl">
            Help Your Child <Mark>Read, Write &amp; Speak</Mark> with Confidence
          </h1>
          <p className={LEAD}>Leave your details and our team will get in touch to help your child get started with ACE.</p>
          <div className="mt-8">
            <LeadForm
              subject="Enrolment request for ACE Education (I)"
              submitLabel="Get Started"
              fields={[
                { name: "name", label: "Name", required: true, placeholder: "Your full name", autoComplete: "name" },
                { name: "phone", label: "Phone Number", type: "tel", required: true, placeholder: "+91 98765 43210", autoComplete: "tel" },
                { name: "email", label: "Email", type: "email", required: true, placeholder: "you@example.com", autoComplete: "email" },
              ]}
            />
          </div>
          <p className="mt-4 text-sm">
            🔒 Your details are safe with us.{" "}
            <Link to="/privacy-policy" className="font-semibold text-brand-primary underline">
              Privacy Policy
            </Link>
          </p>
          <p className="mt-2 text-sm">
            Already know your plan?{" "}
            <Link to="/store" className="font-semibold text-brand-primary underline">
              Browse courses and pay online
            </Link>
          </p>
          <p className="mt-2 text-sm">
            Ready to apply now?{" "}
            <Link to="/admission/apply" className="font-semibold text-brand-primary underline">
              Fill out the full enrollment form
            </Link>
          </p>
          <ul className="mt-6 flex flex-wrap justify-center gap-2 text-xs font-semibold text-brand-primary">
            {["Certified Trainers", "Live Online Classes", "Students in 70+ Countries"].map((item) => (
              <li key={item} className="rounded-full bg-white px-3 py-1.5 shadow-soft">
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </SiteLayout>
  );
}

function Policy({ title, sections }: { title: string; sections: PolicySection[] }) {
  return (
    <SiteLayout>
      <article className="mx-auto max-w-3xl px-6 py-12">
        <h1 className={HEADING}>
          <Mark>{title}</Mark>
        </h1>
        {sections.map((s) => (
          <section key={s.heading} className="mt-8">
            <h2 className="text-lg font-semibold text-brand-primary">{s.heading}</h2>
            {s.paragraphs.map((p) => (
              <p key={p} className="mt-2 text-sm leading-relaxed">
                {p}
              </p>
            ))}
            {s.items.length > 0 && (
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed">
                {s.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </article>
    </SiteLayout>
  );
}

export const TermsConditions = () => <Policy title="Terms and Conditions" sections={TERMS} />;
export const PrivacyPolicy = () => <Policy title="Privacy Policy" sections={PRIVACY} />;
