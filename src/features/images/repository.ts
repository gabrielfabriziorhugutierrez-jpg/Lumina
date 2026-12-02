import type { SupabaseClient } from "@supabase/supabase-js";
import type { ImageRow, ImageWithRelations, Paginated, Tag } from "@/types";
import { hasActiveFilters, type ImageFilters } from "./filters";

export class RepositoryError extends Error {}

type Raw = ImageRow & {
  profiles: ImageWithRelations["profiles"];
  categories: ImageWithRelations["categories"];
  image_tags: { tags: Tag | null }[];
};

const selectFor = (f: ImageFilters) =>
  [
    "*",
    "profiles!images_user_id_fkey!inner(username,display_name,avatar_url)",
    f.category ? "categories!inner(id,name,slug)" : "categories(id,name,slug)",
    f.tag ? "image_tags!inner(tags!inner(id,name,slug))" : "image_tags(tags(id,name,slug))",
  ].join(",");

const normalize = ({ image_tags, ...row }: Raw): ImageWithRelations => ({
  ...row,
  tags: (image_tags ?? []).map((t) => t.tags).filter((t): t is Tag => !!t),
});

/** Acceso a datos de imágenes. No contiene reglas de negocio (ver ImageService). */
export class ImageRepository {
  constructor(private readonly db: SupabaseClient) {}

  async list(f: ImageFilters = {}): Promise<Paginated<ImageWithRelations>> {
    const page = f.page ?? 1;
    const size = f.pageSize ?? 24;
    const filtered = hasActiveFilters(f);
    if (f.sort === "trending" && !filtered) return this.trending(page, size);

    let q = this.db.from("images").select(selectFor(f)).eq("status", "published");
    if (f.userId) q = q.eq("user_id", f.userId);
    if (f.q) q = q.textSearch("search", f.q, { type: "websearch", config: "simple" });
    if (f.category) q = q.eq("categories.slug", f.category);
    if (f.tag) q = q.eq("image_tags.tags.slug", f.tag);
    if (f.author) q = q.eq("profiles.username", f.author);
    if (f.from) q = q.gte("created_at", `${f.from}T00:00:00Z`);
    if (f.to) q = q.lte("created_at", `${f.to}T23:59:59Z`);

    if (f.sort === "popular" || f.sort === "trending") q = q.order("popularity", { ascending: false });
    else if (f.sort === "downloads") q = q.order("downloads_count", { ascending: false });
    q = q.order("created_at", { ascending: false });

    const from = (page - 1) * size;
    const { data, error } = await q.range(from, from + size); // size+1 filas para saber si hay más
    if (error) throw new RepositoryError(error.message);
    const rows = ((data ?? []) as unknown as Raw[]).map(normalize);
    return { items: rows.slice(0, size), page, hasMore: rows.length > size };
  }

  private async trending(page: number, size: number): Promise<Paginated<ImageWithRelations>> {
    const { data, error } = await this.db.rpc("trending_images", {
      p_days: 7, p_limit: size + 1, p_offset: (page - 1) * size,
    });
    if (error) throw new RepositoryError(error.message);
    const ids = ((data ?? []) as { id: string }[]).map((r) => r.id);
    const items = await this.byIds(ids);
    return { items: items.slice(0, size), page, hasMore: ids.length > size };
  }

  /** Hidrata ids conservando el orden recibido (RLS filtra lo no visible). */
  async byIds(ids: string[]): Promise<ImageWithRelations[]> {
    if (!ids.length) return [];
    const { data, error } = await this.db.from("images").select(selectFor({})).in("id", ids);
    if (error) throw new RepositoryError(error.message);
    const map = new Map(((data ?? []) as unknown as Raw[]).map((r) => [r.id, normalize(r)]));
    return ids.map((id) => map.get(id)).filter((x): x is ImageWithRelations => !!x);
  }

  async findById(id: string): Promise<ImageWithRelations | null> {
    const { data, error } = await this.db.from("images").select(selectFor({})).eq("id", id).maybeSingle();
    if (error) throw new RepositoryError(error.message);
    return data ? normalize(data as unknown as Raw) : null;
  }

  async favorites(userId: string, page: number, size = 24): Promise<Paginated<ImageWithRelations>> {
    const from = (page - 1) * size;
    const { data, error } = await this.db
      .from("favorites").select("image_id").eq("user_id", userId)
      .order("created_at", { ascending: false }).range(from, from + size);
    if (error) throw new RepositoryError(error.message);
    const ids = (data ?? []).map((r: { image_id: string }) => r.image_id);
    return { items: await this.byIds(ids.slice(0, size)), page, hasMore: ids.length > size };
  }

  async collectionImages(collectionId: string, page: number, size = 24): Promise<Paginated<ImageWithRelations>> {
    const from = (page - 1) * size;
    const { data, error } = await this.db
      .from("collection_images").select("image_id").eq("collection_id", collectionId)
      .order("added_at", { ascending: false }).range(from, from + size);
    if (error) throw new RepositoryError(error.message);
    const ids = (data ?? []).map((r: { image_id: string }) => r.image_id);
    return { items: await this.byIds(ids.slice(0, size)), page, hasMore: ids.length > size };
  }

  async isFavorite(userId: string, imageId: string) {
    const { data } = await this.db.from("favorites").select("image_id").eq("user_id", userId).eq("image_id", imageId).maybeSingle();
    return !!data;
  }

  async create(input: Record<string, unknown>): Promise<string> {
    const { data, error } = await this.db.from("images").insert(input).select("id").single();
    if (error) throw new RepositoryError(error.message);
    return data.id as string;
  }

  async update(id: string, patch: Record<string, unknown>) {
    const { error } = await this.db.from("images").update(patch).eq("id", id);
    if (error) throw new RepositoryError(error.message);
  }

  async remove(id: string) {
    const { error } = await this.db.from("images").delete().eq("id", id);
    if (error) throw new RepositoryError(error.message);
  }

  async setTags(imageId: string, tags: { name: string; slug: string }[]) {
    const del = await this.db.from("image_tags").delete().eq("image_id", imageId);
    if (del.error) throw new RepositoryError(del.error.message);
    if (!tags.length) return;
    const up = await this.db.from("tags").upsert(tags, { onConflict: "slug", ignoreDuplicates: true });
    if (up.error) throw new RepositoryError(up.error.message);
    const { data, error } = await this.db.from("tags").select("id").in("slug", tags.map((t) => t.slug));
    if (error) throw new RepositoryError(error.message);
    const rows = (data ?? []).map((t: { id: number }) => ({ image_id: imageId, tag_id: t.id }));
    const ins = await this.db.from("image_tags").insert(rows);
    if (ins.error) throw new RepositoryError(ins.error.message);
  }
}
