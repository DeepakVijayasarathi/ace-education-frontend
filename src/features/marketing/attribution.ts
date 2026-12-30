/**
 * Remembers how the visitor arrived (first page, referrer, campaign) for this tab only, so an
 * enquiry can say which channel it came from. No cookies, and nothing is sent until they submit.
 */
const KEY = "ace.entry";

interface Entry {
  landingPage: string;
  referrer: string;
  medium: string;
  campaign: string;
  /** From a family's share link (?ref=CODE). */
  referralCode?: string;
}

function current(): Entry {
  const query = new URLSearchParams(window.location.search);
  return {
    landingPage: window.location.pathname,
    referrer: document.referrer.slice(0, 500),
    medium: query.has("gclid") ? "google_ads" : query.has("fbclid") ? "meta" : (query.get("utm_medium") ?? "").slice(0, 60),
    campaign: (query.get("utm_campaign") ?? "").slice(0, 150),
    referralCode: (query.get("ref") ?? "").slice(0, 12) || undefined,
  };
}

export function rememberEntry(): void {
  try {
    if (!sessionStorage.getItem(KEY)) sessionStorage.setItem(KEY, JSON.stringify(current()));
  } catch {
    /* storage blocked: the enquiry is simply counted as direct */
  }
}

export function attribution(): Entry & { page: string } {
  let entry: Entry;
  try {
    entry = JSON.parse(sessionStorage.getItem(KEY) ?? "null") ?? current();
  } catch {
    entry = current();
  }
  return { ...entry, page: window.location.pathname };
}
