import { describe, expect, it } from "vitest";
import { coveredBy, draftFor, scoreMeta, scorePost, slugify } from "./seoScore";

const post = { title: "Hi", slug: "hi", content: "short", published: true };

describe("SEO score", () => {
  it("rewards a complete article over a bare one", () => {
    const full = {
      title: "Online phonics classes for kids",
      slug: "online-phonics-classes-for-kids",
      focusKeyword: "online phonics classes",
      seoDescription: "Online phonics classes help children read with confidence. See what a lesson includes and how to choose a batch.",
      coverImage: "/logo.png",
      content: `Online phonics classes teach sounds. [Courses](/courses) [More](https://example.com)\n\n## One\n\n${"We read a short book. ".repeat(130)}\n\n## Two\n\nonline phonics classes online phonics classes online phonics classes`,
    };
    expect(scorePost(full).score).toBeGreaterThanOrEqual(80);
    expect(scorePost(post).score).toBeLessThan(55);
  });

  it("finds an article that already targets a phrase, ignoring drafts", () => {
    const published = { ...post, title: "How to teach phonics at home" };
    expect(coveredBy("how to teach phonics at home", [published])).toBe(published);
    expect(coveredBy("how to teach phonics at home", [{ ...published, published: false }])).toBeUndefined();
    expect(coveredBy("cvc words list", [published])).toBeUndefined();
  });

  it("makes slugs and drafts, and reports weak page text", () => {
    expect(slugify("  What's new? (2026) ")).toBe("what-s-new-2026");
    expect(draftFor("what age to start phonics").title).toBe("What age to start phonics?");
    expect(scoreMeta("", "")).toEqual(["Missing title", "Missing description"]);
  });
});
