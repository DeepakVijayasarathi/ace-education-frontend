import { apiEnabled } from "@/lib/api";
import type { ClassSession } from "@/types";

/** A meeting link can be added or changed until the class is over. */
export const canSetClassLink = (session: ClassSession) =>
  apiEnabled() && (session.status === "scheduled" || session.status === "demo");
