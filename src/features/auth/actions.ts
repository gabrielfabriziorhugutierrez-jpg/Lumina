"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { publicEnv } from "@/lib/env";
import { fail, done, type ActionState } from "@/lib/action-state";
import { safeNext } from "@/lib/utils";
import { sanitizeLine, sanitizeMultiline } from "@/lib/sanitize";
import {
  changePasswordSchema, forgotSchema, loginSchema, profileSchema, registerSchema, resetSchema,
  type ChangePasswordValues, type ForgotValues, type LoginValues, type ProfileValues,
  type RegisterValues, type ResetValues,
} from "./schemas";

const firstError = (e: { issues: { message: string }[] }) => e.issues[0]?.message ?? "Datos inválidos";

export async function signInAction(values: LoginValues, next?: string): Promise<ActionState> {
  const parsed = loginSchema.safeParse(values);
  if (!parsed.success) return fail(firstError(parsed.error));
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    return fail(error.code === "email_not_confirmed" ? "Confirma tu correo antes de iniciar sesión." : "Correo o contraseña incorrectos.");
  }
  redirect(safeNext(next));
}

export async function signUpAction(values: RegisterValues): Promise<ActionState> {
  const parsed = registerSchema.safeParse(values);
  if (!parsed.success) return fail(firstError(parsed.error));
  const { email, password, username } = parsed.data;
  const supabase = await createClient();
  const { data: taken } = await supabase.from("profiles").select("id").eq("username", username).maybeSingle();
  if (taken) return fail("Ese nombre de usuario ya está en uso.");
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { username, display_name: username }, emailRedirectTo: `${publicEnv.NEXT_PUBLIC_SITE_URL}/auth/callback` },
  });
  if (error) return fail("No pudimos crear la cuenta. Revisa los datos e inténtalo de nuevo.");
  return done("Cuenta creada. Revisa tu correo y confirma tu dirección para continuar.");
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

export async function requestPasswordResetAction(values: ForgotValues): Promise<ActionState> {
  const parsed = forgotSchema.safeParse(values);
  if (!parsed.success) return fail(firstError(parsed.error));
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${publicEnv.NEXT_PUBLIC_SITE_URL}/auth/callback?next=/reset-password`,
  });
  // Respuesta idéntica exista o no la cuenta (evita enumeración de usuarios)
  return done("Si el correo existe, recibirás un enlace para restablecer tu contraseña.");
}

export async function updatePasswordAction(values: ResetValues): Promise<ActionState> {
  const parsed = resetSchema.safeParse(values);
  if (!parsed.success) return fail(firstError(parsed.error));
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return fail("No pudimos actualizar la contraseña. El enlace pudo haber expirado.");
  redirect("/profile");
}

export async function changePasswordAction(values: ChangePasswordValues): Promise<ActionState> {
  const parsed = changePasswordSchema.safeParse(values);
  if (!parsed.success) return fail(firstError(parsed.error));
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user?.email) return fail("Sesión no válida.");
  const check = await supabase.auth.signInWithPassword({ email: user.email, password: parsed.data.current });
  if (check.error) return fail("La contraseña actual es incorrecta.");
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return fail("No pudimos cambiar la contraseña.");
  return done("Contraseña actualizada.");
}

export async function updateProfileAction(values: ProfileValues): Promise<ActionState> {
  const parsed = profileSchema.safeParse(values);
  if (!parsed.success) return fail(firstError(parsed.error));
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return fail("Debes iniciar sesión.");
  const { error } = await supabase
    .from("profiles")
    .update({
      username: parsed.data.username,
      display_name: sanitizeLine(parsed.data.displayName) || null,
      bio: sanitizeMultiline(parsed.data.bio) || null,
    })
    .eq("id", user.id);
  if (error) return fail(error.code === "23505" ? "Ese nombre de usuario ya está en uso." : "No pudimos guardar el perfil.");
  revalidatePath("/profile");
  return done("Perfil actualizado.");
}
