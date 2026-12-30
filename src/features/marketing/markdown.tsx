/** The small part of Markdown the blog editor offers, turned into React elements (never raw HTML). */
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/g).map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) return <strong key={i}>{part.slice(2, -2)}</strong>;
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(part);
    if (!link) return part;
    const [, label, href] = link;
    const style = "font-medium text-brand-primary underline";
    // Only addresses on this site, the web or email: anything else (javascript: and friends) stays as text.
    if (/^\/(?!\/)/.test(href)) return <Link key={i} to={href} className={style}>{label}</Link>;
    if (/^(https?:\/\/|mailto:)/i.test(href)) return <a key={i} href={href} target="_blank" rel="noreferrer" className={style}>{label}</a>;
    return label;
  });
}

export function Markdown({ text }: { text: string }) {
  const blocks: ReactNode[] = [];
  let paragraph: string[] = [];
  let items: string[] = [];
  const flush = () => {
    if (paragraph.length) blocks.push(<p key={blocks.length} className="mt-4 leading-relaxed">{inline(paragraph.join(" "))}</p>);
    if (items.length) {
      blocks.push(
        <ul key={blocks.length} className="mt-4 list-disc space-y-2 pl-6">
          {items.map((item, i) => <li key={i}>{inline(item)}</li>)}
        </ul>,
      );
    }
    paragraph = [];
    items = [];
  };

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) flush();
    else if (line.startsWith("### ")) {
      flush();
      blocks.push(<h3 key={blocks.length} className="mt-6 text-lg font-semibold">{inline(line.slice(4))}</h3>);
    } else if (line.startsWith("## ")) {
      flush();
      blocks.push(<h2 key={blocks.length} className="mt-8 text-2xl font-semibold">{inline(line.slice(3))}</h2>);
    } else if (line.startsWith("- ")) {
      if (paragraph.length) flush();
      items.push(line.slice(2));
    } else {
      if (items.length) flush();
      paragraph.push(line);
    }
  }
  flush();
  return <>{blocks}</>;
}

/** "### A question?" headings with the text under them, for FAQ search results. */
export function faqs(text: string): { question: string; answer: string }[] {
  return text
    .split(/^(?=#{2,3} )/m)
    .map((section) => {
      const [heading, ...rest] = section.split("\n");
      return {
        question: heading.replace(/^#+\s*/, "").trim(),
        answer: rest.join(" ").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/[*#]|^- /g, "").replace(/\s+/g, " ").trim(),
      };
    })
    .filter((f) => f.question.endsWith("?") && f.answer);
}
