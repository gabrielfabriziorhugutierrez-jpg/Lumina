"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { fail, done, type ActionState } from "@/lib/action-state";
import { sanitizeLine, sanitizeMultiline } from "@/lib/sanitize";

const uuid = z.string().uuid();

async function authed() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return user ? { supabase, userId: user.id } : null;
}

export async function createCollectionAction(formData: FormData): Promise<void> {
  const ctx = await authed();
  if (!ctx) redirect("/login?next=/collections");
  const name = sanitizeLine(String(formData.get("name") ?? ""));
  if (name.length < 2 || name.length > 60) throw new Error("El nombre debe tener entre 2 y 60 caracteres.");
  const { error } = await ctx.supabase.from("collections").insert({
    user_id: ctx.userId,
    name,
    description: sanitizeMultiline(String(formData.get("description") ?? "")).slice(0, 300) || null,
    is_public: formData.get("is_public") === "on",
  });
  if (error) throw new Error("No pudimos crear la colección.");
  revalidatePath("/collections");
}

export async function addToCollectionAction(collectionId: string, imageId: string): Promise<ActionState> {
  if (!uuid.safeParse(collectionId).success || !uuid.safeParse(imageId).success) return fail("Datos inválidos.");
  const ctx = await authed();
  if (!ctx) return fail("Inicia sesión primero.");
  const { error } = await ctx.supabase.from("collection_images").insert({ collection_id: collectionId, image_id: imageId });
  if (error) return fail(error.code === "23505" ? "Ya está en esa colección." : "No pudimos añadirla.");
  revalidatePath(`/collections/${collectionId}`);
  return done();
}

export async function removeFromCollectionAction(formData: FormData): Promise<void> {
  const collectionId = String(formData.get("collectionId"));
  const imageId = String(formData.get("imageId"));
  if (!uuid.safeParse(collectionId).success || !uuid.safeParse(imageId).success) return;
  const ctx = await authed();
  if (!ctx) return;
  await ctx.supabase.from("collection_images").delete().eq("collection_id", collectionId).eq("image_id", imageId);
  revalidatePath(`/collections/${collectionId}`);
}

export async function deleteCollectionAction(formData: FormData): Promise<void> {
  const id = String(formData.get("collectionId"));
  if (!uuid.safeParse(id).success) return;
  const ctx = await authed();
  if (!ctx) return;
  await ctx.supabase.from("collections").delete().eq("id", id);
  revalidatePath("/collections");
  redirect("/collections");
}
