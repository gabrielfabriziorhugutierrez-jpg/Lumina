#!/usr/bin/env bash
set -euo pipefail
echo "▶ Lumina · despliegue a producción"
npm run lint
npm run typecheck
npm test
if command -v supabase >/dev/null && [ -n "${SUPABASE_PROJECT_REF:-}" ]; then
  supabase link --project-ref "$SUPABASE_PROJECT_REF"
  supabase db push
  supabase functions deploy purge-views
else
  echo "⚠ Se omiten migraciones (instala supabase CLI y define SUPABASE_PROJECT_REF)"
fi
npx vercel deploy --prod
