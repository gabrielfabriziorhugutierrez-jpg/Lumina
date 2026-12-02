# Arquitectura

## Capas (Clean Architecture, orientada a features)

```
app/ (UI + rutas)  →  features/*/actions.ts (casos de uso)  →  service.ts (reglas de negocio)
                                                              →  repository.ts (acceso a datos)  →  Supabase
```

- **Repository** (`features/images/repository.ts`): únicas consultas a Postgres/PostgREST. Sin reglas.
- **Service** (`features/images/service.ts`): permisos, saneamiento, orquestación Storage + BD, compensación de errores.
- **Actions / API routes**: validan entrada con Zod, resuelven el usuario y delegan al servicio.
- **UI**: Server Components por defecto; Client Components solo para formularios e interacción.
- **Inversión de dependencias**: servicio y repositorio reciben el `SupabaseClient` por constructor (testeable y sustituible).

## Almacenamiento

| Bucket     | Acceso   | Contenido                         | Acceso al archivo               |
|------------|----------|-----------------------------------|---------------------------------|
| `previews` | público  | WebP 1080px para feed y detalle   | CDN de Supabase / next/image    |
| `uploads`  | privado  | WebP original ≤3840px             | URL firmada de 60 s por descarga|

Ruta: `users/<user_id>/<uuid>.webp`. Las políticas de Storage obligan a escribir solo en la carpeta propia.

## Seguridad

| Requisito            | Implementación |
|----------------------|----------------|
| JWT                  | Supabase Auth; cookies httpOnly vía `@supabase/ssr`; `getUser()` valida el token en servidor |
| RLS                  | `supabase/migrations/*_rls.sql`; permisos de columna en `images` (contadores/estado no editables) |
| XSS                  | React escapa; `sanitize.ts` elimina HTML; CSP en `next.config.ts` |
| CSRF                 | Server Actions validan Origin; `middleware.ts` valida Origin en peticiones mutantes a `/api` |
| Rate limiting        | `middleware.ts` + `lib/rate-limit.ts` (memoria; migrar a Upstash para multi-instancia) |
| Validación           | Zod en cliente (RHF) y servidor; validación del contenido real de la imagen con sharp |
| Rutas protegidas     | `middleware.ts` (sesión) + `requireRole()` (rol) |
| Secretos             | `SUPABASE_SERVICE_ROLE_KEY` solo en servidor (`server-only`) |

## Escalado

1. **Hoy (Free Tier)**: Vercel Hobby + Supabase Free (500 MB BD, 1 GB Storage).
2. **Rate limit distribuido**: Upstash Redis.
3. **Subidas grandes**: pasar a subida directa con `createSignedUploadUrl` y procesar con una Edge Function o worker (evita el límite de 4.5 MB de Vercel).
4. **Lecturas**: réplicas de lectura y caché con `unstable_cache`/tags; ISR para páginas públicas.
5. **Búsqueda**: ya usa `tsvector` + GIN; `pg_trgm` habilitado para búsqueda difusa.
6. **Vistas**: `purge-views` (Edge Function) mantiene la tabla acotada; los contadores viven en `images`.

## Nota sobre la tabla `users`
Supabase gestiona los usuarios en `auth.users`. La tabla pública `profiles` la extiende 1:1 (se crea con un trigger) y `roles` define los permisos.
