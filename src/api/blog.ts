import { apiFetch } from "@/lib/api";

export interface BlogPostInput {
  title: string;
  slug: string;
  category: string | null;
  excerpt: string | null;
  content: string;
  coverImage: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  focusKeyword: string | null;
  noIndex: boolean;
  published: boolean;
  publishAtUtc: string | null;
}

export interface BlogPost extends BlogPostInput {
  id: string;
  createdAtUtc: string;
  updatedAtUtc: string | null;
}

export const listPublishedPosts = () => apiFetch<BlogPost[]>("/api/public/blog");
export const getPublishedPost = (slug: string) => apiFetch<BlogPost>(`/api/public/blog/${encodeURIComponent(slug)}`);
export const listPosts = () => apiFetch<BlogPost[]>("/api/blog");

export const savePost = (post: BlogPostInput, id?: string) =>
  apiFetch<BlogPost>(id ? `/api/blog/${id}` : "/api/blog", { method: id ? "PUT" : "POST", body: JSON.stringify(post) });

export const deletePost = (id: string) => apiFetch<void>(`/api/blog/${id}`, { method: "DELETE" });

export async function uploadBlogImage(file: File): Promise<string> {
  const body = new FormData();
  body.append("file", file);
  return (await apiFetch<{ path: string }>("/api/blog/images", { method: "POST", body })).path;
}

/** Uploaded pictures are served by the API; website files and full web addresses are used as they are. */
export function blogImageUrl(path: string): string {
  if (!path.startsWith("/api/")) return path;
  return `${(import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "")}${path}`;
}
