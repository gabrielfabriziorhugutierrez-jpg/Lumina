import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { ROLE } from "@/types";

export const metadata = { title: "Administración" };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireStaff(); // 404 si no es moderador/admin
  const links = [
    { href: "/admin", label: "Resumen" },
    { href: "/admin/images", label: "Imágenes" },
    { href: "/admin/categories", label: "Categorías" },
    ...(profile.role_id >= ROLE.admin ? [{ href: "/admin/users", label: "Usuarios" }] : []),
  ];
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="mb-6 text-3xl font-semibold">Administración</h1>
      <nav aria-label="Administración" className="mb-8 flex flex-wrap gap-2">
        {links.map((l) => <Link key={l.href} href={l.href} className="rounded-full border px-4 py-1.5 text-sm hover:bg-accent">{l.label}</Link>)}
      </nav>
      {children}
    </div>
  );
}
