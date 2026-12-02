import { z } from "zod";

export const ALLOWED_MIME = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"] as const;
export const ALLOWED_FORMATS = ["jpeg", "png", "webp", "gif", "avif"] as const;

export const imageMetaSchema = z.object({
  title: z.string().trim().min(3, "Mínimo 3 caracteres").max(120, "Máximo 120 caracteres"),
  description: z.string().trim().max(2000, "Máximo 2000 caracteres"),
  categoryId: z.string().regex(/^\d*$/, "Categoría inválida"),
  tags: z.string().max(300, "Demasiadas etiquetas"),
  downloadPermission: z.enum(["public", "authenticated", "owner"]),
});
export type ImageMetaValues = z.infer<typeof imageMetaSchema>;

export const DOWNLOAD_PERMISSION_LABEL = {
  public: "Cualquiera puede descargar",
  authenticated: "Solo usuarios registrados",
  owner: "Solo yo",
} as const;
