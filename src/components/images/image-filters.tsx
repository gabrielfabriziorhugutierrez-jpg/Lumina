import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { SORTS, type ImageFilters } from "@/features/images/filters";
import type { Category } from "@/types";

/** Formulario GET: sin JavaScript, la URL refleja los filtros. */
export function ImageFiltersForm({ filters, categories }: { filters: ImageFilters; categories: Category[] }) {
  return (
    <form action="/explore" role="search" aria-label="Filtros de búsqueda" className="grid gap-3 rounded-2xl border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4">
      <div className="sm:col-span-2 lg:col-span-4">
        <label htmlFor="f-q" className="sr-only">Buscar</label>
        <Input id="f-q" name="q" type="search" defaultValue={filters.q} placeholder="Buscar por título o descripción…" />
      </div>
      <div>
        <label htmlFor="f-cat" className="mb-1 block text-xs font-medium">Categoría</label>
        <Select id="f-cat" name="category" defaultValue={filters.category ?? ""}>
          <option value="">Todas</option>
          {categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
        </Select>
      </div>
      <div>
        <label htmlFor="f-tag" className="mb-1 block text-xs font-medium">Etiqueta</label>
        <Input id="f-tag" name="tag" defaultValue={filters.tag} placeholder="paisaje" />
      </div>
      <div>
        <label htmlFor="f-author" className="mb-1 block text-xs font-medium">Autor</label>
        <Input id="f-author" name="author" defaultValue={filters.author} placeholder="usuario" />
      </div>
      <div>
        <label htmlFor="f-sort" className="mb-1 block text-xs font-medium">Ordenar por</label>
        <Select id="f-sort" name="sort" defaultValue={filters.sort}>
          {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </Select>
      </div>
      <div>
        <label htmlFor="f-from" className="mb-1 block text-xs font-medium">Desde</label>
        <Input id="f-from" name="from" type="date" defaultValue={filters.from} />
      </div>
      <div>
        <label htmlFor="f-to" className="mb-1 block text-xs font-medium">Hasta</label>
        <Input id="f-to" name="to" type="date" defaultValue={filters.to} />
      </div>
      <div className="flex items-end gap-2 sm:col-span-2">
        <Button type="submit">Aplicar filtros</Button>
        <Button asChild variant="ghost"><a href="/explore">Limpiar</a></Button>
      </div>
    </form>
  );
}
