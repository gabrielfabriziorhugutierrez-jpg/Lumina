import Image from "next/image";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { adminDeleteImageAction, setImageStatusAction } from "@/features/admin/actions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/card";
import { formatDate, previewUrl } from "@/lib/utils";

const STATUS_LABEL: Record<string, string> = { published: "Publicada", hidden: "Oculta", removed: "Retirada" };

export default async function AdminImagesPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("images").select("id,title,status,preview_path,created_at,profiles!images_user_id_fkey(username)")
    .order("created_at", { ascending: false }).limit(60);
  return (
    <ul className="divide-y rounded-2xl border bg-card">
      {(data ?? []).map((i) => {
        const author = (Array.isArray(i.profiles) ? i.profiles[0] : i.profiles) as { username: string } | null;
        return (
          <li key={i.id} className="flex flex-wrap items-center gap-4 p-3">
            <Image src={previewUrl(i.preview_path)} alt="" width={56} height={56} className="size-14 rounded-lg object-cover" />
            <div className="min-w-0 flex-1">
              <Link href={`/images/${i.id}`} className="block truncate font-medium hover:underline">{i.title}</Link>
              <p className="text-xs text-muted-foreground">@{author?.username} · {formatDate(i.created_at)}</p>
            </div>
            <Badge>{STATUS_LABEL[i.status]}</Badge>
            <form action={setImageStatusAction} className="flex gap-2">
              <input type="hidden" name="imageId" value={i.id} />
              <input type="hidden" name="status" value={i.status === "published" ? "hidden" : "published"} />
              <Button size="sm" variant="outline" type="submit">{i.status === "published" ? "Ocultar" : "Publicar"}</Button>
            </form>
            <form action={adminDeleteImageAction}>
              <input type="hidden" name="imageId" value={i.id} />
              <Button size="sm" variant="destructive" type="submit">Eliminar</Button>
            </form>
          </li>
        );
      })}
    </ul>
  );
}
