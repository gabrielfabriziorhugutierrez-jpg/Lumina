import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";
import { formatDate, formatNumber } from "@/lib/utils";

interface Stats {
  users: number; images: number; downloads: number; views: number; new_users_7d: number; new_images_7d: number;
  recent_images: { id: string; title: string; status: string; created_at: string; username: string }[];
  recent_users: { id: string; username: string; created_at: string }[];
}

export default async function AdminDashboard() {
  const supabase = await createClient();
  const { data } = await supabase.rpc("admin_stats");
  const s = data as Stats;
  const cards = [
    { label: "Usuarios registrados", value: s.users, sub: `+${s.new_users_7d} esta semana` },
    { label: "Imágenes publicadas", value: s.images, sub: `+${s.new_images_7d} esta semana` },
    { label: "Descargas", value: s.downloads },
    { label: "Visualizaciones", value: s.views },
  ];
  return (
    <div className="space-y-8">
      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <Card key={c.label}>
            <dt className="text-sm text-muted-foreground">{c.label}</dt>
            <dd className="mt-1 text-3xl font-semibold">{formatNumber(c.value)}</dd>
            {c.sub && <p className="mt-1 text-xs text-muted-foreground">{c.sub}</p>}
          </Card>
        ))}
      </dl>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 font-medium">Imágenes recientes</h2>
          <ul className="divide-y text-sm">
            {s.recent_images.map((i) => (
              <li key={i.id} className="flex justify-between gap-3 py-2">
                <Link href={`/images/${i.id}`} className="truncate hover:underline">{i.title}</Link>
                <span className="shrink-0 text-muted-foreground">@{i.username} · {formatDate(i.created_at)}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <h2 className="mb-3 font-medium">Usuarios recientes</h2>
          <ul className="divide-y text-sm">
            {s.recent_users.map((u) => (
              <li key={u.id} className="flex justify-between py-2">
                <Link href={`/u/${u.username}`} className="hover:underline">@{u.username}</Link>
                <span className="text-muted-foreground">{formatDate(u.created_at)}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
