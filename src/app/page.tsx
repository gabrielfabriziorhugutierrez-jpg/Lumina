import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { ImageService } from "@/features/images/service";
import { parseFilters, SORTS } from "@/features/images/filters";
import { ImageGrid, Pagination } from "@/components/images/image-grid";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth";
import { cn } from "@/lib/utils";

export default async function HomePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const filters = { ...parseFilters(await searchParams, "recent"), q: undefined, category: undefined, tag: undefined, author: undefined };
  const supabase = await createClient();
  const [user, feed] = await Promise.all([getCurrentUser(), new ImageService(supabase).feed(filters)]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <section className="mb-10 max-w-2xl">
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Imágenes que merecen ser vistas.</h1>
        <p className="mt-4 text-lg text-muted-foreground">Publica tu trabajo, descubre el de otras personas y guarda lo que te inspira en colecciones.</p>
        {!user && <Button asChild size="lg" className="mt-6"><Link href="/register">Crear cuenta gratis</Link></Button>}
      </section>

      <nav aria-label="Ordenar feed" className="mb-6 flex flex-wrap gap-2">
        {SORTS.filter((s) => s.value !== "downloads").map((s) => (
          <Link
            key={s.value} href={`/?sort=${s.value}`} aria-current={filters.sort === s.value ? "page" : undefined}
            className={cn("rounded-full border px-4 py-1.5 text-sm", filters.sort === s.value ? "bg-foreground text-background" : "hover:bg-accent")}
          >
            {s.label}
          </Link>
        ))}
      </nav>

      <ImageGrid images={feed.items} empty="Aún no hay imágenes publicadas. ¡Sube la primera!" />
      <Pagination basePath="/" params={{ sort: filters.sort }} page={feed.page} hasMore={feed.hasMore} />
    </div>
  );
}
