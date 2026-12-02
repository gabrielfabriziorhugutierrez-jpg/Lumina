import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { ImageService } from "@/features/images/service";
import { ImageCard } from "@/components/images/image-card";
import { Pagination } from "@/components/images/image-grid";
import { Button } from "@/components/ui/button";
import { removeFromCollectionAction, deleteCollectionAction } from "@/features/collections/actions";
import type { Collection } from "@/types";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ page?: string }> };
export const metadata: Metadata = { title: "Colección" };

export default async function CollectionPage({ params, searchParams }: Props) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const page = Math.max(1, Number.parseInt((await searchParams).page ?? "1", 10) || 1);
  const supabase = await createClient();
  const user = await getCurrentUser();
  const { data } = await supabase.from("collections").select("*").eq("id", id).maybeSingle(); // RLS: pública o propia
  const collection = data as Collection | null;
  if (!collection) notFound();
  const mine = user?.id === collection.user_id;
  const feed = await new ImageService(supabase).repo.collectionImages(id, page);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">{collection.name}</h1>
          {collection.description && <p className="mt-1 text-muted-foreground">{collection.description}</p>}
        </div>
        {mine && <form action={deleteCollectionAction}><input type="hidden" name="collectionId" value={id} /><Button variant="outline" type="submit">Eliminar colección</Button></form>}
      </header>
      {feed.items.length === 0 ? <p className="py-16 text-center text-muted-foreground">Esta colección está vacía. Añade imágenes desde su página.</p> : (
        <div className="columns-1 gap-4 sm:columns-2 lg:columns-3 xl:columns-4">
          {feed.items.map((img) => (
            <div key={img.id} className="break-inside-avoid">
              <ImageCard image={img} />
              {mine && (
                <form action={removeFromCollectionAction} className="-mt-2 mb-4">
                  <input type="hidden" name="collectionId" value={id} /><input type="hidden" name="imageId" value={img.id} />
                  <button className="text-xs text-muted-foreground hover:text-destructive hover:underline">Quitar de la colección</button>
                </form>
              )}
            </div>
          ))}
        </div>
      )}
      <Pagination basePath={`/collections/${id}`} params={{}} page={feed.page} hasMore={feed.hasMore} />
    </div>
  );
}
