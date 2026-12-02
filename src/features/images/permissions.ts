import type { ImageRow, Viewer } from "@/types";
import { ROLE } from "@/types";

export const isStaff = (v: Viewer | null) => !!v && v.role_id >= ROLE.moderator;

export const canManage = (image: Pick<ImageRow, "user_id">, v: Viewer | null) =>
  !!v && (v.id === image.user_id || isStaff(v));

export type DownloadDecision = "ok" | "login" | "forbidden";

/** Decide si un visitante puede descargar el original. */
export function canDownload(
  image: Pick<ImageRow, "user_id" | "download_permission" | "status">,
  v: Viewer | null,
): DownloadDecision {
  if (isStaff(v) || v?.id === image.user_id) return "ok";
  if (image.status !== "published") return "forbidden";
  switch (image.download_permission) {
    case "public": return "ok";
    case "authenticated": return v ? "ok" : "login";
    default: return v ? "forbidden" : "login";
  }
}
