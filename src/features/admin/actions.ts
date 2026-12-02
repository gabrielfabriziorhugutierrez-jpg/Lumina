"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin, requireStaff } from "@/lib/auth";
import { sanitizeLine, sanitizeMultiline, slugify } from "@/lib/sanitize";

const uuid = z.string().uuid();

/** Cambia el rol de un usuario (solo administradores; además lo exige el trigger en BD). */
export async function setUserRoleAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const userId = String(formData.get("userId"));
  const roleId = Number(formData.get("roleId"));
  if (!uuid.safeParse(userId).success || ![1, 2, 3].includes(roleId)) return;
  if (userId === admin.id) return; // evita que un admin se quite el rol a sí mismo
  const supabase = await createClient();
  await supabase.from("profiles").update({ role_id: roleId }).eq("id", userId);
  revalidatePath("/admin/users");
}

export async function toggleBanAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const userId = String(formData.get("userId"));
  if (!uuid.safeParse(userId).success || userId === admin.id) return;
  const supabase = await createClient();
  await supabase.from("profiles").update({ is_banned: formData.get("ban") === "1" }).eq("id", userId);
  revalidatePath("/admin/users");
}

export async function setImageStatusAction(formData: FormData): Promise<void> {
  await requireStaff();
  const id = String(formData.get("imageId"));
  const status = String(formData.get("status"));
  if (!uuid.safeParse(id).success || !["published", "hidden", "removed"].includes(status)) return;
  const supabase = await createClient();
  await supabase.rpc("set_image_status", { p_image_id: id, p_status: status });
  revalidatePath("/admin/images");
  revalidatePath("/", "layout");
}

export async function adminDeleteImageAction(formData: FormData): Promise<void> {
  await requireStaff();
  const id = String(formData.get("imageId"));
  if (!uuid.safeParse(id).success) return;
  const supabase = await createClient();
  const { data: image } = await supabase.from("images").select("storage_path, preview_path").eq("id", id).maybeSingle();
  if (!image) return;
  const { error } = await supabase.from("images").delete().eq("id", id); // RLS: staff
  if (error) return;
  const svc = createAdminClient();
  await Promise.all([
    svc.storage.from("uploads").remove([image.storage_path]),
    svc.storage.from("previews").remove([image.preview_path]),
  ]);
  revalidatePath("/admin/images");
  revalidatePath("/", "layout");
}

export async function createCategoryAction(formData: FormData): Promise<void> {
  await requireStaff();
  const name = sanitizeLine(String(formData.get("name") ?? "")).slice(0, 40);
  const slug = slugify(name);
  if (name.length < 2 || !slug) return;
  const supabase = await createClient();
  await supabase.from("categories").insert({
    name, slug, description: sanitizeMultiline(String(formData.get("description") ?? "")).slice(0, 200) || null,
  });
  revalidatePath("/admin/categories");
}

export async function deleteCategoryAction(formData: FormData): Promise<void> {
  await requireStaff();
  const id = Number(formData.get("categoryId"));
  if (!Number.isInteger(id)) return;
  const supabase = await createClient();
  await supabase.from("categories").delete().eq("id", id);
  revalidatePath("/admin/categories");
}
