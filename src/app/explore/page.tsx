import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { ImageService } from "@/features/images/service";
import { parseFilters } from "@/features/images/filters";
import { ImageGrid, Pagination } from "@/components/images/image-grid";
import { ImageFiltersForm } from "@/components/images/image-filters";
import type { Category } from "@/types";

export const metadata: Metadata = { title: "Explorar" };

export default async function ExplorePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const filters = parseFilters(raw);
  const supabase = await createClient();
  const [feed, cats] = await Promise.all([
    new ImageService(supabase).feed(filters),
    supabase.from("categories").select("id,name,slug").order("name"),
  ]);
  const params = Object.fromEntries(
    (["q", "category", "tag", "author", "from", "to", "sort"] as const).map((k) => [k, filters[k] as string | undefined]),
  );
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10">
      <h1 className="text-3xl font-semibold">Explorar</h1>
      <ImageFiltersForm filters={filters} categories={(cats.data ?? []) as Category[]} />
      <ImageGrid images={feed.items} empty="No encontramos imágenes con esos filtros. Prueba con otros términos." />
      <Pagination basePath="/explore" params={params} page={feed.page} hasMore={feed.hasMore} />
    </div>
  );
}
