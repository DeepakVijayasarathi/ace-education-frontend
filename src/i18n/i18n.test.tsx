import { beforeEach, describe, expect, it } from "vitest";
import { act, render, screen } from "@testing-library/react";
import en from "./en";
import { LANGUAGES } from "./languages";
import { setLanguage, useI18n, type Dictionary } from "./store";

const dictionaries = import.meta.glob<Dictionary>("./locales/*.json", { eager: true, import: "default" });
const placeholders = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();

function Probe() {
  const { t, tl } = useI18n();
  return (
    <>
      <p data-testid="ui">{t("parent.welcomeBack", { name: "Asha" })}</p>
      <p data-testid="menu">{tl("Dashboard")}</p>
      <p data-testid="unknown">{tl("Some New Menu")}</p>
    </>
  );
}

const text = (id: string) => screen.getByTestId(id).textContent;

describe("i18n", () => {
  beforeEach(async () => {
    localStorage.clear();
    await setLanguage("en");
  });

  it("offers English plus the 22 Eighth Schedule languages, each with a dictionary file", () => {
    expect(LANGUAGES).toHaveLength(23);
    expect(Object.keys(dictionaries).sort()).toEqual(
      LANGUAGES.filter((l) => l.code !== "en").map((l) => `./locales/${l.code}.json`).sort()
    );
  });

  it("keeps placeholders intact and uses no unknown screen keys", () => {
    for (const [file, dict] of Object.entries(dictionaries)) {
      for (const [key, value] of Object.entries(dict)) {
        const source = (en as Dictionary)[key];
        if (key.includes(".")) expect(source, `${file} ${key}`).toBeDefined();
        expect(placeholders(value), `${file} ${key}`).toBe(placeholders(source ?? key));
      }
    }
  });

  it("translates, remembers the choice and leaves unknown labels in English", async () => {
    render(<Probe />);
    expect(text("ui")).toBe("Welcome back, Asha");

    await act(() => setLanguage("hi"));
    expect(text("menu")).toBe("डैशबोर्ड");
    expect(text("ui")).toContain("Asha");
    expect(text("unknown")).toBe("Some New Menu");
    expect(localStorage.getItem("trn.lang")).toBe("hi");
    expect(document.documentElement.lang).toBe("hi");
    expect(document.documentElement.dir).toBe("ltr");
  });

  it("sets right-to-left for Urdu, Kashmiri and Sindhi, and hands <html> back on unmount", async () => {
    const view = render(<Probe />);
    for (const code of ["ur", "ks", "sd"]) {
      await act(() => setLanguage(code));
      expect(document.documentElement.dir).toBe("rtl");
    }
    view.unmount();
    expect(document.documentElement.dir).toBe("ltr");
    expect(document.documentElement.lang).toBe("en");
  });

  it("falls back to English for a key a language lacks", async () => {
    render(<Probe />);
    await act(() => setLanguage("sat"));
    expect(text("ui")).toBe("Welcome back, Asha");
    expect(text("menu")).toBe("Dashboard");
  });
});
