import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { Check, ChevronLeft, ChevronRight, Instagram, Mail, Menu, Navigation, Phone, Star } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useBrand } from "@/lib/branding";
import { useLightBrandScope } from "@/lib/theme";
import { cn } from "@/lib/utils";
import { PROGRAMS } from "./content";
import { rememberEntry } from "./attribution";
import { useSeo, type SeoMeta } from "./seo";

export const FONT = "'Poppins', system-ui, sans-serif";

export const YELLOW_BUTTON =
  "inline-flex items-center justify-center rounded-[10px] bg-brand-yellow px-8 py-3 text-[15px] font-semibold text-brand-primary transition-colors hover:bg-brand-primary hover:text-brand-yellow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2";

const NAV = [
  { label: "Home", to: "/" },
  { label: "Courses", to: "/courses" },
  { label: "Gallery", to: "/gallery" },
  { label: "About", to: "/about" },
  { label: "Blog", to: "/blog" },
  { label: "Contact", to: "/contact" },
];

export const STATS = [
  { value: "10+", label: "Total Courses" },
  { value: "14,000+", label: "Students" },
  { value: "70+", label: "Countries" },
  { value: "2010+", label: "Founded In" },
];

export const FOUNDERS = [
  {
    name: "Bhavika Manghwani",
    image: "/landing/founder-bhavika.webp",
    quote:
      "At ACE Education (I), my goal is to inspire students to learn with confidence and curiosity. We are committed to creating a supportive environment where every child can develop strong skills and achieve their full potential.",
  },
  {
    name: "Vinita Moolrajani",
    image: "/landing/founder-vinita.webp",
    quote:
      "I believe education should empower students not only academically but also personally. Through Ace Education, we aim to nurture creativity, communication, and lifelong learning in every student we teach.",
  },
];

const TESTIMONIALS = [
  {
    from: "Singapore (Phonics)",
    text: "Hi, this is Manasa from Singapore. My daughter was really struggling with reading when we moved here during her Upper Kindergarten year. After just five months with Ace Education, we saw a remarkable improvement in her reading and writing. The structured approach and personal attention really helped. We’ve continued with more programs since then.",
  },
  {
    from: "USA – Texas (Phonics)",
    text: "Hi, this is Sri from Texas, USA. Here, formal reading starts a little later, but we wanted our child to begin early. We found Ace Education on Instagram and enrolled in the phonics program. The progress has been amazing—he’s now confidently reading books on his own. We’re very happy with the results.",
  },
  {
    from: "Bangalore, India (Public Speaking)",
    text: "Hi, I’m Prakash from Bangalore. My son studies at Bishop’s School, and we’re extremely happy with his progress in public speaking. His confidence, voice modulation, and vocabulary have improved tremendously. He now speaks with clarity and confidence on stage.",
  },
  {
    from: "Dubai, UAE (Grammar)",
    text: "Hi, this is Rhea from Dubai. My daughter always found grammar confusing, but after joining Ace Education, her concepts became very clear. She now writes much better sentences and even enjoys her English assignments. The teaching method is very structured and easy for kids to grasp.",
  },
  {
    from: "London, UK (Creative Writing)",
    text: "Hello, I’m Anita from London. My son joined the creative writing program, and it has completely changed the way he expresses himself. His imagination has grown, and he now writes detailed and interesting stories. We’ve seen a big improvement in both creativity and structure.",
  },
  {
    from: "Mumbai, India (Junior Readers – Age 4)",
    text: "Hi, this is Neha from Mumbai. My 4-year-old joined the Junior Readers program, and I’m amazed at how she can now read small words and simple books. The program is very engaging for young children, and she actually looks forward to her classes.",
  },
  {
    from: "Sydney, Australia (Phonics + Reading)",
    text: "Hi, I’m Kavita from Sydney. My son struggled with blending sounds earlier, but after joining Ace Education, he picked it up very quickly. Within a few months, he was reading fluently. The teachers are very patient and encouraging.",
  },
  {
    from: "Toronto, Canada (Maths)",
    text: "Hi, this is Rahul from Toronto. We enrolled our child in the Maths program, and it has made a big difference in his confidence. Concepts are explained very clearly, and he now enjoys solving problems instead of avoiding them. It’s been a great experience.",
  },
  {
    from: "Delhi, India (Grammar + Writing)",
    text: "Hi, I’m Shweta from Delhi. My daughter joined for grammar, but the improvement we’ve seen in her overall writing is incredible. She now writes with much better clarity and fewer mistakes. The worksheets and practice sessions are very helpful.",
  },
  {
    from: "Indore (Public Speaking + Confidence)",
    text: "Hi, this is Arjun from Indore. My daughter was very shy and hesitant to speak, but after joining Ace Education’s public speaking program, her confidence has improved so much. She now participates actively in school and speaks without fear.",
  },
];

export const INTRO =
  "At ACE Education (I), every course is built with care combining certified phonics frameworks, interactive grammar lessons, and playful learning activities to help children grow with confidence.";

/** The website's heading accent: bold navy words over a hand-drawn yellow stroke. */
export function Mark({ children }: { children: ReactNode }) {
  return <span className="ace-hl font-semibold text-brand-primary">{children}</span>;
}

export const HEADING = "text-3xl leading-tight sm:text-5xl";

export function PointList({ points }: { points: string[] }) {
  return (
    <ul className="mt-6 grid grid-cols-1 gap-x-6 gap-y-2.5 sm:grid-cols-2">
      {points.map((point) => (
        <li key={point} className="flex items-center gap-2.5 text-sm font-medium text-brand-ink/80">
          <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-brand-yellow text-brand-primary">
            <Check className="h-3 w-3" strokeWidth={3} />
          </span>
          {point}
        </li>
      ))}
    </ul>
  );
}

export function Testimonials() {
  const [index, setIndex] = useState(0);
  // Moves on by itself every 5 seconds until someone touches it, hovers, or has asked for less motion.
  const [hovering, setHovering] = useState(false);
  const [touched, setTouched] = useState(false);
  const current = TESTIMONIALS[index];
  const show = (i: number) => {
    setTouched(true);
    setIndex((i + TESTIMONIALS.length) % TESTIMONIALS.length);
  };
  useEffect(() => {
    if (hovering || touched || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => !document.hidden && setIndex((i) => (i + 1) % TESTIMONIALS.length), 5000);
    return () => clearInterval(timer);
  }, [hovering, touched]);
  const arrow =
    "absolute top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-[#EDEDED]/90 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-yellow";

  return (
    <div
      className="relative mx-auto mt-1.5 max-w-[1200px] px-3 pt-2.5 text-center md:px-2.5"
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      onFocus={() => setTouched(true)}
    >
      <img src="/landing/quote.webp" alt="" width={65} height={54} className="absolute left-3 top-0 z-10 md:left-0" />
      <div className="relative flex min-h-[504px] items-center justify-center rounded-[18px] bg-brand-primary px-9 py-[35px] text-white md:min-h-[288px] md:px-[7.5%]">
        <button type="button" onClick={() => show(index - 1)} className={cn(arrow, "left-0.5 md:left-[18px]")} aria-label="Previous review">
          <ChevronLeft className="h-[34px] w-[34px]" strokeWidth={2.5} />
        </button>
        <figure aria-live={touched ? "polite" : "off"}>
          <div className="flex justify-center text-[#F0AD4E]" role="img" aria-label="5 out of 5 stars">
            {Array.from({ length: 5 }, (_, i) => (
              <Star key={i} className="h-[47px] w-[47px] fill-current" strokeWidth={2.5} />
            ))}
          </div>
          <blockquote className="mt-5 text-[19px] font-medium leading-[26px]">{current.text}</blockquote>
          <figcaption className="mt-5 text-[20px] font-medium leading-[26px]">{current.from}</figcaption>
        </figure>
        <button type="button" onClick={() => show(index + 1)} className={cn(arrow, "right-0.5 md:right-[18px]")} aria-label="Next review">
          <ChevronRight className="h-[34px] w-[34px]" strokeWidth={2.5} />
        </button>
      </div>
      <div className="flex justify-center">
        {TESTIMONIALS.map((t, i) => (
          <button key={t.from} type="button" onClick={() => show(i)} className="px-2.5 py-4" aria-label={`Show review ${i + 1}`} aria-current={i === index}>
            <span className={cn("block h-1.5 w-1.5 rounded-full", i === index ? "bg-black" : "bg-black/20")} />
          </button>
        ))}
      </div>
    </div>
  );
}

function ChatButton({ label, color, href }: { label: string; color: string; href: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label={label}
      title={label}
      className="block h-11 w-11 rounded-full sm:h-[54px] sm:w-[54px] shadow-[0_16px_24px_rgba(73,104,126,0.16)] transition-transform hover:scale-105"
    >
      <svg viewBox="0 0 39 39" aria-hidden="true">
        <circle cx="19.44" cy="19.44" r="19.44" fill={color} />
        <path d="M12.9821 10.1115C12.7029 10.7767 11.5862 11.442 10.7486 11.575C10.1902 11.7081 9.35269 11.8411 6.84003 10.7767C3.48981 9.44628 1.39593 6.25317 1.25634 6.12012C1.11674 5.85403 2.13001e-06 4.39053 2.13001e-06 2.92702C2.13001e-06 1.46351 0.83755 0.665231 1.11673 0.399139C1.39592 0.133046 1.8147 1.01506e-06 2.23348 1.01506e-06C2.37307 1.01506e-06 2.51267 1.01506e-06 2.65226 1.01506e-06C2.93144 1.01506e-06 3.21063 -2.02219e-06 3.35022 0.532183C3.62941 1.19741 4.32736 2.66092 4.32736 2.79397C4.46696 2.92702 4.46696 3.19311 4.32736 3.32616C4.18777 3.59225 4.18777 3.59224 3.90858 3.85834C3.76899 3.99138 3.6294 4.12443 3.48981 4.39052C3.35022 4.52357 3.21063 4.78966 3.35022 5.05576C3.48981 5.32185 4.18777 6.38622 5.16491 7.18449C6.42125 8.24886 7.39839 8.51496 7.81717 8.78105C8.09636 8.91409 8.37554 8.9141 8.65472 8.648C8.93391 8.38191 9.21309 7.98277 9.49228 7.58363C9.77146 7.31754 10.0507 7.1845 10.3298 7.31754C10.609 7.45059 12.2841 8.11582 12.5633 8.38191C12.8425 8.51496 13.1217 8.648 13.1217 8.78105C13.1217 8.78105 13.1217 9.44628 12.9821 10.1115Z" transform="translate(12.9597 12.9597)" fill="#FAFAFA" />
        <path d="M0.196998 23.295L0.131434 23.4862L0.323216 23.4223L5.52771 21.6875C7.4273 22.8471 9.47325 23.4274 11.6637 23.4274C18.134 23.4274 23.4274 18.134 23.4274 11.6637C23.4274 5.19344 18.134 -0.1 11.6637 -0.1C5.19344 -0.1 -0.1 5.19344 -0.1 11.6637C-0.1 13.9996 0.624492 16.3352 1.93021 18.2398L0.196998 23.295ZM5.87658 19.8847L5.84025 19.8665L5.80154 19.8788L2.78138 20.8398L3.73978 17.9646L3.75932 17.906L3.71562 17.8623L3.43104 17.5777C2.27704 15.8437 1.55796 13.8245 1.55796 11.6637C1.55796 6.03288 6.03288 1.55796 11.6637 1.55796C17.2945 1.55796 21.7695 6.03288 21.7695 11.6637C21.7695 17.2945 17.2945 21.7695 11.6637 21.7695C9.64222 21.7695 7.76778 21.1921 6.18227 20.039L6.17557 20.0342L6.16817 20.0305L5.87658 19.8847Z" transform="translate(7.7758 7.77582)" fill="#FAFAFA" />
      </svg>
    </a>
  );
}

/** Header, footer and WhatsApp buttons shared by every public website page. */
export function SiteLayout({ children, seo }: { children: ReactNode; seo?: SeoMeta }) {
  useLightBrandScope();
  const brand = useBrand();
  const { pathname, hash } = useLocation();
  const logo = brand.logoUrl ?? "/logo.png";
  const navLink =
    "whitespace-nowrap rounded px-[11px] py-1 font-[Outfit] text-[16px] font-medium leading-[26px] tracking-[0.7px] text-black hover:text-brand-primary xl:px-[15px]";
  const footTitle = "font-[Inter] text-[20px] font-semibold leading-[26px]";
  const footList = "mt-5 space-y-[5px] max-lg:space-y-0 max-lg:[&_a]:inline-block max-lg:[&_a]:py-1.5";
  const footIcon = "h-[19px] w-[19px] shrink-0 fill-current text-brand-primary";

  // A new page starts at the top; a #programme link lands on that programme.
  useEffect(rememberEntry, []);
  useSeo(pathname, seo);
  useEffect(() => {
    const target = hash ? document.getElementById(hash.slice(1)) : null;
    if (target) target.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash]);

  return (
    <div className="theme-light-scope min-h-screen break-words bg-brand-page text-brand-ink" style={{ fontFamily: FONT }}>
      <header className="sticky top-0 z-30 p-2.5">
        <div className="flex min-h-[59px] items-center justify-between gap-2 rounded-[73px] border border-[#FFD932] bg-brand-cream px-6 md:min-h-[68px] lg:pl-[42px] lg:pr-6">
          <Link to="/" aria-label={brand.name} className="shrink-0 lg:flex-1">
            <img src={logo} alt={brand.name} className="h-[57px] w-[57px] object-contain md:h-[max(46px,3.7vw)] md:w-[max(46px,3.7vw)]" />
          </Link>

          <nav className="hidden items-center lg:flex" aria-label="Main">
            {NAV.map((item) => {
              const active = pathname === item.to;
              const style = cn(navLink, active && "text-brand-primary");
              if (item.to !== "/courses") {
                return (
                  <Link key={item.to} to={item.to} aria-current={active ? "page" : undefined} className={style}>
                    {item.label}
                  </Link>
                );
              }
              return (
                <DropdownMenu key={item.to}>
                  <DropdownMenuTrigger className={cn(style, "flex items-center gap-2.5")}>
                    {item.label} <span className="border-x-[5px] border-t-[5px] border-x-transparent border-t-current" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="max-h-[70dvh] w-72 overflow-y-auto" style={{ fontFamily: FONT }}>
                    <DropdownMenuItem asChild>
                      <Link to="/courses" className="cursor-pointer font-semibold">
                        All Courses
                      </Link>
                    </DropdownMenuItem>
                    {PROGRAMS.map((program) => (
                      <DropdownMenuItem key={program.id} asChild>
                        <Link to={`/courses#${program.id}`} className="cursor-pointer">
                          {program.title}
                        </Link>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              );
            })}
          </nav>

          <div className="flex items-center justify-end gap-1 sm:gap-3 lg:flex-1">
            <Link to="/login" className={navLink}>
              Sign In
            </Link>
            <Link to="/enroll" className={cn(YELLOW_BUTTON, "hidden whitespace-nowrap rounded-[29px] px-[25px] py-3.5 text-[18px] font-medium leading-[18px] md:inline-flex")}>
              Enroll Now
            </Link>
            <DropdownMenu>
              <DropdownMenuTrigger className="rounded-[3px] bg-brand-yellow p-2 text-brand-primary lg:hidden" aria-label="Open menu">
                <Menu className="h-6 w-6" strokeWidth={3} />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                {NAV.map((item) => (
                  <DropdownMenuItem key={item.to} asChild>
                    <Link to={item.to} className="cursor-pointer py-2.5">
                      {item.label}
                    </Link>
                  </DropdownMenuItem>
                ))}
                <DropdownMenuItem asChild className="md:hidden">
                  <Link to="/enroll" className="cursor-pointer py-2.5 font-semibold">
                    Enroll Now
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <main className="overflow-x-clip">{children}</main>

      {/* Footer */}
      <footer className="m-2.5 rounded-[15px] border border-[#FFD932] bg-brand-cream px-5 pb-7 pt-[37px] font-['Open_Sans'] text-[14px] font-medium leading-[23.1px] text-black md:m-[14px] md:px-[25px] md:pt-[53px] md:leading-[26.4px] lg:leading-[29.7px]">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-[1.3fr_1fr_1.2fr] lg:grid-cols-[319fr_179fr_207fr_177fr_319fr]">
          <div>
            <img src={logo} alt="" className="h-[138px] w-[138px] object-contain md:h-[134px] md:w-[134px] min-[1600px]:h-[187px] min-[1600px]:w-[187px]" />
            <p className="mt-5 font-[Inter] text-[14px] font-normal leading-[22px] tracking-[0.3px]">{INTRO}</p>
            <a
              href="https://www.instagram.com/ace_educationbhavikaandvinita/?hl=en"
              target="_blank"
              rel="noreferrer"
              className="mt-[34px] inline-flex rounded-[3px] bg-brand-primary p-2.5 text-white"
              aria-label="Instagram"
            >
              <Instagram className="h-4 w-4" />
            </a>
          </div>
          <div>
            <h2 className={footTitle}>Quick Links</h2>
            <ul className={footList}>
              <li>
                <Link to="/" className="hover:underline">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/courses" className="hover:underline">
                  Programs
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:underline">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:underline">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link to="/blog" className="hover:underline">
                  Blog
                </Link>
              </li>
              <li>
                <Link to="/portal-select" className="hover:underline">
                  Portals
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h2 className={footTitle}>Our Courses</h2>
            <ul className={footList}>
              {PROGRAMS.map((p) => (
                <li key={p.id}>
                  <Link to={`/courses#${p.id}`} className="hover:underline">
                    {p.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className={footTitle}>Policies</h2>
            <ul className={footList}>
              <li>
                <Link to="/terms-conditions" className="hover:underline">
                  Terms &amp; Condition
                </Link>
              </li>
              <li>
                <Link to="/privacy-policy" className="hover:underline">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/delete-account" className="hover:underline">
                  Delete Account
                </Link>
              </li>
            </ul>
          </div>
          <address className="not-italic">
            <h2 className={footTitle}>Contact Us</h2>
            <ul className={footList}>
              <li className="flex items-center gap-2.5">
                <Mail className={cn(footIcon, "stroke-brand-cream")} />
                <a href="mailto:info@aceeducations.com" className="break-all hover:underline">
                  Info@aceeducations.com
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className={footIcon} />
                <a href="tel:+919823489777" className="hover:underline">
                  +91 9823489777
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Navigation className={footIcon} />
                G-1 20 Shub Appartment, Saket Near Saket Garden, Indore 452018
              </li>
            </ul>
          </address>
        </div>
        <p className="mx-auto mt-[26px] flex min-h-[42px] w-full max-w-[500px] items-center justify-center rounded-[32px] bg-brand-yellow px-4 py-2 text-center font-[Inter] text-[17px] font-semibold leading-[22.1px] text-brand-primary">
          © {new Date().getFullYear()} {brand.name}. All Rights Reserved.
        </p>
      </footer>

      <div className="fixed bottom-4 right-2 sm:bottom-6 sm:right-[29px] z-40 flex flex-col gap-2">
        <ChatButton label="Chat on WhatsApp" color="#49E670" href="https://wa.me/919823489777" />
        <ChatButton label="Book a demo on WhatsApp" color="#1E88E5" href="https://wa.me/919823489777?text=Hi%2C%20I%20would%20like%20to%20book%20a%20demo%20class." />
      </div>
    </div>
  );
}
