import Link from "next/link";
import { ImageCard } from "./image-card";
import type { ImageWithRelations } from "@/types";

export function ImageGrid({ images, empty = "Todavía no hay imágenes aquí." }: { images: ImageWithRelations[]; empty?: string }) {
  if (!images.length) return <p className="py-16 text-center text-muted-foreground">{empty}</p>;
  return (
    <div className="columns-1 gap-4 sm:columns-2 lg:columns-3 xl:columns-4">
      {images.map((img, i) => <ImageCard key={img.id} image={img} priority={i < 4} />)}
    </div>
  );
}

/** Paginación por enlaces (funciona sin JS y es indexable). */
export function Pagination({ basePath, params, page, hasMore }: {
  basePath: string; params: Record<string, string | undefined>; page: number; hasMore: boolean;
}) {
  const href = (p: number) => {
    const sp = new URLSearchParams();
    Object.entries({ ...params, page: p > 1 ? String(p) : undefined }).forEach(([k, v]) => v && sp.set(k, v));
    const qs = sp.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };
  if (page === 1 && !hasMore) return null;
  return (
    <nav aria-label="Paginación" className="mt-8 flex justify-center gap-3 text-sm">
      {page > 1 && <Link className="rounded-full border px-4 py-2 hover:bg-accent" href={href(page - 1)} rel="prev">Anterior</Link>}
      <span className="px-2 py-2 text-muted-foreground">Página {page}</span>
      {hasMore && <Link className="rounded-full border px-4 py-2 hover:bg-accent" href={href(page + 1)} rel="next">Siguiente</Link>}
    </nav>
  );
}
