/**
 * Public landing page. Mirrors the layout, copy, artwork and measured sizes of https://aceeducations.com/
 * (desktop from 1024px, tablet from 768px). Sizes in px and vw are theirs, so keep them when editing.
 */
import { Link } from "react-router-dom";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { PROGRAMS } from "./content";
import { FOUNDERS, INTRO, Mark, SiteLayout, STATS, Testimonials } from "./site";

const TITLE = "text-[40px] leading-[44px] md:text-[57px] md:leading-[67px]";
const LEAD = "text-[15px] font-medium leading-[26px] text-[#808080]";
const BODY = "text-[14px] leading-[23.1px] text-[#566476] md:text-[16px] md:leading-[26.4px] lg:text-[18px] lg:leading-[29.7px]";
const BUTTON =
  "inline-flex items-center justify-center rounded-[10px] bg-brand-yellow px-6 py-3 text-[15px] font-semibold leading-[15px] text-brand-primary transition-colors hover:bg-brand-primary hover:text-brand-yellow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2 md:px-7 md:py-3.5 lg:px-10 lg:py-[15px]";
const BIG_BUTTON = "text-[18px] leading-[18px]";

const COURSES = [
  {
    title: "Junior Readers Phonics",
    image: "/landing/course-junior.webp",
    description: "Fun, story-based sessions that help little learners recognize sounds, blend letters, and start reading simple words with confidence.",
  },
  {
    title: "Learn to Read & Write",
    image: "/landing/course-read-write.webp",
    description: "Structured phonics lessons that build fluency, spelling accuracy, and writing skills turning early readers into confident writers.",
  },
  {
    title: "Fun with Grammar",
    image: "/landing/course-grammar.webp",
    description: "Interactive grammar classes that simplify rules through games, visuals, and speaking exercises making language easy to love.",
  },
];

const ABOUT_POINTS = ["Experienced Educators", "Child-Centered Approach", "Structured Learning Path", "Trusted by Parents & Teachers"];

const WHY_POINTS = [
  "Certified Trainers",
  "Proven Phonics Method",
  "Small Batch Learning",
  "Playful & Engaging Classes",
  "Visible Student Progress",
  "Trusted by 1000+ Parents",
];

/** Ticked points: one list, or two columns read downwards on wide screens. */
function Points({ points, className }: { points: string[]; className: string }) {
  return (
    <ul className={cn("mt-[27px] grid grid-cols-1 lg:grid-flow-col lg:grid-cols-[calc(40%+20px)_1fr]", className)}>
      {points.map((point) => (
        <li key={point} className="flex items-center gap-2.5 text-[15px] font-medium leading-[23.1px] text-[#566476] md:leading-[26.4px] lg:leading-[29.7px]">
          <span className="flex h-[19px] w-[19px] shrink-0 items-center justify-center rounded-full bg-brand-yellow/70 text-brand-primary">
            <Check className="h-2.5 w-2.5" strokeWidth={4} />
          </span>
          {point}
        </li>
      ))}
    </ul>
  );
}

export default function MarketingHome() {
  return (
    <SiteLayout>
      {/* Hero */}
      <section className="bg-brand-page bg-[url('/landing/waves.webp')] bg-cover bg-left px-2 pb-[146px] pt-[44px] md:grid md:bg-center md:min-h-[697px] md:grid-cols-2 md:px-2.5 md:pb-5 md:pt-2.5 lg:min-h-[634px] min-[1600px]:min-h-[658px]">
        <div className="md:pl-1.5 md:pt-[34px] lg:pl-[2vw] lg:pt-[4.95vw]">
          <h1 className="text-[57px] leading-[67px]">
            Make <Mark>Reading &amp; Grammar</Mark> Exciting from the Start!
          </h1>
          <p className={cn(LEAD, "mt-[31px] max-w-[96%]")}>
            At ACE Education (I), every course is built with care, combining certified phonics frameworks, interactive grammar lessons, and
            playful learning activities to help children grow with confidence.
          </p>
          <Link to="/enroll" className={cn(BUTTON, BIG_BUTTON, "ml-1 mt-[48px] md:ml-2.5 md:mt-[21px]")}>
            Join Program
          </Link>
        </div>
        <img
          src="/landing/hero.webp"
          width={718}
          height={618}
          alt="Two children learning letters"
          className="mx-auto mt-[102px] h-auto w-full max-w-[718px] px-0.5 md:mt-0 md:self-center md:px-2.5 lg:self-start lg:pt-2.5"
        />
      </section>

      {/* Stats */}
      <section className="bg-brand-primary py-[61px] text-white md:py-[3vw]">
        <dl className="mx-auto grid max-w-[1200px] grid-cols-1 text-center md:grid-cols-4 md:divide-x md:divide-white/40">
          {STATS.map((stat) => (
            <div key={stat.label} className="flex h-[104px] flex-col-reverse justify-center">
              <dt className="text-[15px] leading-[37.5px]">{stat.label}</dt>
              <dd className="text-[46px] font-semibold leading-[46px] md:text-[34px] lg:text-[46px]">
                {stat.value.replace("+", "")}
                <span className="ml-1">+</span>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Founders */}
      <section className="pb-[59px] pt-[45px] text-center md:pb-[5vw] md:pt-[5vw]">
        <h2 className={cn(TITLE, "mx-auto max-w-[250px] md:max-w-none")}>
          Meet Our <Mark>Founders !</Mark>
        </h2>
        <div className="mx-auto mt-[91px] grid max-w-[1200px] grid-cols-1 gap-y-[65px] px-[26px] md:mt-[calc(20px+2vw)] md:grid-cols-2 md:gap-0 md:divide-x md:divide-brand-yellow md:px-0">
          {FOUNDERS.map((founder) => (
            <article key={founder.name} className="px-[13px] md:pb-[13px]">
              <img src={founder.image} alt={founder.name} width={523} height={273} loading="lazy" className="mx-auto h-auto w-[85%] rounded-[20px]" />
              <h3 className="mt-[23px] text-[36px] leading-[46.8px] text-brand-primary">{founder.name}</h3>
              <p className={cn(BODY, "mt-5")}>“{founder.quote}”</p>
            </article>
          ))}
        </div>
      </section>

      {/* About */}
      <section className="grid grid-cols-1 items-center bg-brand-cream py-[49px] md:grid-cols-2 md:py-[3vw]">
        <img
          src="/landing/about.webp"
          width={617}
          height={708}
          alt="A teacher guiding children through a learning activity"
          loading="lazy"
          className="mx-auto h-auto w-[70%] md:my-2.5 md:w-[75%]"
        />
        <div className="mt-5 px-[18px] md:mt-0 md:p-2.5">
          <h2 className={TITLE}>
            Making <Mark>Phonics fun,</Mark> Grammar simple, and learning joyful.
          </h2>
          <p className={cn(LEAD, "mt-[26px]")}>
            Founded by <strong className="font-bold">Bhavika and Vinita</strong>, ACE Education (I) helps children master phonics and grammar through
            fun, interactive lessons designed to build lasting confidence in reading, writing and communication. Whether it’s phonics for early
            learners, grammar for growing minds, or workshops for educators and parents, ACE Education (I) blends experience, creativity and
            care to make learning a happy habit.
          </p>
          <Points points={ABOUT_POINTS} className="lg:grid-rows-2" />
          <Link to="/about" className={cn(BUTTON, "mt-7 md:mt-[calc(4%+6px)]")}>
            About Us
          </Link>
        </div>
      </section>

      {/* Courses */}
      <section className="pb-[79px] pt-[65px] text-center md:pb-[5vw] md:pt-[5vw]">
        <h2 className={cn(TITLE, "mx-auto max-w-[250px] md:max-w-none")}>
          Our <Mark>Courses</Mark>
        </h2>
        <p className={cn(LEAD, "mx-auto mt-[25px] w-[80%] max-w-[792px] md:w-[66%]")}>{INTRO}</p>

        {/* Phones get a list of course buttons, as on the original site. */}
        <ul className="mt-[53px] flex flex-col items-center gap-5 md:hidden">
          {PROGRAMS.map((program) => (
            <li key={program.id} className="max-w-[292px]">
              <Link to={`/courses#${program.id}`} className={cn(BUTTON, BIG_BUTTON, "bg-brand-primary font-medium text-white")}>
                {program.title}
              </Link>
            </li>
          ))}
        </ul>

        <div className="mx-auto mt-[2vw] hidden w-[87%] grid-cols-3 gap-[31px] md:grid">
          {COURSES.map((course) => (
            <article
              key={course.title}
              className="flex flex-col overflow-hidden rounded-[9px] border border-brand-primary/[0.06] bg-white pb-6 shadow-[1px_6px_10px_0.22px_rgba(0,0,0,0.11)]"
            >
              <img src={course.image} alt="" width={360} height={224} loading="lazy" className="h-auto w-full" />
              <div className="flex flex-1 flex-col items-center px-[3%] pt-5">
                <h3 className="text-[22px] font-bold leading-[28.6px] text-brand-primary">{course.title}</h3>
                <p className="mb-5 mt-0.5 flex-1 text-[14px] leading-5 text-[#566476]">{course.description}</p>
                <Link to="/courses" className={BUTTON} aria-label={`Read more about ${course.title}`}>
                  Read More
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Why us */}
      <section className="grid grid-cols-1 items-center bg-brand-cream px-2 py-[39px] md:grid-cols-2 md:p-[5vw]">
        <div className="p-2.5">
          <h2 className={TITLE}>
            Why We’re the <Mark>First Choice</Mark> for Early Learners!
          </h2>
          <p className={cn(LEAD, "mt-[26px]")}>
            At ACE Education (I), we focus on building strong academic foundations through personalized learning, experienced educators, and
            practical teaching methods. Our goal is not just better marks, but real understanding, confidence, and long-term growth for every
            student. Whether it’s phonics for early learners, grammar for growing minds, or workshops for educators and parents, ACE Education (I)
            blends experience, creativity, and care to make learning a happy habit.
          </p>
          <Points points={WHY_POINTS} className="lg:grid-rows-3" />
          <Link to="/about" className={cn(BUTTON, "mt-7 md:mt-[calc(4%+6px)]")}>
            About Us
          </Link>
        </div>
        <div className="p-2.5">
          <img
            src="/landing/why.webp"
            width={682}
            height={537}
            alt="A teacher explaining grammar to three children"
            loading="lazy"
            className="h-auto w-full"
          />
        </div>
      </section>

      {/* Testimonials */}
      <section className="pb-[70px] pt-[58px] text-center md:pb-[57px] md:pt-[6vw]">
        <h2 className={cn(TITLE, "mx-auto max-w-[350px] md:max-w-none")}>
          What <Mark>Parents Say ?</Mark>
        </h2>
        <p className={cn(LEAD, "mx-auto mt-[26px] w-[71%] max-w-[792px] md:w-[66%]")}>{INTRO}</p>
        <Testimonials />
      </section>
    </SiteLayout>
  );
}
