// Edge Function: elimina registros de `views` con más de 90 días (los contadores se conservan).
// Programar con pg_cron + pg_net o un cron externo:
//   curl -X POST https://<ref>.functions.supabase.co/purge-views -H "Authorization: Bearer <SERVICE_ROLE_KEY>"
import { createClient } from "jsr:@supabase/supabase-js@2";

Deno.serve(async (req) => {
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  if (req.headers.get("Authorization") !== `Bearer ${key}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const db = createClient(Deno.env.get("SUPABASE_URL")!, key);
  const cutoff = new Date(Date.now() - 90 * 86_400_000).toISOString();
  const { count, error } = await db.from("views").delete({ count: "exact" }).lt("created_at", cutoff);
  if (error) return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  return new Response(JSON.stringify({ deleted: count ?? 0 }), {
    headers: { "Content-Type": "application/json" },
  });
});
