import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import { ImageService } from "@/features/images/service";
import { ImageGrid, Pagination } from "@/components/images/image-grid";

export const metadata: Metadata = { title: "Mis favoritos" };

export default async function FavoritesPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const profile = await requireUser("/favorites");
  const page = Math.max(1, Number.parseInt((await searchParams).page ?? "1", 10) || 1);
  const supabase = await createClient();
  const feed = await new ImageService(supabase).repo.favorites(profile.id, page);
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="mb-8 text-3xl font-semibold">Mis favoritos</h1>
      <ImageGrid images={feed.items} empty="Todavía no tienes favoritos. Pulsa el corazón en cualquier imagen." />
      <Pagination basePath="/favorites" params={{}} page={feed.page} hasMore={feed.hasMore} />
    </div>
  );
}
