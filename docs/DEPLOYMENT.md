# Despliegue

## 1. Supabase
1. Crea un proyecto en https://supabase.com.
2. Aplica el esquema: `npm i -g supabase && supabase login && supabase link --project-ref <ref> && supabase db push`
   (o pega en el SQL Editor, en orden, los archivos de `supabase/migrations/` y luego `supabase/seed.sql`).
3. **Authentication → URL Configuration**: Site URL = tu dominio; Redirect URLs: `https://TU-DOMINIO/auth/callback`.
4. **Authentication → Providers → Email**: activa *Confirm email*.
5. (Opcional) Plantillas de correo con `token_hash`: enlace `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email` (y `type=recovery&next=/reset-password` para recuperación).
6. Edge Function: `supabase functions deploy purge-views`.

## 2. Primer administrador
Regístrate en la app y ejecuta en el SQL Editor:
```sql
update public.profiles set role_id = 3 where username = 'tu_usuario';
```

## 3. Vercel
1. `npx vercel link`
2. Variables (Project → Settings → Environment Variables): las de `.env.example`.
3. `vercel deploy --prod` (o push a `main` con el workflow `deploy.yml`).

## 4. Secretos de GitHub (workflow Deploy)
`VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`, `SUPABASE_ACCESS_TOKEN`, `SUPABASE_PROJECT_REF`, `SUPABASE_DB_PASSWORD`.

## 5. Programar la purga de vistas (opcional)
En Supabase habilita `pg_cron` + `pg_net` y programa un `net.http_post` semanal a la función `purge-views`.
