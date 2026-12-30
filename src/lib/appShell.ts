/**
 * Glue for the ACE Education mobile app (a web view) and the installable web app.
 * The mobile app adds a JavaScript channel called AceApp; a normal browser has none.
 */
type AppChannel = { postMessage: (message: string) => void };

const channel = () => (window as unknown as { AceApp?: AppChannel }).AceApp;

/** Same-origin address as an in-app path, or null when it points somewhere else. */
export function inAppPath(url: string, origin: string): string | null {
  try {
    const target = new URL(url, origin);
    return target.origin === origin ? target.pathname + target.search + target.hash : null;
  } catch {
    return null;
  }
}

const toBase64 = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

/** True inside the Android or iPhone app. */
export const isMobileApp = () => !!channel();

/**
 * The stores do not allow selling tuition in the app, so fees, prices and payment links are hidden there.
 * A build made with APP_PAYMENTS=true marks its user agent to switch them back on. Browsers are unaffected.
 */
export const paymentsHidden = () => !!channel() && !/\bAceAppPayments\b/.test(navigator.userAgent);

/** Marketing, course and shop pages show prices; the app sends them to sign-in instead. */
export function isWebOnlyPath(path: string): boolean {
  return /^\/($|(store|courses|enroll|gallery|about|blog|contact)(\/|$))/i.test(path);
}

function keepOutOfWebOnlyPages() {
  const redirect = (url?: string | URL | null) => {
    if (url == null) return url;
    const path = inAppPath(String(url), window.location.origin);
    return path && isWebOnlyPath(path.split(/[?#]/)[0]) ? "/login" : url;
  };
  for (const method of ["pushState", "replaceState"] as const) {
    const original = history[method].bind(history);
    history[method] = (state: unknown, unused: string, url?: string | URL | null) => original(state, unused, redirect(url));
  }
  if (isWebOnlyPath(window.location.pathname)) window.location.replace("/login");
}

/** Fields the person has typed in or changed. React keeps defaultValue in step with value, so it can't tell us. */
const edited = new WeakSet<Element>();

function trackEdits() {
  const mark = (e: Event) => {
    if (e.target instanceof Element) edited.add(e.target);
  };
  document.addEventListener("input", mark, true);
  document.addEventListener("change", mark, true);
}

/** True when a form (or a loose text area) on the page holds something typed that a reload would lose. */
function hasUnsavedInput(): boolean {
  const fields = document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>("form input, form select, textarea");
  return [...fields].some((f) => edited.has(f) && (f.value !== "" || f.type === "checkbox"));
}

/** True when a touch starting here may reload the page: top of the page, not in a form, dialog or drawing. */
export function canPullToReload(target: EventTarget | null, path: string): boolean {
  if (window.scrollY > 0 || /\/(live|meet|join|exam|games)/i.test(path) || /\/parent\/enrollment(\/|$)/i.test(path)) return false;
  if (hasUnsavedInput()) return false;
  for (let el = target instanceof Element ? target : null; el; el = el.parentElement) {
    if (el.matches("input, textarea, select, canvas, [contenteditable=true], [role=dialog]") || el.scrollTop > 0) return false;
  }
  return !document.querySelector("[role=dialog]");
}

function pullToReload() {
  trackEdits();
  let start: { x: number; y: number } | null = null;
  let distance = 0;
  window.addEventListener("touchstart", (e) => {
    const touch = e.touches[0];
    distance = 0;
    start = e.touches.length === 1 && canPullToReload(e.target, window.location.pathname) ? { x: touch.clientX, y: touch.clientY } : null;
  }, { passive: true });
  window.addEventListener("touchmove", (e) => {
    if (!start) return;
    const dx = Math.abs(e.touches[0].clientX - start.x);
    distance = e.touches.length === 1 ? e.touches[0].clientY - start.y : 0;
    if (dx > 60 || window.scrollY > 0) start = null;
  }, { passive: true });
  window.addEventListener("touchend", () => {
    if (start && distance > 140) window.location.reload();
    start = null;
  });
}

/** A web view cannot download or open new windows itself, so hand both to the app. */
export function setUpMobileApp() {
  const app = channel();
  if (!app) return;

  if (paymentsHidden()) keepOutOfWebOnlyPages();
  pullToReload();

  const click = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function (this: HTMLAnchorElement) {
    if (this.download && this.href.startsWith("blob:")) {
      const name = this.download;
      // fetch starts now, before the caller revokes the object URL.
      void fetch(this.href)
        .then((r) => r.blob())
        .then(toBase64)
        .then((data) => app.postMessage(JSON.stringify({ type: "file", name, data })))
        .catch((e) => console.error("Could not save file", e));
      return;
    }
    click.call(this);
  };

  window.open = (url?: string | URL) => {
    const href = url ? String(url) : "";
    if (!href) return null;
    const path = inAppPath(href, window.location.origin);
    if (path) window.location.assign(path);
    else app.postMessage(JSON.stringify({ type: "open", url: new URL(href, window.location.origin).href }));
    return null;
  };
}

/** Lets a browser offer "Install app" and show the offline screen. */
export function registerServiceWorker() {
  if (!import.meta.env.PROD || channel() || !("serviceWorker" in navigator)) return;
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  });
}
