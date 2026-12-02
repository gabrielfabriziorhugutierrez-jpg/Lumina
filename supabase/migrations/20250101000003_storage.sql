-- Lumina · Storage
-- uploads  → privado: originales optimizados, solo accesibles con URL firmada
-- previews → público: miniaturas WebP para el feed
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('uploads',  'uploads',  false, 10485760, array['image/webp']),
  ('previews', 'previews', true,  5242880,  array['image/webp'])
on conflict (id) do update
  set public = excluded.public, file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Ruta obligatoria: users/<auth.uid()>/<archivo>.webp
create policy "own folder insert" on storage.objects for insert to authenticated
  with check (bucket_id in ('uploads','previews')
    and (storage.foldername(name))[1] = 'users'
    and (storage.foldername(name))[2] = auth.uid()::text);

create policy "own folder delete" on storage.objects for delete to authenticated
  using (bucket_id in ('uploads','previews')
    and ((storage.foldername(name))[2] = auth.uid()::text or public.is_staff()));

create policy "own originals read" on storage.objects for select to authenticated
  using (bucket_id = 'uploads' and ((storage.foldername(name))[2] = auth.uid()::text or public.is_staff()));

create policy "previews public read" on storage.objects for select using (bucket_id = 'previews');
