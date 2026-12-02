const TAGS = /<[^>]*>/g;
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

/** Texto de una línea: sin HTML, sin caracteres de control, espacios colapsados. */
export const sanitizeLine = (v: string) =>
  v.replace(TAGS, "").replace(CONTROL, "").replace(/\s+/g, " ").trim();

/** Texto multilínea: conserva saltos de línea. React ya escapa al renderizar; esto es defensa en profundidad. */
export const sanitizeMultiline = (v: string) =>
  v.replace(TAGS, "").replace(CONTROL, "").replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();

export const slugify = (v: string) =>
  v
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);

/** "Paisaje, Montaña, paisaje" → [{name:"paisaje",slug:"paisaje"},{name:"montaña",slug:"montana"}] */
export function parseTags(raw: string, max = 10): { name: string; slug: string }[] {
  const seen = new Map<string, { name: string; slug: string }>();
  for (const part of raw.split(",")) {
    const name = sanitizeLine(part).toLowerCase().slice(0, 30);
    const slug = slugify(name);
    if (name && slug && !seen.has(slug)) seen.set(slug, { name, slug });
    if (seen.size >= max) break;
  }
  return [...seen.values()];
}
