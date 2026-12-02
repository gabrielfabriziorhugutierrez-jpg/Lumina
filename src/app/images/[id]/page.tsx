import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Download, Eye, Heart, Pencil } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/auth";
import { ImageService } from "@/features/images/service";
import { ImageActions } from "@/components/images/image-actions";
import { DeleteImageButton } from "@/components/images/delete-button";
import { ViewTracker } from "@/components/images/view-tracker";
import { CommentForm } from "@/features/comments/comment-form";
import { deleteCommentAction } from "@/features/comments/actions";
import { Badge } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatDate, formatNumber, previewUrl } from "@/lib/utils";
import { isStaff } from "@/features/images/permissions";
import { z } from "zod";

type Props = { params: Promise<{ id: string }> };
const isUuid = (v: string) => z.string().uuid().safeParse(v).success;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  if (!isUuid(id)) return {};
  const supabase = await createClient();
  const image = await new ImageService(supabase).repo.findById(id);
  if (!image) return {};
  return {
    title: image.title,
    description: image.description ?? `Imagen de @${image.profiles.username}`,
    openGraph: { images: [previewUrl(image.preview_path)] },
  };
}

export default async function ImagePage({ params }: Props) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const supabase = await createClient();
  const profile = await getCurrentProfile();
  const viewer = profile ? { id: profile.id, role_id: profile.role_id } : null;
  const detail = await new ImageService(supabase).detail(id, viewer);
  if (!detail) notFound();
  const { image, isFavorite, download, manageable } = detail;

  const [collections, comments] = await Promise.all([
    viewer ? supabase.from("collections").select("id,name").eq("user_id", viewer.id).order("name") : Promise.resolve({ data: [] }),
    supabase.from("comments").select("id,body,created_at,user_id,profiles(username)").eq("image_id", id).order("created_at", { ascending: false }).limit(50),
  ]);

  return (
    <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 lg:grid-cols-[minmax(0,1fr)_380px]">
      <ViewTracker imageId={image.id} />
      <div className="overflow-hidden rounded-2xl bg-muted">
        <Image src={previewUrl(image.preview_path)} alt={image.title} width={image.width} height={image.height} priority sizes="(min-width:1024px) 60vw, 100vw" className="h-auto w-full" />
      </div>

      <aside className="space-y-6">
        <header>
          <h1 className="text-2xl font-semibold">{image.title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            por <Link href={`/u/${image.profiles.username}`} className="font-medium text-foreground hover:underline">@{image.profiles.username}</Link> · {formatDate(image.created_at)}
          </p>
          {image.status !== "published" && <Badge className="mt-2">Oculta por moderación</Badge>}
        </header>

        {image.description && <p className="whitespace-pre-line text-sm leading-relaxed">{image.description}</p>}

        <dl className="flex gap-5 text-sm text-muted-foreground">
          <div className="flex items-center gap-1.5"><Eye className="size-4" aria-hidden /><dt className="sr-only">Vistas</dt><dd>{formatNumber(image.views_count)}</dd></div>
          <div className="flex items-center gap-1.5"><Heart className="size-4" aria-hidden /><dt className="sr-only">Favoritos</dt><dd>{formatNumber(image.favorites_count)}</dd></div>
          <div className="flex items-center gap-1.5"><Download className="size-4" aria-hidden /><dt className="sr-only">Descargas</dt><dd>{formatNumber(image.downloads_count)}</dd></div>
        </dl>

        <div className="flex flex-wrap gap-2">
          {image.categories && <Link href={`/explore?category=${image.categories.slug}`}><Badge>{image.categories.name}</Badge></Link>}
          {image.tags.map((t) => <Link key={t.id} href={`/explore?tag=${t.slug}`}><Badge>#{t.name}</Badge></Link>)}
        </div>

        <div className="space-y-3">
          {download === "ok" && (
            // <a>, no <Link>: evita que el prefetch cuente descargas
            <Button asChild size="lg" className="w-full"><a href={`/api/images/${image.id}/download`}><Download aria-hidden /> Descargar original ({image.width}×{image.height})</a></Button>
          )}
          {download === "login" && <Button asChild size="lg" className="w-full"><Link href={`/login?next=/images/${image.id}`}>Inicia sesión para descargar</Link></Button>}
          {download === "forbidden" && <p className="text-sm text-muted-foreground">El autor no permite descargar el original.</p>}
          <ImageActions imageId={image.id} signedIn={!!viewer} initialFavorite={isFavorite} collections={(collections.data ?? []) as { id: string; name: string }[]} />
        </div>

        {manageable && (
          <div className="flex gap-2 border-t pt-4">
            <Button asChild variant="outline"><Link href={`/images/${image.id}/edit`}><Pencil aria-hidden /> Editar</Link></Button>
            <DeleteImageButton imageId={image.id} />
          </div>
        )}

        <section aria-labelledby="comments-h" className="space-y-4 border-t pt-4">
          <h2 id="comments-h" className="font-medium">Comentarios</h2>
          {viewer ? <CommentForm imageId={image.id} /> : <p className="text-sm text-muted-foreground"><Link className="text-primary hover:underline" href={`/login?next=/images/${image.id}`}>Inicia sesión</Link> para comentar.</p>}
          <ul className="space-y-3">
            {(comments.data ?? []).map((c) => {
              const author = (Array.isArray(c.profiles) ? c.profiles[0] : c.profiles) as { username: string } | null;
              return (
                <li key={c.id} className="text-sm">
                  <p><Link href={`/u/${author?.username}`} className="font-medium hover:underline">@{author?.username}</Link> <span className="text-xs text-muted-foreground">{formatDate(c.created_at)}</span></p>
                  <p className="whitespace-pre-line">{c.body}</p>
                  {viewer && (viewer.id === c.user_id || isStaff(viewer)) && (
                    <form action={deleteCommentAction}>
                      <input type="hidden" name="commentId" value={c.id} /><input type="hidden" name="imageId" value={image.id} />
                      <button className="text-xs text-destructive hover:underline">Eliminar</button>
                    </form>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      </aside>
    </div>
  );
}
