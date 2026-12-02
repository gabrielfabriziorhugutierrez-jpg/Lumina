insert into public.categories (name, slug, description) values
  ('Fotografía',     'fotografia',     'Fotografía de autor'),
  ('Diseño gráfico', 'diseno-grafico', 'Piezas gráficas y branding'),
  ('Ilustración',    'ilustracion',    'Arte digital y tradicional'),
  ('Wallpapers',     'wallpapers',     'Fondos de pantalla'),
  ('Arquitectura',   'arquitectura',   'Espacios y estructuras'),
  ('Naturaleza',     'naturaleza',     'Paisajes y vida salvaje')
on conflict do nothing;
