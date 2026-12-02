# Lumina

Plataforma para compartir imágenes — **Next.js 15 · React 19 · TypeScript · Tailwind v4 · Supabase · Vercel**.
Diseñada para correr en Free Tier y escalar sin reescribir.

## Funcionalidades
- Registro, login, verificación por correo, recuperación y cambio de contraseña, perfil editable.
- Roles: usuario, moderador, administrador.
- Subida de imágenes (compresión en el navegador + optimización WebP en servidor, validación de formato real y tamaño, EXIF eliminado).
- Feed: recientes, populares, tendencias (7 días); búsqueda full-text y filtros por categoría, etiqueta, autor, fechas.
- Favoritos y colecciones (públicas/privadas); comentarios.
- Descargas con permisos por imagen (público / registrados / solo autor), URL firmada de 60 s, contador e historial.
- Panel admin: estadísticas, usuarios (rol/baneo), moderación de imágenes, categorías.
- Modo claro/oscuro, responsive, accesible (skip link, foco visible, `aria-*`, `prefers-reduced-motion`).

## Inicio rápido
```bash
npm install
cp .env.example .env.local      # completa las claves de Supabase
supabase db push                # o ejecuta supabase/migrations/*.sql + seed.sql en el SQL Editor
npm run dev                     # http://localhost:3000
```
También: `npm run setup` (script guiado). Detalle completo en [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Despliegue
```bash
vercel deploy --prod
```
o push a `main` (workflow `.github/workflows/deploy.yml`).

## Scripts
| Comando | Acción |
|---|---|
| `npm run dev / build / start` | Desarrollo / build / producción |
| `npm run lint · typecheck · test` | Calidad |
| `npm run db:push` · `db:types` | Migraciones · tipos generados |

## Estructura
```
src/
├── app/            Rutas (App Router), API routes
├── components/     ui/ (estilo shadcn), layout/, images/
├── features/       auth/ images/ collections/ comments/ admin/  (schemas · actions · service · repository)
├── lib/            supabase/, env, auth, sanitize, rate-limit
├── types/
└── middleware.ts   sesión, rutas protegidas, CSRF, rate limit
supabase/           migrations/ (esquema, RLS, storage), seed.sql, functions/
docs/  tests/  scripts/  .github/
```
Arquitectura y seguridad: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Límites conocidos
- Vercel limita el cuerpo de las Functions a ~4.5 MB: por eso la imagen se comprime en el navegador y `MAX_UPLOAD_MB=4`. Para originales grandes, migrar a subida directa con URL firmada.
- El rate limiter es en memoria (por instancia). Usa Upstash para producción multi-instancia.
- GIF animados se convierten a imagen estática.
- Sin `package-lock.json`: se genera con tu primer `npm install` (commitéalo).
