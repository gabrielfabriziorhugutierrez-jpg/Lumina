"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { toggleFavoriteAction } from "@/features/images/actions";
import { addToCollectionAction } from "@/features/collections/actions";

export function ImageActions({ imageId, signedIn, initialFavorite, collections }: {
  imageId: string; signedIn: boolean; initialFavorite: boolean; collections: { id: string; name: string }[];
}) {
  const [fav, setFav] = useState(initialFavorite);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();

  if (!signedIn) {
    return <Button asChild variant="outline"><Link href={`/login?next=/images/${imageId}`}><Heart aria-hidden /> Inicia sesión para guardar</Link></Button>;
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        variant={fav ? "default" : "outline"} aria-pressed={fav} disabled={pending}
        onClick={() => start(async () => {
          const r = await toggleFavoriteAction(imageId);
          if (r.ok) setFav(!!r.favorited); else setMsg(r.error ?? "");
        })}
      >
        <Heart className={fav ? "fill-current" : ""} aria-hidden /> {fav ? "En favoritos" : "Favorito"}
      </Button>
      {collections.length > 0 && (
        <>
          <label htmlFor="add-collection" className="sr-only">Añadir a una colección</label>
          <Select
            id="add-collection" className="w-48 rounded-full" defaultValue="" disabled={pending}
            onChange={(e) => {
              const id = e.target.value;
              if (!id) return;
              start(async () => { const r = await addToCollectionAction(id, imageId); setMsg(r.ok ? "Añadida a la colección." : r.error ?? ""); });
              e.target.value = "";
            }}
          >
            <option value="">Añadir a colección…</option>
            {collections.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        </>
      )}
      <span role="status" aria-live="polite" className="text-sm text-muted-foreground">{msg}</span>
    </div>
  );
}
