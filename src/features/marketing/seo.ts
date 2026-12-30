/** Page titles, descriptions and share tags for the public website, editable in Admin → SEO Center. */
import { useEffect, useState } from "react";
import { apiEnabled } from "@/lib/api";
import { getPublicSettings } from "@/api/settings";

export const SITE_NAME = "ACE Education (I)";
export const DEFAULT_SITE_URL = "https://aceeducations.com";
export const DEFAULT_SHARE_IMAGE = "/logo.png";

export const SEO_PAGES = [
  { key: "home", path: "/", name: "Home", title: "ACE Education (I) | Online Phonics & Reading Classes for Kids", description: "Live online phonics, reading, grammar, maths and creative writing classes for children, taught in small batches by certified trainers." },
  { key: "courses", path: "/courses", name: "Courses", title: "Phonics, Grammar & Maths Courses for Kids | ACE Education (I)", description: "Explore ACE Education (I) programmes: Junior Readers, Phonics Readers, grammar, public speaking, creative writing, maths, Hindi and more." },
  { key: "gallery", path: "/gallery", name: "Gallery", title: "Class Moments and Student Gallery | ACE Education (I)", description: "See ACE Education (I) students learning, reading and presenting in our live classes, workshops and celebrations through the year." },
  { key: "about", path: "/about", name: "About", title: "About Our Founders and Teaching Method | ACE Education (I)", description: "Meet the founders of ACE Education (I) and learn how our structured, playful method helps children read and speak with confidence." },
  { key: "contact", path: "/contact", name: "Contact", title: "Contact ACE Education (I) | Phonics Class Enquiries", description: "Ask about batches, timings and fees. Call, WhatsApp or email ACE Education (I) and we will help you choose the right class." },
  { key: "enroll", path: "/enroll", name: "Enroll", title: "Enroll Your Child in an Online Class | ACE Education (I)", description: "Enroll your child in live online classes. Share a few details and our team will suggest a batch and timing." },
  { key: "blog", path: "/blog", name: "Blog", title: "Phonics and Reading Tips for Parents | ACE Education (I)", description: "Practical articles for parents on phonics, reading, grammar, speaking and writing from the teachers at ACE Education (I)." },
] as const;

export interface SeoMeta {
  title?: string;
  description?: string;
  image?: string;
  noIndex?: boolean;
  type?: "website" | "article";
  jsonLd?: object[];
}

let cache: Promise<Record<string, string>> | null = null;

export function loadSeoSettings(): Promise<Record<string, string>> {
  if (!apiEnabled()) return Promise.resolve({});
  cache ??= getPublicSettings()
    .then((rows) => Object.fromEntries(rows.filter((r) => r.key.startsWith("seo.") && r.value).map((r) => [r.key, r.value as string])))
    .catch(() => {
      cache = null;
      return {};
    });
  return cache;
}

export const resetSeoSettings = () => {
  cache = null;
};

function tag(selector: string, create: () => HTMLElement, attr: string, value: string, undo: (() => void)[]) {
  let el = document.head.querySelector<HTMLElement>(selector);
  if (el) {
    const before = el.getAttribute(attr);
    undo.push(() => (before === null ? el!.removeAttribute(attr) : el!.setAttribute(attr, before)));
  } else {
    el = document.head.appendChild(create());
    undo.push(() => el!.remove());
  }
  el.setAttribute(attr, value);
}

/** Writes the head tags for the current page and puts the old ones back when it is left. */
export function useSeo(pathname: string, override?: SeoMeta) {
  const [settings, setSettings] = useState<Record<string, string>>({});
  useEffect(() => {
    let live = true;
    void loadSeoSettings().then((s) => live && setSettings(s));
    return () => {
      live = false;
    };
  }, []);

  const signature = JSON.stringify(override ?? null);
  useEffect(() => {
    const page = SEO_PAGES.find((p) => p.path === pathname);
    const custom = JSON.parse(signature) as SeoMeta | null;
    const site = (settings["seo.siteUrl"] || DEFAULT_SITE_URL).replace(/\/$/, "");
    const title = custom?.title || (page && (settings[`seo.${page.key}.title`] || page.title)) || SITE_NAME;
    const description = custom?.description || (page && (settings[`seo.${page.key}.description`] || page.description)) || SEO_PAGES[0].description;
    const rawImage = custom?.image || settings["seo.image"] || DEFAULT_SHARE_IMAGE;
    const image = /^https?:/.test(rawImage) ? rawImage : site + rawImage;
    const url = site + pathname;
    const undo: (() => void)[] = [];

    const oldTitle = document.title;
    document.title = title;
    undo.push(() => {
      document.title = oldTitle;
    });

    const named = (key: string, value: string) => tag(`meta[name="${key}"]`, () => withAttr("meta", "name", key), "content", value, undo);
    const prop = (key: string, value: string) => tag(`meta[property="${key}"]`, () => withAttr("meta", "property", key), "content", value, undo);
    named("description", description);
    named("robots", custom?.noIndex ? "noindex, follow" : "index, follow");
    named("twitter:card", "summary_large_image");
    prop("og:site_name", SITE_NAME);
    prop("og:type", custom?.type ?? "website");
    prop("og:title", title);
    prop("og:description", description);
    prop("og:url", url);
    prop("og:image", image);
    tag('link[rel="canonical"]', () => withAttr("link", "rel", "canonical"), "href", url, undo);

    for (const data of custom?.jsonLd ?? []) {
      const script = document.head.appendChild(withAttr("script", "type", "application/ld+json"));
      script.textContent = JSON.stringify(data);
      undo.push(() => script.remove());
    }
    return () => undo.reverse().forEach((fn) => fn());
  }, [pathname, signature, settings]);
}

function withAttr(name: string, attr: string, value: string): HTMLElement {
  const el = document.createElement(name);
  el.setAttribute(attr, value);
  return el;
}
