import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { slugify } from "@/lib/sanitize";
import { canDownload } from "@/features/images/permissions";

export const runtime = "nodejs";

/**
 * GET /api/images/:id/download
 * Verifica permisos → registra la descarga → redirige a una URL firmada de 60 s del bucket privado.
 * Usar <a href> (no <Link>): el prefetch contaría descargas falsas.
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) return NextResponse.json({ error: "ID inválido" }, { status: 400 });

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: image } = await supabase
    .from("images").select("id, user_id, title, storage_path, download_permission, status").eq("id", id).maybeSingle();
  if (!image) return NextResponse.json({ error: "No encontrada" }, { status: 404 });

  let viewer = null;
  if (user) {
    const { data: p } = await supabase.from("profiles").select("id, role_id").eq("id", user.id).single();
    viewer = p ? { id: p.id as string, role_id: p.role_id as number } : null;
  }

  const decision = canDownload(image, viewer);
  if (decision === "login") {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", `/images/${id}`);
    return NextResponse.redirect(url);
  }
  if (decision === "forbidden") return NextResponse.json({ error: "Sin permiso para descargar" }, { status: 403 });

  const admin = createAdminClient();
  const filename = `${slugify(image.title) || "imagen"}.webp`;
  const { data: signed, error } = await admin.storage.from("uploads").createSignedUrl(image.storage_path, 60, { download: filename });
  if (error || !signed) return NextResponse.json({ error: "No se pudo generar la descarga" }, { status: 500 });

  await admin.from("downloads").insert({ image_id: image.id, user_id: viewer?.id ?? null });
  const res = NextResponse.redirect(signed.signedUrl, 302);
  res.headers.set("Cache-Control", "no-store");
  return res;
}
