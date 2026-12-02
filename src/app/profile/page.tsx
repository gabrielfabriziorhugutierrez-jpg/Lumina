import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import { ChangePasswordForm, ProfileForm } from "@/features/auth/auth-forms";
import { Card } from "@/components/ui/card";
import { formatDate, previewUrl } from "@/lib/utils";
import { ROLE_LABEL } from "@/types";

export const metadata: Metadata = { title: "Mi perfil" };

export default async function ProfilePage() {
  const profile = await requireUser("/profile");
  const supabase = await createClient();
  const { data } = await supabase
    .from("downloads").select("id, created_at, images(id, title, preview_path, width, height)")
    .eq("user_id", profile.id).order("created_at", { ascending: false }).limit(20);
  const history = (data ?? []).map((d) => ({ ...d, image: (Array.isArray(d.images) ? d.images[0] : d.images) as { id: string; title: string; preview_path: string } | null }));

  return (
    <div className="mx-auto grid max-w-5xl gap-8 px-4 py-10 md:grid-cols-2">
      <div className="md:col-span-2">
        <h1 className="text-3xl font-semibold">Mi perfil</h1>
        <p className="text-muted-foreground">
          {ROLE_LABEL[profile.role_id]} · <Link className="text-primary hover:underline" href={`/u/${profile.username}`}>Ver perfil público</Link>
        </p>
      </div>
      <Card>
        <h2 className="mb-4 text-lg font-medium">Datos personales</h2>
        <ProfileForm defaults={{ username: profile.username, displayName: profile.display_name ?? "", bio: profile.bio ?? "" }} />
      </Card>
      <Card>
        <h2 className="mb-4 text-lg font-medium">Cambiar contraseña</h2>
        <ChangePasswordForm />
      </Card>
      <Card className="md:col-span-2">
        <h2 className="mb-4 text-lg font-medium">Historial de descargas</h2>
        {history.length === 0 ? <p className="text-sm text-muted-foreground">Aún no has descargado imágenes.</p> : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {history.map((h) => h.image && (
              <li key={h.id}>
                <Link href={`/images/${h.image.id}`} className="flex items-center gap-3 rounded-xl p-2 hover:bg-accent">
                  <Image src={previewUrl(h.image.preview_path)} alt="" width={56} height={56} className="size-14 rounded-lg object-cover" />
                  <span className="min-w-0"><span className="block truncate text-sm font-medium">{h.image.title}</span><span className="text-xs text-muted-foreground">{formatDate(h.created_at)}</span></span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
