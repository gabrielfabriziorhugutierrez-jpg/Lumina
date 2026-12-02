import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { serverEnv } from "@/lib/env";
import { ALLOWED_MIME, imageMetaSchema } from "@/features/images/schemas";
import { ImageService, ServiceError } from "@/features/images/service";
import { ImageValidationError } from "@/features/images/processing";

export const runtime = "nodejs";
export const maxDuration = 30;

const err = (error: string, status: number) => NextResponse.json({ error }, { status });

/** POST /api/images — multipart: file + metadatos. Valida, optimiza a WebP y publica. */
export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return err("No autenticado", 401);

  let form: FormData;
  try { form = await request.formData(); } catch { return err("Solicitud inválida", 400); }

  const file = form.get("file");
  if (!(file instanceof File)) return err("Falta el archivo", 400);
  if (file.size > serverEnv().MAX_UPLOAD_MB * 1024 * 1024) return err(`El archivo supera ${serverEnv().MAX_UPLOAD_MB} MB`, 413);
  if (!(ALLOWED_MIME as readonly string[]).includes(file.type)) return err("Tipo de archivo no permitido", 415);

  const meta = imageMetaSchema.safeParse({
    title: form.get("title") ?? "",
    description: form.get("description") ?? "",
    categoryId: form.get("categoryId") ?? "",
    tags: form.get("tags") ?? "",
    downloadPermission: form.get("downloadPermission") ?? "authenticated",
  });
  if (!meta.success) return err(meta.error.issues[0]?.message ?? "Datos inválidos", 422);

  try {
    const id = await new ImageService(supabase).create(user.id, Buffer.from(await file.arrayBuffer()), meta.data);
    return NextResponse.json({ id }, { status: 201 });
  } catch (e) {
    if (e instanceof ImageValidationError) return err(e.message, 415);
    if (e instanceof ServiceError) return err(e.message, e.status);
    console.error("upload failed", e);
    return err("No pudimos publicar la imagen. ¿Tu cuenta está activa?", 500);
  }
}
