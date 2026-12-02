import { sanitizeLine, slugify } from "@/lib/sanitize";

export type ImageSort = "recent" | "popular" | "trending" | "downloads";
export interface ImageFilters {
  q?: string; category?: string; tag?: string; author?: string;
  from?: string; to?: string; sort?: ImageSort; page?: number; pageSize?: number; userId?: string;
}
type Raw = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const DATE = /^\d{4}-\d{2}-\d{2}$/;
export const SORTS: { value: ImageSort; label: string }[] = [
  { value: "recent", label: "Recientes" },
  { value: "popular", label: "Más populares" },
  { value: "trending", label: "Tendencias" },
  { value: "downloads", label: "Más descargadas" },
];

/** Convierte searchParams de la URL en filtros saneados y acotados. */
export function parseFilters(raw: Raw, defaultSort: ImageSort = "recent"): ImageFilters {
  const sort = one(raw.sort) as ImageSort;
  const page = Number.parseInt(one(raw.page), 10);
  const author = one(raw.author).toLowerCase();
  return {
    q: sanitizeLine(one(raw.q)).slice(0, 100) || undefined,
    category: slugify(one(raw.category)) || undefined,
    tag: slugify(one(raw.tag)) || undefined,
    author: /^[a-z0-9_]{3,30}$/.test(author) ? author : undefined,
    from: DATE.test(one(raw.from)) ? one(raw.from) : undefined,
    to: DATE.test(one(raw.to)) ? one(raw.to) : undefined,
    sort: SORTS.some((s) => s.value === sort) ? sort : defaultSort,
    page: Number.isFinite(page) ? Math.min(Math.max(page, 1), 500) : 1,
  };
}

export const hasActiveFilters = (f: ImageFilters) =>
  !!(f.q || f.category || f.tag || f.author || f.from || f.to || f.userId);
