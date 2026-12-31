/** Write, schedule and improve website articles. */
import { AlertTriangle, CheckCircle2, FileText, Gauge, PenLine, SearchX } from "lucide-react";
import { useMemo, useRef, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useApiData } from "@/api/hooks";
import { blogImageUrl, deletePost, listPosts, savePost, uploadBlogImage, type BlogPost, type BlogPostInput } from "@/api/blog";
import { InlineAlert } from "@/components/InlineAlert";
import { useToast } from "@/hooks/use-toast";
import { userMessage } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import { DEFAULT_SITE_URL } from "@/features/marketing/seo";
import { Card, Empty, Loading, Pill, Stat } from "./ui";
import { grade, readMins, scorePost, searchTitle, slugify, words } from "./seoScore";

const TONE = { good: "green", warn: "amber", bad: "red" } as const;

const blank: BlogPostInput = {
  title: "",
  slug: "",
  category: "Parent Tips",
  excerpt: "",
  content: "",
  coverImage: "",
  seoTitle: "",
  seoDescription: "",
  focusKeyword: "",
  noIndex: false,
  published: false,
  publishAtUtc: null,
};

const isScheduled = (p: BlogPostInput) => p.published && !!p.publishAtUtc && new Date(p.publishAtUtc) > new Date();
const state = (p: BlogPostInput) => (isScheduled(p) ? "scheduled" : p.published ? "published" : "draft");

/** A UTC time as the value of a datetime-local box, and back. */
const toLocal = (value: string | null) => {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

const toInput = ({ id: _id, createdAtUtc: _c, updatedAtUtc: _u, ...rest }: BlogPost): BlogPostInput => rest;

export function Ring({ value }: { value: number }) {
  const tone = value >= 80 ? "#22a559" : value >= 55 ? "#e6a100" : "#d64545";
  const length = 2 * Math.PI * 26;
  return (
    <svg width={64} height={64} viewBox="0 0 64 64" role="img" aria-label={`Score ${value} out of 100`}>
      <circle cx="32" cy="32" r="26" fill="none" stroke="var(--track)" strokeWidth="7" />
      <circle cx="32" cy="32" r="26" fill="none" stroke={tone} strokeWidth="7" strokeLinecap="round" strokeDasharray={`${(value / 100) * length} ${length}`} transform="rotate(-90 32 32)" />
      <text x="32" y="37" textAnchor="middle" fontSize="16" fontWeight="700" fill="var(--ink)">{value}</text>
    </svg>
  );
}

export function SerpPreview({ title, url, description }: { title: string; url: string; description: string }) {
  const clip = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 2)}…` : text);
  return (
    <div className="serp" aria-label="Search result preview">
      <div className="serp-site"><div><b>ACE Education (I)</b><small>{url}</small></div></div>
      <h4>{clip(title || "Untitled", 60)}</h4>
      <p>{description ? clip(description, 160) : "No description. Search engines will pick their own text from the page."}</p>
    </div>
  );
}

export function Meter({ value, min, max }: { value: number; min: number; max: number }) {
  const tone = value === 0 ? "bad" : value < min || value > max ? "warn" : "good";
  return (
    <div className="meter">
      <i><u className={tone} style={{ width: `${Math.min(100, (value / max) * 100)}%` }} /></i>
      <small>{value} / {max} characters</small>
    </div>
  );
}

const Field = ({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) => (
  <div className="fld">
    <label>{label}{children}</label>
    {hint}
  </div>
);

function Editor({ id, initial, onClose, onSaved }: { id?: string; initial: BlogPostInput; onClose: () => void; onSaved: () => void }) {
  const { toast } = useToast();
  const [p, setP] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const area = useRef<HTMLTextAreaElement>(null);
  const slug = slugify(p.slug || p.title);
  const current = { ...p, slug };
  const result = useMemo(() => scorePost({ ...p, slug }), [p, slug]);
  const set = <K extends keyof BlogPostInput>(key: K, value: BlogPostInput[K]) => setP((x) => ({ ...x, [key]: value }));
  const title = searchTitle(current);
  const description = p.seoDescription || p.excerpt || "";
  const url = `${DEFAULT_SITE_URL.replace(/^https?:\/\//, "")}/blog/${slug}`;

  /** Puts formatting around the selected words, or at the cursor. */
  function wrap(before: string, after = "") {
    const el = area.current;
    if (!el) return;
    const { selectionStart: a, selectionEnd: b, value } = el;
    const selected = value.slice(a, b) || "text";
    set("content", value.slice(0, a) + before + selected + after + value.slice(b));
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(a + before.length, a + before.length + selected.length);
    }, 0);
  }

  async function upload(file?: File) {
    if (!file) return;
    setError("");
    setBusy(true);
    try {
      set("coverImage", await uploadBlogImage(file));
    } catch (e) {
      setError(userMessage(e));
    }
    setBusy(false);
  }

  function leave() {
    if (JSON.stringify(p) !== JSON.stringify(initial) && !window.confirm("Leave without saving? What you wrote will be lost.")) return;
    onClose();
  }

  async function save(published: boolean) {
    if (!p.title.trim() || !p.content.trim()) return setError("A post needs a title and some content.");
    setError("");
    setBusy(true);
    try {
      await savePost({ ...current, published }, id);
      toast({ title: published ? (isScheduled({ ...p, published }) ? "Post scheduled" : "Post published") : "Draft saved" });
      onSaved();
      onClose();
    } catch (e) {
      setError(userMessage(e));
      setBusy(false);
    }
  }

  return (
    <div className="editor">
      <div className="adm-bar">
        <div>
          <button type="button" className="link-btn" onClick={leave}>← All posts</button>
          <h2>{id ? "Edit post" : "New post"}</h2>
        </div>
        <div className="row">
          <button type="button" className="btn small ghost" disabled={busy} onClick={() => save(false)}>Save as draft</button>
          <button type="button" className="btn small" disabled={busy} onClick={() => save(true)}>
            {p.publishAtUtc && new Date(p.publishAtUtc) > new Date() ? "Schedule post" : p.published ? "Update" : "Publish now"}
          </button>
        </div>
      </div>
      {error && <InlineAlert variant="error" className="mb-4">{error}</InlineAlert>}
      <div className="editor-grid">
        <div className="adm-form">
          <Field label="Title *"><input placeholder="e.g. 5 phonics games to play at home" value={p.title} maxLength={200} onChange={(e) => set("title", e.target.value)} /></Field>
          <Field label="URL slug" hint={<small className="hint">Address: /blog/{slug}</small>}>
            <input value={p.slug} maxLength={100} placeholder="Made from the title" onChange={(e) => set("slug", e.target.value)} />
          </Field>
          <div className="two">
            <Field label="Category"><input placeholder="e.g. Phonics" value={p.category ?? ""} maxLength={60} onChange={(e) => set("category", e.target.value)} /></Field>
            <Field label="Publish date" hint={<small className="hint">Empty publishes immediately. Your local time.</small>}>
              <input type="datetime-local" value={toLocal(p.publishAtUtc)} onChange={(e) => set("publishAtUtc", e.target.value ? new Date(e.target.value).toISOString() : null)} />
            </Field>
          </div>
          <Field label="Cover picture" hint={<small className="hint">JPG, PNG, WebP or GIF, up to 2 MB. 1200×630 works well.</small>}>
            <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" disabled={busy} onChange={(e) => upload(e.target.files?.[0])} />
          </Field>
          {p.coverImage && (
            <div className="og">
              <img src={blogImageUrl(p.coverImage)} alt="Cover" />
              <div><button type="button" className="link-btn" onClick={() => set("coverImage", "")}>Remove picture</button></div>
            </div>
          )}
          <Field label="Short summary"><textarea placeholder="One or two lines shown on the blog list" rows={3} maxLength={400} value={p.excerpt ?? ""} onChange={(e) => set("excerpt", e.target.value)} /></Field>
          <div className="fld">
            <label htmlFor="post-content">Article *</label>
            <div className="toolbar" role="toolbar" aria-label="Formatting">
              <button type="button" onClick={() => wrap("## ")}>H2</button>
              <button type="button" onClick={() => wrap("### ")}>H3</button>
              <button type="button" onClick={() => wrap("**", "**")}><b>B</b></button>
              <button type="button" onClick={() => wrap("- ")}>• List</button>
              <button type="button" onClick={() => wrap("[", "](/courses)")}>Link</button>
              <span>{words(p.content)} words · {readMins(p.content)} min read</span>
            </div>
            <textarea placeholder="Write the article. Use ## for headings and - for lists." id="post-content" ref={area} rows={22} maxLength={60000} value={p.content} onChange={(e) => set("content", e.target.value)} />
            <small className="hint">Leave a blank line between paragraphs. “### A question?” headings can appear as FAQs in search results.</small>
          </div>
        </div>
        <aside className="seo-panel">
          <Card title="SEO analysis" action={<Ring value={result.score} />}>
            <Field label="Focus keyword" hint={<small className="hint">e.g. “phonics classes for kids”</small>}>
              <input placeholder="e.g. online phonics classes" value={p.focusKeyword ?? ""} maxLength={100} onChange={(e) => set("focusKeyword", e.target.value)} />
            </Field>
            <h5>Search preview</h5>
            <SerpPreview title={title} url={url} description={description} />
            <Field label="SEO title" hint={<Meter value={title.length} min={30} max={60} />}>
              <input value={p.seoTitle ?? ""} maxLength={200} placeholder={title} onChange={(e) => set("seoTitle", e.target.value)} />
            </Field>
            <Field label="Meta description" hint={<Meter value={description.length} min={90} max={160} />}>
              <textarea rows={3} maxLength={300} value={p.seoDescription ?? ""} placeholder={p.excerpt ?? ""} onChange={(e) => set("seoDescription", e.target.value)} />
            </Field>
            <h5>Checklist</h5>
            <ul className="ck-list">
              {result.checks.map((c) => (
                <li key={c.label} className={c.level}>
                  <span aria-hidden="true">{c.level === "good" ? "✓" : c.level === "warn" ? "!" : "✕"}</span>
                  <div>{c.label}{c.level !== "good" && <small>{c.tip}</small>}</div>
                </li>
              ))}
            </ul>
            <label className="chk"><input type="checkbox" checked={p.noIndex} onChange={(e) => set("noIndex", e.target.checked)} /> Hide from search engines</label>
          </Card>
        </aside>
      </div>
    </div>
  );
}

export function BlogAdmin() {
  const { toast } = useToast();
  const { data: posts, loading, error, reload } = useApiData<BlogPost[]>(listPosts, []);
  const location = useLocation();
  const navigate = useNavigate();
  // The SEO Center hands a starting draft over through the router.
  const [editing, setEditing] = useState<{ id?: string; post: BlogPostInput } | null>(() => {
    const draft = (location.state as { draft?: Partial<BlogPostInput> } | null)?.draft;
    return draft ? { post: { ...blank, ...draft } } : null;
  });
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState("new");
  const scored = useMemo(() => posts.map((post) => ({ post, seo: scorePost(post) })), [posts]);

  if (editing) {
    return (
      <Editor
        id={editing.id}
        initial={editing.post}
        onClose={() => {
          setEditing(null);
          navigate(".", { replace: true, state: null });
        }}
        onSaved={reload}
      />
    );
  }

  const needle = query.trim().toLowerCase();
  const rows = scored.filter(({ post }) => (status === "all" || state(post) === status) && (!needle || `${post.title} ${post.slug} ${post.focusKeyword ?? ""}`.toLowerCase().includes(needle)));
  if (sort === "seo") rows.sort((a, b) => a.seo.score - b.seo.score);
  if (sort === "words") rows.sort((a, b) => b.seo.wc - a.seo.wc);
  const count = (s: string) => posts.filter((p) => state(p) === s).length;
  const average = scored.length ? Math.round(scored.reduce((a, r) => a + r.seo.score, 0) / scored.length) : 0;
  const weak = scored.filter((r) => r.seo.score < 55).length;

  async function run(action: () => Promise<unknown>, done: string) {
    try {
      await action();
      toast({ title: done });
      reload();
    } catch (e) {
      toast({ title: userMessage(e), variant: "error" });
    }
  }

  return (
    <div>
      <div className="adm-bar">
        <div />
        <button type="button" className="btn small" onClick={() => setEditing({ post: blank })}>+ New post</button>
      </div>
      {error && <InlineAlert variant="error" className="mb-4">{error}</InlineAlert>}
      <div className="stats">
        <Stat icon={<FileText size={18} />} label="Total posts" value={posts.length} />
        <Stat icon={<CheckCircle2 size={18} />} label="Published" value={count("published")} sub={`${count("scheduled")} scheduled · ${count("draft")} drafts`} />
        <Stat icon={<Gauge size={18} />} label="Average SEO score" value={average} sub="out of 100" />
        <Stat icon={<AlertTriangle size={18} />} label="Need SEO work" value={weak} tone={weak ? "hot" : ""} sub="score under 55" />
      </div>
      <Card title="Blog posts">
        <div className="filters">
          <input type="search" placeholder="Search title, slug or keyword…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search posts" />
          <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status">
            <option value="all">All statuses</option>
            <option value="published">Published</option>
            <option value="scheduled">Scheduled</option>
            <option value="draft">Drafts</option>
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
            <option value="new">Newest first</option>
            <option value="seo">Lowest SEO score</option>
            <option value="words">Longest</option>
          </select>
        </div>
        {loading ? (
          <Loading />
        ) : error && !posts.length ? null : !posts.length ? (
          <Empty icon={PenLine} title="No posts yet" description="Click “New post” to write your first one." />
        ) : !rows.length ? (
          <Empty icon={SearchX} title="No posts match" />
        ) : (
          <div className="tbl-wrap">
            <table className="tbl">
              <thead>
                <tr><th>Post</th><th>Status</th><th>Words</th><th>SEO</th><th>Updated</th><th /></tr>
              </thead>
              <tbody>
                {rows.map(({ post, seo }) => (
                  <tr key={post.id}>
                    <td>
                      <button type="button" className="link-btn" onClick={() => setEditing({ id: post.id, post: toInput(post) })}><b>{post.title}</b></button>
                      <small>/blog/{post.slug}</small>
                    </td>
                    <td data-label="Status"><Pill tone={post.published ? (isScheduled(post) ? "amber" : "green") : "gray"}>{state(post)}</Pill></td>
                    <td data-label="Words">{seo.wc}</td>
                    <td data-label="SEO"><Pill tone={TONE[grade(seo.score)]}>{seo.score}</Pill></td>
                    <td data-label="Updated">{formatDate(post.updatedAtUtc ?? post.createdAtUtc)}</td>
                    <td className="acts">
                      {state(post) === "published" && <a className="btn small ghost" href={`/blog/${post.slug}`} target="_blank" rel="noreferrer">View</a>}
                      <button
                        type="button"
                        className="btn small ghost"
                        onClick={() => run(() => savePost({ ...toInput(post), published: !post.published, publishAtUtc: null }, post.id), post.published ? "Post unpublished" : "Post published")}
                      >
                        {post.published ? "Unpublish" : "Publish"}
                      </button>
                      <button type="button" className="btn small danger" onClick={() => window.confirm(`Delete "${post.title}"? This cannot be undone.`) && run(() => deletePost(post.id), "Post deleted")}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
