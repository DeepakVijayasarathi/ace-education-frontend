/** Site audit, keyword ideas and the titles the public website shows in search and shared links. */
import { AlertTriangle, FileText, Gauge } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApiData } from "@/api/hooks";
import { listPosts, type BlogPost } from "@/api/blog";
import { getSettings, updateSettings, type ApiSetting } from "@/api/settings";
import { InlineAlert } from "@/components/InlineAlert";
import { useToast } from "@/hooks/use-toast";
import { apiEnabled, userMessage } from "@/lib/api";
import { DEFAULT_SHARE_IMAGE, DEFAULT_SITE_URL, SEO_PAGES, resetSeoSettings } from "@/features/marketing/seo";
import { Card, Pill, Stat } from "./ui";
import { Meter, SerpPreview } from "./blog";
import { KEYWORDS, coveredBy, draftFor, grade, scoreMeta, scorePost, searchTitle } from "./seoScore";

const TABS = [["audit", "Site audit"], ["keywords", "Keyword ideas"], ["appearance", "Search appearance"], ["technical", "Technical checklist"]] as const;
const TONE = { good: "green", warn: "amber", bad: "red" } as const;

export function SeoCenter() {
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("audit");
  const { data: posts } = useApiData<BlogPost[]>(listPosts, []);
  const { data: settings, error, reload } = useApiData<ApiSetting[]>(getSettings, []);
  const saved = Object.fromEntries(settings.filter((s) => s.key.startsWith("seo.")).map((s) => [s.key, s.value ?? ""]));

  return (
    <div>
      <div className="chips">
        {TABS.map(([key, label]) => (
          <button type="button" key={key} className={tab === key ? "on" : ""} aria-pressed={tab === key} onClick={() => setTab(key)}>{label}</button>
        ))}
      </div>
      {error && <InlineAlert variant="error" className="mb-4">{error}</InlineAlert>}
      {tab === "audit" && <Audit saved={saved} posts={posts} />}
      {tab === "keywords" && <Keywords posts={posts} />}
      {tab === "appearance" && <Appearance key={JSON.stringify(saved)} saved={saved} loadFailed={!!error} onSaved={reload} />}
      {tab === "technical" && <Technical />}
    </div>
  );
}

function Audit({ saved, posts }: { saved: Record<string, string>; posts: BlogPost[] }) {
  const pages = SEO_PAGES.map((p) => ({ name: p.name, path: p.path, title: saved[`seo.${p.key}.title`] || p.title, description: saved[`seo.${p.key}.description`] || p.description }));
  const articles = posts.filter((p) => p.published).map((p) => ({ name: p.title, path: `/blog/${p.slug}`, title: searchTitle(p), description: p.seoDescription || p.excerpt || "", score: scorePost(p).score }));
  const rows = [...pages.map((p) => ({ ...p, score: undefined as number | undefined })), ...articles];
  const checked = rows.map((row) => {
    const issues = scoreMeta(row.title, row.description);
    if (rows.filter((r) => r.title === row.title).length > 1) issues.push("Same title as another page");
    if (row.score !== undefined && row.score < 55) issues.push("Article SEO score is low");
    return { ...row, issues };
  });
  const healthy = checked.filter((r) => !r.issues.length).length;
  const health = checked.length ? Math.round((healthy / checked.length) * 100) : 0;

  return (
    <>
      <div className="stats">
        <Stat icon={<Gauge size={18} />} label="Healthy pages" value={`${health}%`} sub={`${healthy} of ${checked.length}`} />
        <Stat icon={<AlertTriangle size={18} />} label="Need attention" value={checked.length - healthy} tone={checked.length - healthy ? "hot" : ""} />
        <Stat icon={<FileText size={18} />} label="Published articles" value={articles.length} />
      </div>
      <Card title="Every public page">
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr><th>Page</th><th>Search title</th><th>Result</th></tr></thead>
            <tbody>
              {checked.map((row) => (
                <tr key={row.path}>
                  <td><a className="link-btn" href={row.path} target="_blank" rel="noreferrer"><b>{row.name}</b></a><small>{row.path}</small></td>
                  <td data-label="Search title">{row.title}<small>{row.title.length} characters</small></td>
                  <td data-label="Result">
                    {row.issues.length ? row.issues.map((i) => <Pill key={i} tone="amber">{i}</Pill>) : <Pill tone="green">Good</Pill>}
                    {row.score !== undefined && <Pill tone={TONE[grade(row.score)]}>Score {row.score}</Pill>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}

function Keywords({ posts }: { posts: BlogPost[] }) {
  const navigate = useNavigate();
  return (
    <Card title="Phrases parents may search for">
      <p className="hint">Ideas to write about, not search-volume figures. Check real demand in Google Search Console.</p>
      <div className="tbl-wrap">
        <table className="tbl">
          <thead><tr><th>Phrase</th><th>Intent</th><th>Coverage</th></tr></thead>
          <tbody>
            {KEYWORDS.map((item) => {
              const post = coveredBy(item.kw, posts);
              return (
                <tr key={item.kw}>
                  <td><b>{item.kw}</b><small>{item.note}</small></td>
                  <td data-label="Intent">{item.group}</td>
                  <td data-label="Coverage">
                    {post ? (
                      <><Pill tone="green">Covered</Pill> <small>{post.title}</small></>
                    ) : (
                      <button type="button" className="btn small ghost" onClick={() => navigate("/admin/marketing/blog", { state: { draft: draftFor(item.kw) } })}>Write draft</button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function Appearance({ saved, loadFailed, onSaved }: { saved: Record<string, string>; loadFailed: boolean; onSaved: () => void }) {
  const { toast } = useToast();
  const [form, setForm] = useState(saved);
  const [preview, setPreview] = useState<string>("home");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (key: string, value: string) => setForm((f) => ({ ...f, [key]: value }));
  const site = (form["seo.siteUrl"] || DEFAULT_SITE_URL).replace(/\/$/, "");
  const page = SEO_PAGES.find((p) => p.key === preview) ?? SEO_PAGES[0];
  const title = form[`seo.${page.key}.title`] || page.title;
  const description = form[`seo.${page.key}.description`] || page.description;

  async function save() {
    if (!apiEnabled()) return setError("Connect the server to save changes.");
    if (!/^https?:\/\/[^\s/]+/.test(site)) return setError("Website address must start with https://");
    // Saving writes every page at once, so without the saved words it would blank them all.
    if (loadFailed) return setError("The saved titles did not load. Refresh the page before you save.");
    setBusy(true);
    setError("");
    try {
      const keys = ["seo.siteUrl", "seo.image", ...SEO_PAGES.flatMap((p) => [`seo.${p.key}.title`, `seo.${p.key}.description`])];
      await updateSettings(keys.map((key) => ({ key, value: form[key]?.trim() ?? "", category: "General" as const, isPublic: true })));
      resetSeoSettings();
      toast({ title: "Search appearance saved" });
      onSaved();
    } catch (e) {
      setError(userMessage(e));
    }
    setBusy(false);
  }

  return (
    <div className="editor-grid">
      <form className="adm-form" onSubmit={(e) => { e.preventDefault(); void save(); }}>
        <div className="fld"><label>Website address<input value={form["seo.siteUrl"] ?? ""} placeholder={DEFAULT_SITE_URL} maxLength={200} onChange={(e) => set("seo.siteUrl", e.target.value)} /></label></div>
        <div className="fld">
          <label>Default share picture<input value={form["seo.image"] ?? ""} placeholder={DEFAULT_SHARE_IMAGE} maxLength={500} onChange={(e) => set("seo.image", e.target.value)} /></label>
          <small className="hint">A path on the website (/logo.png) or a full https address.</small>
        </div>
        <div className="fld">
          <label>Page to edit
            <select value={preview} onChange={(e) => setPreview(e.target.value)}>
              {SEO_PAGES.map((p) => <option key={p.key} value={p.key}>{p.name}</option>)}
            </select>
          </label>
        </div>
        <div className="fld">
          <label>Title<input value={form[`seo.${page.key}.title`] ?? ""} placeholder={page.title} maxLength={200} onChange={(e) => set(`seo.${page.key}.title`, e.target.value)} /></label>
          <Meter value={title.length} min={30} max={60} />
        </div>
        <div className="fld">
          <label>Description<textarea rows={3} value={form[`seo.${page.key}.description`] ?? ""} placeholder={page.description} maxLength={300} onChange={(e) => set(`seo.${page.key}.description`, e.target.value)} /></label>
          <Meter value={description.length} min={90} max={160} />
        </div>
        {error && <InlineAlert variant="error">{error}</InlineAlert>}
        <button type="submit" className="btn" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button>
      </form>
      <aside className="seo-panel">
        <Card title="How it looks in search">
          <SerpPreview title={title} url={site.replace(/^https?:\/\//, "") + page.path} description={description} />
        </Card>
      </aside>
    </div>
  );
}

const CHECKS = [
  ["Verify the domain in Google Search Console and Bing Webmaster Tools", "Use DNS verification: it does not depend on the page running scripts."],
  ["Submit the sitemap", "The server publishes it at /api/public/sitemap.xml on the API address."],
  ["Set the website address", "In Search appearance, so canonical links and the sitemap use your real domain."],
  ["Create a Google Business Profile", "Helps the school appear for local searches."],
  ["Publish articles regularly", "One useful guide a week is a good rhythm. Refresh older ones."],
  ["Know the limit of link previews", "WhatsApp and Facebook do not run page scripts, so they show the site-wide preview, not each article's."],
];

function Technical() {
  return (
    <Card title="Technical checklist">
      <ul className="ck-list">
        {CHECKS.map(([label, tip]) => (
          <li key={label} className="warn">
            <span aria-hidden="true">•</span>
            <div>{label}<small>{tip}</small></div>
          </li>
        ))}
      </ul>
    </Card>
  );
}
