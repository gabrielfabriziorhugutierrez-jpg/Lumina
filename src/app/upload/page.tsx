import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import { ImageForm } from "@/components/images/image-form";
import type { Category } from "@/types";

export const metadata: Metadata = { title: "Subir imagen" };

export default async function UploadPage() {
  await requireUser("/upload");
  const supabase = await createClient();
  const { data } = await supabase.from("categories").select("id,name,slug").order("name");
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="mb-2 text-3xl font-semibold">Subir imagen</h1>
      <p className="mb-8 text-muted-foreground">La optimizamos a WebP y eliminamos los metadatos EXIF (ubicación incluida).</p>
      <ImageForm categories={(data ?? []) as Category[]} />
    </div>
  );
}
