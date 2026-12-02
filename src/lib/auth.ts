import { cache } from "react";
import { redirect, notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ROLE, type Profile } from "@/types";

export const getCurrentUser = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return data.user;
});

export const getCurrentProfile = cache(async (): Promise<Profile | null> => {
  const user = await getCurrentUser();
  if (!user) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  return (data as Profile) ?? null;
});

export async function requireUser(next = "/") {
  const profile = await getCurrentProfile();
  if (!profile) redirect(`/login?next=${encodeURIComponent(next)}`);
  return profile;
}

/** Protege rutas por rol; responde 404 para no revelar su existencia. */
export async function requireRole(min: number) {
  const profile = await requireUser("/admin");
  if (profile.role_id < min) notFound();
  return profile;
}
export const requireStaff = () => requireRole(ROLE.moderator);
export const requireAdmin = () => requireRole(ROLE.admin);
