import { apiFetch } from "@/lib/api";

export interface ApiClassLinkJoin {
  sessionId: string;
  /** Null when nobody added a link: the class runs in the built-in classroom. */
  url: string | null;
  /** The class's own teacher, who ends the class from the portal. */
  isHost: boolean;
}

/** Saves a class's meeting link; a blank link removes it. `repeatForBatch` covers the batch's next 30 days too.
 *  `sentToParent` is set for a demo's new link: false means staff must send it themselves. */
export const saveClassLink = (sessionId: string, link: string, repeatForBatch: boolean) =>
  apiFetch<{ link: string | null; classCount: number; sentToParent?: boolean | null }>(`/api/class-links/sessions/${sessionId}`, {
    method: "PUT",
    body: JSON.stringify({ link, repeatForBatch }),
  });

export const classLinkJoin = (sessionId: string) =>
  apiFetch<ApiClassLinkJoin>(`/api/class-links/sessions/${sessionId}/join`, { method: "POST" });

export const classLinkGuestJoin = (token: string) =>
  apiFetch<ApiClassLinkJoin>("/api/class-links/guest-join", { method: "POST", body: JSON.stringify({ token }) });
