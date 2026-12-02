import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ImageService } from "@/features/images/service";
import { ImageGrid, Pagination } from "@/components/images/image-grid";
import { formatDate } from "@/lib/utils";
import type { Profile } from "@/types";

type Props = { params: Promise<{ username: string }>; searchParams: Promise<{ page?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `@${(await params).username}` };
}

export default async function PublicProfilePage({ params, searchParams }: Props) {
  const { username } = await params;
  if (!/^[a-z0-9_]{3,30}$/.test(username)) notFound();
  const page = Math.max(1, Number.parseInt((await searchParams).page ?? "1", 10) || 1);
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("*").eq("username", username).maybeSingle();
  const profile = data as Profile | null;
  if (!profile) notFound();
  const feed = await new ImageService(supabase).feed({ userId: profile.id, page, sort: "recent" });
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <header className="mb-8">
        <h1 className="text-3xl font-semibold">{profile.display_name ?? profile.username}</h1>
        <p className="text-muted-foreground">@{profile.username} · Miembro desde {formatDate(profile.created_at)}</p>
        {profile.bio && <p className="mt-3 max-w-xl whitespace-pre-line">{profile.bio}</p>}
      </header>
      <ImageGrid images={feed.items} empty="Este usuario aún no ha publicado imágenes." />
      <Pagination basePath={`/u/${username}`} params={{}} page={feed.page} hasMore={feed.hasMore} />
    </div>
  );
}
