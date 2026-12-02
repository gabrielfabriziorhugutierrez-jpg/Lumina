import Image from "next/image";
import Link from "next/link";
import { Download, Eye, Heart } from "lucide-react";
import { formatNumber, previewUrl } from "@/lib/utils";
import type { ImageWithRelations } from "@/types";

export function ImageCard({ image, priority = false }: { image: ImageWithRelations; priority?: boolean }) {
  return (
    <article className="group relative mb-4 break-inside-avoid overflow-hidden rounded-2xl bg-muted">
      <Link href={`/images/${image.id}`} className="block" aria-label={`Ver «${image.title}» de ${image.profiles.username}`}>
        <Image
          src={previewUrl(image.preview_path)}
          alt={image.title}
          width={image.width}
          height={image.height}
          priority={priority}
          sizes="(min-width:1280px) 25vw, (min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw"
          className="h-auto w-full"
        />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-3 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
          <h3 className="truncate text-sm font-medium">{image.title}</h3>
          <p className="mt-0.5 flex items-center gap-3 text-xs">
            <span>@{image.profiles.username}</span>
            <span className="inline-flex items-center gap-1"><Eye className="size-3" aria-label="Vistas" />{formatNumber(image.views_count)}</span>
            <span className="inline-flex items-center gap-1"><Heart className="size-3" aria-label="Favoritos" />{formatNumber(image.favorites_count)}</span>
            <span className="inline-flex items-center gap-1"><Download className="size-3" aria-label="Descargas" />{formatNumber(image.downloads_count)}</span>
          </p>
        </div>
      </Link>
    </article>
  );
}
