import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { setUserRoleAction, toggleBanAction } from "@/features/admin/actions";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";
import { ROLE_LABEL, type Profile } from "@/types";

export default async function AdminUsersPage() {
  const me = await requireAdmin();
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("*").order("created_at", { ascending: false }).limit(100);
  const users = (data ?? []) as Profile[];
  return (
    <div className="overflow-x-auto rounded-2xl border bg-card">
      <table className="w-full text-sm">
        <caption className="sr-only">Usuarios</caption>
        <thead className="text-left text-muted-foreground"><tr><th className="p-3">Usuario</th><th className="p-3">Alta</th><th className="p-3">Rol</th><th className="p-3">Estado</th></tr></thead>
        <tbody className="divide-y">
          {users.map((u) => (
            <tr key={u.id}>
              <td className="p-3 font-medium">@{u.username}</td>
              <td className="p-3">{formatDate(u.created_at)}</td>
              <td className="p-3">
                {u.id === me.id ? ROLE_LABEL[u.role_id] : (
                  <form action={setUserRoleAction} className="flex gap-2">
                    <input type="hidden" name="userId" value={u.id} />
                    <label className="sr-only" htmlFor={`role-${u.id}`}>Rol de {u.username}</label>
                    <Select id={`role-${u.id}`} name="roleId" defaultValue={u.role_id} className="h-8 w-40">
                      {Object.entries(ROLE_LABEL).map(([id, l]) => <option key={id} value={id}>{l}</option>)}
                    </Select>
                    <Button size="sm" variant="secondary" type="submit">Guardar</Button>
                  </form>
                )}
              </td>
              <td className="p-3">
                {u.id !== me.id && (
                  <form action={toggleBanAction} className="flex items-center gap-2">
                    <input type="hidden" name="userId" value={u.id} /><input type="hidden" name="ban" value={u.is_banned ? "0" : "1"} />
                    {u.is_banned && <Badge>Baneado</Badge>}
                    <Button size="sm" variant={u.is_banned ? "secondary" : "outline"} type="submit">{u.is_banned ? "Reactivar" : "Banear"}</Button>
                  </form>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
