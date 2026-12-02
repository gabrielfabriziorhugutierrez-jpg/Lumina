"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { fail, done, type ActionState } from "@/lib/action-state";
import { sanitizeMultiline } from "@/lib/sanitize";

const uuid = z.string().uuid();

export async function addCommentAction(imageId: string, body: string): Promise<ActionState> {
  if (!uuid.safeParse(imageId).success) return fail("Imagen inválida.");
  const text = sanitizeMultiline(body);
  if (!text || text.length > 1000) return fail("El comentario debe tener entre 1 y 1000 caracteres.");
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return fail("Inicia sesión para comentar.");
  const { error } = await supabase.from("comments").insert({ image_id: imageId, user_id: user.id, body: text });
  if (error) return fail("No pudimos publicar tu comentario.");
  revalidatePath(`/images/${imageId}`);
  return done();
}

export async function deleteCommentAction(formData: FormData): Promise<void> {
  const id = String(formData.get("commentId"));
  const imageId = String(formData.get("imageId"));
  if (!uuid.safeParse(id).success || !uuid.safeParse(imageId).success) return;
  const supabase = await createClient();
  await supabase.from("comments").delete().eq("id", id); // RLS: autor o staff
  revalidatePath(`/images/${imageId}`);
}
