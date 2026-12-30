/** How well an article is set up to be found. Pure checks, shared by the editor, the list and the audit. */
export type Level = "good" | "warn" | "bad";
export interface Check {
  level: Level;
  label: string;
  tip: string;
  w: number;
}
export interface Scorable {
  title: string;
  slug: string;
  content: string;
  excerpt?: string | null;
  coverImage?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  focusKeyword?: string | null;
}

export const plain = (t: string) => (t || "").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/[#*_`>-]/g, " ").replace(/\s+/g, " ").trim();
export const words = (t: string) => {
  const p = plain(t);
  return p ? p.split(" ").length : 0;
};
export const readMins = (t: string) => Math.max(1, Math.round(words(t) / 200));
export const slugify = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80).replace(/-+$/, "");
export const grade = (score: number): Level => (score >= 80 ? "good" : score >= 55 ? "warn" : "bad");

const norm = (s?: string | null) => (s || "").toLowerCase();

/** The title search engines see: the SEO title as written, else the post title plus the site name. */
export const searchTitle = (p: Scorable) => p.seoTitle || (p.title ? `${p.title} | ACE Education (I)` : "");

export function scorePost(p: Scorable) {
  const title = searchTitle(p);
  const desc = p.seoDescription || p.excerpt || "";
  const content = p.content || "";
  const kw = norm(p.focusKeyword).trim();
  const wc = words(content);
  const h2 = (content.match(/^## /gm) || []).length;
  const links = (content.match(/\]\((https?:\/\/|\/)/g) || []).length;
  const internal = (content.match(/\]\(\//g) || []).length;
  const text = norm(plain(content));
  const checks: Check[] = [];
  const add = (level: Level, label: string, tip: string, w = 1) => checks.push({ level, label, tip, w });

  add(title.length >= 30 && title.length <= 60 ? "good" : title ? "warn" : "bad", `Title length ${title.length}`, "Aim for 30–60 characters so search results do not cut it off.", 2);
  add(desc.length >= 90 && desc.length <= 160 ? "good" : desc ? "warn" : "bad", `Meta description ${desc.length}`, "Aim for 90–160 characters. It is your advert in search results.", 2);
  add(kw ? "good" : "bad", kw ? "Focus keyword set" : "No focus keyword", "Pick the one phrase parents would search for.", 2);
  if (kw) {
    const count = text.split(kw).length - 1;
    const density = wc ? ((count * kw.split(" ").length) / wc) * 100 : 0;
    add(norm(title).includes(kw) ? "good" : "bad", "Keyword in SEO title", "Put the focus keyword near the start of the title.", 2);
    add(norm(desc).includes(kw) ? "good" : "warn", "Keyword in meta description", "Mention the keyword once, naturally.");
    add(norm(p.slug).replace(/-/g, " ").includes(kw) ? "good" : "warn", "Keyword in URL", "Short URLs containing the keyword do better.");
    add(text.split(" ").slice(0, 100).join(" ").includes(kw) ? "good" : "warn", "Keyword in first 100 words", "Introduce the topic early.");
    add(density >= 0.4 && density <= 2.5 ? "good" : count ? "warn" : "bad", `Keyword density ${density.toFixed(1)}% (${count}×)`, "Use it naturally, about 0.5–2.5%. Do not stuff.");
  }
  add(wc >= 600 ? "good" : wc >= 300 ? "warn" : "bad", `${wc} words`, "Posts of 600+ words usually cover a topic well enough to rank.", 2);
  add(h2 >= 2 ? "good" : h2 ? "warn" : "bad", `${h2} sub-heading${h2 === 1 ? "" : "s"} (##)`, "Break the article into sections with ## headings.");
  add(internal ? "good" : "warn", `${internal} internal link${internal === 1 ? "" : "s"}`, "Link to a page on the site, e.g. [our courses](/courses).");
  add(links > internal ? "good" : "warn", `${links - internal} external link${links - internal === 1 ? "" : "s"}`, "One trustworthy outside link builds credibility.", 0.5);
  add(p.coverImage ? "good" : "warn", p.coverImage ? "Cover image set" : "No cover image", "Used on the blog list and in link previews.");
  const sentences = plain(content).split(/[.!?]+\s/).filter((s) => s.trim()).length;
  const average = sentences ? wc / sentences : 0;
  add(average && average <= 20 ? "good" : average ? "warn" : "bad", `Average sentence ${average.toFixed(0)} words`, "Short sentences read better. Keep under 20.", 0.5);
  add(p.slug.length <= 60 ? "good" : "warn", "URL length", "Keep slugs under 60 characters.", 0.5);

  const total = checks.reduce((a, c) => a + c.w, 0);
  const got = checks.reduce((a, c) => a + c.w * (c.level === "good" ? 1 : c.level === "warn" ? 0.5 : 0), 0);
  return { score: Math.round((got / total) * 100), checks, wc };
}

/** Title and description problems for a fixed website page. */
export function scoreMeta(title: string, description: string): string[] {
  const issues: string[] = [];
  if (!title) issues.push("Missing title");
  else if (title.length < 30) issues.push("Title too short");
  else if (title.length > 60) issues.push("Title too long");
  if (!description) issues.push("Missing description");
  else if (description.length < 90) issues.push("Description too short");
  else if (description.length > 160) issues.push("Description too long");
  return issues;
}

/** Longer, specific phrases are easier to rank for. These are ideas, not search-volume data. */
export const KEYWORDS: { kw: string; group: string; note: string }[] = [
  ["online phonics classes for kids", "Ready to enroll", "Courses page or home page"],
  ["online phonics classes for 5 year olds", "Ready to enroll", "Age-specific article"],
  ["online reading classes for kids", "Ready to enroll", "Wider term than phonics"],
  ["online grammar classes for kids", "Ready to enroll", "Grammar programmes"],
  ["public speaking classes for kids online", "Ready to enroll", "Public Speaking"],
  ["creative writing classes for kids", "Ready to enroll", "Creative Writing"],
  ["online maths classes for kids", "Ready to enroll", "Maths Program"],
  ["online hindi classes for kids", "Ready to enroll", "Hindi Program, popular with families abroad"],
  ["phonics teacher training workshop", "Ready to enroll", "Certified Phonics Workshop"],
  ["how to teach phonics at home", "Parents researching", "High-interest how-to"],
  ["what age to start phonics", "Parents researching", "Answer it in the first paragraph"],
  ["how long does it take to learn phonics", "Parents researching", "Question keyword"],
  ["is online phonics effective", "Parents researching", "Builds trust before enrolling"],
  ["why is my child not reading at 6", "Parents researching", "Worried parents want help now"],
  ["how to improve reading fluency in kids", "Parents researching", "Phonics Readers"],
  ["how to build confidence in public speaking for kids", "Parents researching", "Public Speaking"],
  ["cvc words list", "Reference content", "List pages earn links"],
  ["phonics sounds chart", "Reference content", "Picture-friendly"],
  ["story writing ideas for kids", "Reference content", "Creative Writing"],
].map(([kw, group, note]) => ({ kw, group, note }));

const STOP = new Set(["a", "an", "the", "to", "for", "of", "in", "is", "my", "at", "and", "how", "what", "why", "do", "does", "are"]);
const stems = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((w) => w && !STOP.has(w)).map((w) => w.replace(/(ing|ed|es|s)$/, ""));

/** The published article that already targets a phrase, if there is one. */
export function coveredBy<T extends Scorable & { published: boolean }>(kw: string, posts: T[]): T | undefined {
  const need = stems(kw);
  return posts.find((p) => {
    if (!p.published) return false;
    if (norm(p.focusKeyword).trim() === kw) return true;
    const have = new Set(stems(`${p.title} ${p.slug} ${p.focusKeyword || ""}`));
    return need.length >= 2 && need.filter((w) => have.has(w)).length >= Math.max(2, need.length - 1);
  });
}

export function draftFor(kw: string) {
  const title = kw.charAt(0).toUpperCase() + kw.slice(1) + (/^(how|what|why|is|when)\b/.test(kw) ? "?" : "");
  return {
    title,
    focusKeyword: kw,
    content: `Answer "${kw}" in the first two sentences, then explain in plain language. [Replace this paragraph.]

## What parents should know about ${kw}

[Two or three short paragraphs. Use the phrase "${kw}" naturally once or twice.]

## Simple steps to get started

- [Step 1]
- [Step 2]
- [Step 3]

## Common questions

### [A question parents ask?]

[A short answer.]

## Need help?

See [our courses](/courses) or [enroll your child](/enroll).`,
  };
}
