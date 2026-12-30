import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { Markdown, faqs } from "./markdown";

const show = (text: string) => render(<MemoryRouter><Markdown text={text} /></MemoryRouter>).container;

describe("blog markdown", () => {
  it("renders headings, lists, bold and safe links", () => {
    const html = show("## Title\n\nSome **bold** [ours](/courses) [out](https://example.com)\n\n- one\n- two");
    expect(html.querySelector("h2")?.textContent).toBe("Title");
    expect(html.querySelectorAll("li")).toHaveLength(2);
    expect(html.querySelector("strong")?.textContent).toBe("bold");
    expect([...html.querySelectorAll("a")].map((a) => a.getAttribute("href"))).toEqual(["/courses", "https://example.com"]);
  });

  it("never turns a script address or raw HTML into markup", () => {
    const html = show("[x](javascript:alert(1)) [y](//evil.example) <img src=x onerror=alert(1)>");
    expect(html.querySelector("a")).toBeNull();
    expect(html.querySelector("img")).toBeNull();
  });

  it("finds question headings", () => {
    expect(faqs("## Intro\ntext\n### When to start?\nAt **four**.")).toEqual([{ question: "When to start?", answer: "At four." }]);
  });
});
