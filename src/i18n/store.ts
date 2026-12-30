import { useEffect, useSyncExternalStore } from "react";
import en from "./en";
import { LANGUAGES, PICKER_LANGUAGES, type Language } from "./languages";

// A module-level store rather than a context provider, so any screen can call useI18n()
// without App.tsx having to wrap the tree.

export type Dictionary = Record<string, string>;
export type Vars = Record<string, string | number>;

const STORAGE_KEY = "trn.lang";
const loaders = import.meta.glob<Dictionary>("./locales/*.json", { import: "default" });

interface State {
  lang: string;
  dict: Dictionary;
}

let state: State = { lang: "en", dict: {} };
const listeners = new Set<() => void>();
/** Number of mounted translated components; <html> only changes while there is one. */
let mounted = 0;
let requested = "";

function find(code: string): Language {
  return LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0];
}

function applyToDocument(code: string) {
  const language = find(code);
  document.documentElement.lang = language.code;
  document.documentElement.dir = language.dir ?? "ltr";
}

function readStored(): string {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return PICKER_LANGUAGES.some((l) => l.code === saved) ? saved! : "en";
  } catch {
    return "en";
  }
}

async function load(code: string) {
  requested = code;
  let dict: Dictionary = {};
  try {
    dict = (await loaders[`./locales/${code}.json`]?.()) ?? {};
  } catch {
    /* offline or stale deploy: stay readable in English */
  }
  // A slower, earlier choice must not overwrite a later one.
  if (requested !== code) return;
  state = { lang: code, dict };
  if (mounted > 0) applyToDocument(code);
  listeners.forEach((notify) => notify());
}

export function setLanguage(code: string): Promise<void> {
  const next = find(code).code;
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    /* private mode: the choice lasts until reload */
  }
  return load(next);
}

function translate(dict: Dictionary, key: string, vars?: Vars, fallback?: string): string {
  const text = dict[key] || (en as Dictionary)[key] || (fallback ?? key);
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (match, name: string) => (name in vars ? String(vars[name]) : match));
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const getState = () => state;

export function useI18n() {
  const { lang, dict } = useSyncExternalStore(subscribe, getState);

  useEffect(() => {
    mounted += 1;
    const stored = readStored();
    if (stored !== state.lang) void load(stored);
    else applyToDocument(state.lang);
    return () => {
      mounted -= 1;
      // The public website is English only, so hand <html> back when leaving translated screens.
      if (mounted === 0) applyToDocument("en");
    };
  }, []);

  return {
    lang,
    t: (key: string, vars?: Vars) => translate(dict, key, vars),
    /** For text that arrives in English (menu and role labels from the API): unknown labels pass through. */
    tl: (label: string) => translate(dict, label, undefined, label),
  };
}
