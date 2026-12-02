import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import { createCollectionAction } from "@/features/collections/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, Badge } from "@/components/ui/card";
import type { Collection } from "@/types";

export const metadata: Metadata = { title: "Mis colecciones" };

export default async function CollectionsPage() {
  const profile = await requireUser("/collections");
  const supabase = await createClient();
  const { data } = await supabase.from("collections").select("*, collection_images(count)").eq("user_id", profile.id).order("created_at", { ascending: false });
  const items = (data ?? []) as (Collection & { collection_images: { count: number }[] })[];
  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10">
      <h1 className="text-3xl font-semibold">Mis colecciones</h1>
      <Card>
        <form action={createCollectionAction} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-end">
          <div><label htmlFor="c-name" className="mb-1 block text-sm font-medium">Nombre</label><Input id="c-name" name="name" required minLength={2} maxLength={60} placeholder="Inspiración" /></div>
          <div><label htmlFor="c-desc" className="mb-1 block text-sm font-medium">Descripción</label><Input id="c-desc" name="description" maxLength={300} /></div>
          <label className="flex items-center gap-2 pb-2 text-sm"><input type="checkbox" name="is_public" className="size-4" /> Pública</label>
          <Button type="submit">Crear colección</Button>
        </form>
      </Card>
      {items.length === 0 ? <p className="text-muted-foreground">Crea tu primera colección: Inspiración, Referencias, Wallpapers…</p> : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((c) => (
            <li key={c.id}>
              <Link href={`/collections/${c.id}`} className="block rounded-2xl border bg-card p-5 hover:bg-accent">
                <h2 className="font-medium">{c.name}</h2>
                {c.description && <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{c.description}</p>}
                <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">{c.collection_images?.[0]?.count ?? 0} imágenes {c.is_public && <Badge>Pública</Badge>}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
