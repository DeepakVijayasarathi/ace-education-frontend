/** Public blog: the list of articles and one article. */
import { Link, useParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useApiData } from "@/api/hooks";
import { blogImageUrl, getPublishedPost, listPublishedPosts, type BlogPost } from "@/api/blog";
import { formatDate } from "@/lib/utils";
import { Markdown, faqs } from "./markdown";
import { DEFAULT_SITE_URL, SITE_NAME } from "./seo";
import { HEADING, Mark, SiteLayout, YELLOW_BUTTON } from "./site";

const date = (post: BlogPost) => formatDate(post.publishAtUtc ?? post.createdAtUtc);
const Loading = () => <Loader2 className="mx-auto my-16 h-6 w-6 animate-spin text-brand-primary" aria-label="Loading" />;

export function BlogList() {
  const { data: posts, loading, error } = useApiData<BlogPost[]>(listPublishedPosts, []);
  return (
    <SiteLayout>
      <section className="mx-auto max-w-6xl px-6 py-14">
        <h1 className={HEADING}>
          <Mark>Tips for parents</Mark> on reading and learning
        </h1>
        {loading ? (
          <Loading />
        ) : !posts.length ? (
          <p className="mt-8 text-center text-brand-ink/70">{error ? "The articles could not be loaded. Please try again shortly." : "Our first article is on its way."}</p>
        ) : (
          <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <li key={post.id}>
                <Link to={`/blog/${post.slug}`} className="flex h-full flex-col overflow-hidden rounded-2xl border border-brand-yellow bg-brand-cream transition-shadow hover:shadow-lg">
                  {post.coverImage && <img src={blogImageUrl(post.coverImage)} alt="" loading="lazy" className="aspect-[16/9] w-full object-cover" />}
                  <div className="flex flex-1 flex-col p-5">
                    <small className="text-xs text-brand-ink/60">{[post.category, date(post)].filter(Boolean).join(" · ")}</small>
                    <h2 className="mt-2 text-lg font-semibold">{post.title}</h2>
                    {post.excerpt && <p className="mt-2 text-sm text-brand-ink/70">{post.excerpt}</p>}
                    <span className="mt-auto pt-4 text-sm font-semibold text-brand-primary">Read article →</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </SiteLayout>
  );
}

export function BlogArticle() {
  const { slug = "" } = useParams();
  // Remounts for each article, so one is never shown under another's address.
  return <Article key={slug} slug={slug} />;
}

function Article({ slug }: { slug: string }) {
  const { data: post, loading } = useApiData<BlogPost | null>(() => getPublishedPost(slug), null);
  const questions = post ? faqs(post.content) : [];
  const image = post?.coverImage ? blogImageUrl(post.coverImage) : undefined;

  const seo = post
    ? {
        title: post.seoTitle || `${post.title} | ${SITE_NAME}`,
        description: post.seoDescription || post.excerpt || undefined,
        image,
        noIndex: post.noIndex,
        type: "article" as const,
        jsonLd: [
          {
            "@context": "https://schema.org",
            "@type": "BlogPosting",
            headline: post.title,
            datePublished: post.publishAtUtc ?? post.createdAtUtc,
            dateModified: post.updatedAtUtc ?? post.createdAtUtc,
            author: { "@type": "Organization", name: SITE_NAME, url: DEFAULT_SITE_URL },
            ...(image ? { image } : {}),
          },
          ...(questions.length
            ? [
                {
                  "@context": "https://schema.org",
                  "@type": "FAQPage",
                  mainEntity: questions.map((q) => ({ "@type": "Question", name: q.question, acceptedAnswer: { "@type": "Answer", text: q.answer } })),
                },
              ]
            : []),
        ],
      }
    : { title: `Article | ${SITE_NAME}`, noIndex: !loading };

  return (
    <SiteLayout seo={seo}>
      <article className="mx-auto max-w-3xl px-6 py-12">
        <Link to="/blog" className="text-sm font-medium text-brand-primary hover:underline">
          ← All articles
        </Link>
        {loading ? (
          <Loading />
        ) : !post ? (
          <p className="mt-8 text-brand-ink/70">This article is not available.</p>
        ) : (
          <>
            <h1 className="mt-4 text-3xl font-semibold leading-tight sm:text-4xl">{post.title}</h1>
            <small className="mt-3 block text-brand-ink/60">{[post.category, date(post)].filter(Boolean).join(" · ")}</small>
            {image && <img src={image} alt="" className="mt-6 w-full rounded-2xl" />}
            <div className="mt-4 text-[15px]">
              <Markdown text={post.content} />
            </div>
            <div className="mt-10 rounded-2xl border border-brand-yellow bg-brand-cream p-6 text-center">
              <p className="font-semibold">Would your child enjoy learning with us?</p>
              <Link to="/enroll" className={`${YELLOW_BUTTON} mt-4`}>
                Enroll Now
              </Link>
            </div>
          </>
        )}
      </article>
    </SiteLayout>
  );
}
