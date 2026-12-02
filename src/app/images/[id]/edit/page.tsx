import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import { ImageService } from "@/features/images/service";
import { canManage } from "@/features/images/permissions";
import { ImageForm } from "@/components/images/image-form";
import { previewUrl } from "@/lib/utils";
import type { Category } from "@/types";

export const metadata: Metadata = { title: "Editar imagen" };

export default async function EditImagePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const profile = await requireUser(`/images/${id}/edit`);
  const supabase = await createClient();
  const image = await new ImageService(supabase).repo.findById(id);
  if (!image || !canManage(image, { id: profile.id, role_id: profile.role_id })) notFound();
  const { data: cats } = await supabase.from("categories").select("id,name,slug").order("name");
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="mb-8 text-3xl font-semibold">Editar imagen</h1>
      <ImageForm
        categories={(cats ?? []) as Category[]} imageId={image.id} previewSrc={previewUrl(image.preview_path)}
        defaults={{
          title: image.title, description: image.description ?? "", categoryId: image.category_id ? String(image.category_id) : "",
          tags: image.tags.map((t) => t.name).join(", "), downloadPermission: image.download_permission,
        }}
      />
    </div>
  );
}
