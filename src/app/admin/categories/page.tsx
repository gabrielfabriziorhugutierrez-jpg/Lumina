import { createClient } from "@/lib/supabase/server";
import { createCategoryAction, deleteCategoryAction } from "@/features/admin/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";

export default async function AdminCategoriesPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("categories").select("id,name,slug,description").order("name");
  return (
    <div className="space-y-6">
      <Card>
        <form action={createCategoryAction} className="grid gap-3 sm:grid-cols-[1fr_2fr_auto] sm:items-end">
          <div><label htmlFor="cat-name" className="mb-1 block text-sm font-medium">Nombre</label><Input id="cat-name" name="name" required minLength={2} maxLength={40} /></div>
          <div><label htmlFor="cat-desc" className="mb-1 block text-sm font-medium">Descripción</label><Input id="cat-desc" name="description" maxLength={200} /></div>
          <Button type="submit">Añadir categoría</Button>
        </form>
      </Card>
      <ul className="divide-y rounded-2xl border bg-card">
        {(data ?? []).map((c) => (
          <li key={c.id} className="flex items-center justify-between gap-3 p-3 text-sm">
            <span><span className="font-medium">{c.name}</span> <span className="text-muted-foreground">/{c.slug}</span></span>
            <form action={deleteCategoryAction}><input type="hidden" name="categoryId" value={c.id} /><Button size="sm" variant="outline" type="submit">Eliminar</Button></form>
          </li>
        ))}
      </ul>
    </div>
  );
}
