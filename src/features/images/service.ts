import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { parseTags, sanitizeLine, sanitizeMultiline } from "@/lib/sanitize";
import type { ImageWithRelations, Viewer } from "@/types";
import { canManage, canDownload } from "./permissions";
import { processImage } from "./processing";
import { ImageRepository } from "./repository";
import type { ImageFilters } from "./filters";
import type { ImageMetaValues } from "./schemas";

export class ServiceError extends Error {
  constructor(message: string, readonly status = 400) { super(message); }
}

/** Reglas de negocio de imágenes: sanea, valida permisos y orquesta Storage + BD. */
export class ImageService {
  readonly repo: ImageRepository;
  constructor(private readonly db: SupabaseClient) { this.repo = new ImageRepository(db); }

  feed(filters: ImageFilters) { return this.repo.list(filters); }

  private cleanMeta(m: ImageMetaValues) {
    return {
      title: sanitizeLine(m.title),
      description: sanitizeMultiline(m.description) || null,
      category_id: m.categoryId ? Number(m.categoryId) : null,
      download_permission: m.downloadPermission,
    };
  }

  async create(userId: string, file: Buffer, meta: ImageMetaValues): Promise<string> {
    const processed = await processImage(file);
    const name = `users/${userId}/${crypto.randomUUID()}.webp`;
    const opts = (cache: string) => ({ contentType: "image/webp", cacheControl: cache, upsert: false });

    const up1 = await this.db.storage.from("uploads").upload(name, processed.original, opts("3600"));
    if (up1.error) throw new ServiceError("No se pudo guardar la imagen.", 500);
    const up2 = await this.db.storage.from("previews").upload(name, processed.preview, opts("31536000"));
    if (up2.error) {
      await this.db.storage.from("uploads").remove([name]);
      throw new ServiceError("No se pudo guardar la vista previa.", 500);
    }
    try {
      const id = await this.repo.create({
        ...this.cleanMeta(meta),
        user_id: userId,
        storage_path: name,
        preview_path: name,
        width: processed.width,
        height: processed.height,
        size_bytes: processed.original.length,
        mime_type: "image/webp",
      });
      await this.repo.setTags(id, parseTags(meta.tags));
      return id;
    } catch (e) {
      await Promise.all([this.db.storage.from("uploads").remove([name]), this.db.storage.from("previews").remove([name])]);
      throw e;
    }
  }

  async update(id: string, viewer: Viewer, meta: ImageMetaValues) {
    const image = await this.repo.findById(id);
    if (!image) throw new ServiceError("Imagen no encontrada.", 404);
    if (!canManage(image, viewer)) throw new ServiceError("No tienes permiso.", 403);
    await this.repo.update(id, this.cleanMeta(meta));
    await this.repo.setTags(id, parseTags(meta.tags));
  }

  async delete(id: string, viewer: Viewer) {
    const image = await this.repo.findById(id);
    if (!image) throw new ServiceError("Imagen no encontrada.", 404);
    if (!canManage(image, viewer)) throw new ServiceError("No tienes permiso.", 403);
    await this.repo.remove(id);
    // service role: un moderador puede borrar archivos de otro usuario
    const admin = createAdminClient();
    await Promise.all([
      admin.storage.from("uploads").remove([image.storage_path]),
      admin.storage.from("previews").remove([image.preview_path]),
    ]);
  }

  async detail(id: string, viewer: Viewer | null): Promise<{
    image: ImageWithRelations; isFavorite: boolean; download: ReturnType<typeof canDownload>; manageable: boolean;
  } | null> {
    const image = await this.repo.findById(id);
    if (!image) return null;
    return {
      image,
      isFavorite: viewer ? await this.repo.isFavorite(viewer.id, id) : false,
      download: canDownload(image, viewer),
      manageable: canManage(image, viewer),
    };
  }
}
