"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { fail, done, type ActionState } from "@/lib/action-state";
import { imageMetaSchema, type ImageMetaValues } from "./schemas";
import { ImageService, ServiceError } from "./service";

async function context() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase.from("profiles").select("id, role_id").eq("id", user.id).single();
  return profile ? { supabase, viewer: { id: profile.id as string, role_id: profile.role_id as number } } : null;
}

export async function updateImageAction(id: string, values: ImageMetaValues): Promise<ActionState> {
  const parsed = imageMetaSchema.safeParse(values);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Datos inválidos");
  const ctx = await context();
  if (!ctx) return fail("Debes iniciar sesión.");
  try {
    await new ImageService(ctx.supabase).update(id, ctx.viewer, parsed.data);
  } catch (e) {
    return fail(e instanceof ServiceError ? e.message : "No pudimos guardar los cambios.");
  }
  revalidatePath(`/images/${id}`);
  redirect(`/images/${id}`);
}

export async function deleteImageAction(id: string): Promise<ActionState> {
  const ctx = await context();
  if (!ctx) return fail("Debes iniciar sesión.");
  try {
    await new ImageService(ctx.supabase).delete(id, ctx.viewer);
  } catch (e) {
    return fail(e instanceof ServiceError ? e.message : "No pudimos eliminar la imagen.");
  }
  revalidatePath("/", "layout");
  redirect("/");
}

export async function toggleFavoriteAction(imageId: string): Promise<ActionState> {
  const ctx = await context();
  if (!ctx) return fail("Inicia sesión para guardar favoritos.");
  const { supabase, viewer } = ctx;
  const existing = await supabase.from("favorites").select("image_id").eq("user_id", viewer.id).eq("image_id", imageId).maybeSingle();
  const res = existing.data
    ? await supabase.from("favorites").delete().eq("user_id", viewer.id).eq("image_id", imageId)
    : await supabase.from("favorites").insert({ user_id: viewer.id, image_id: imageId });
  if (res.error) return fail("No pudimos actualizar tus favoritos.");
  revalidatePath("/favorites");
  return { ...done(), favorited: !existing.data };
}
