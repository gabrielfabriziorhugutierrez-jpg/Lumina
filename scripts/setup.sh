#!/usr/bin/env bash
set -euo pipefail
echo "▶ Lumina · instalación"
command -v node >/dev/null || { echo "Instala Node.js >= 20.11"; exit 1; }
node -e 'process.exit(+process.versions.node.split(".")[0] < 20)' || { echo "Se requiere Node >= 20"; exit 1; }
npm install
[ -f .env.local ] || { cp .env.example .env.local; echo "✔ .env.local creado: completa tus claves de Supabase"; }
echo "Siguiente: aplica las migraciones (supabase db push) y ejecuta: npm run dev"
