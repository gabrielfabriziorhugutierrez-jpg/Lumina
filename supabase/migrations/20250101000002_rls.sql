-- Lumina · Row Level Security
alter table public.roles             enable row level security;
alter table public.profiles          enable row level security;
alter table public.categories        enable row level security;
alter table public.tags              enable row level security;
alter table public.images            enable row level security;
alter table public.image_tags        enable row level security;
alter table public.favorites         enable row level security;
alter table public.collections       enable row level security;
alter table public.collection_images enable row level security;
alter table public.downloads         enable row level security;
alter table public.views             enable row level security;
alter table public.comments          enable row level security;

-- roles
create policy roles_read on public.roles for select using (true);

-- profiles
create policy profiles_read   on public.profiles for select using (true);
create policy profiles_update on public.profiles for update
  using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());

-- categories
create policy categories_read  on public.categories for select using (true);
create policy categories_write on public.categories for all
  using (public.is_staff()) with check (public.is_staff());

-- tags
create policy tags_read   on public.tags for select using (true);
create policy tags_insert on public.tags for insert to authenticated with check (not public.is_current_user_banned());
create policy tags_delete on public.tags for delete using (public.is_staff());

-- images
create policy images_read on public.images for select
  using (status = 'published' or user_id = auth.uid() or public.is_staff());
create policy images_insert on public.images for insert to authenticated
  with check (user_id = auth.uid() and not public.is_current_user_banned());
create policy images_update on public.images for update to authenticated
  using (user_id = auth.uid() or public.is_staff()) with check (user_id = auth.uid() or public.is_staff());
create policy images_delete on public.images for delete to authenticated
  using (user_id = auth.uid() or public.is_staff());

-- image_tags
create policy image_tags_read on public.image_tags for select
  using (exists (select 1 from public.images i where i.id = image_id));
create policy image_tags_insert on public.image_tags for insert to authenticated
  with check (exists (select 1 from public.images i where i.id = image_id and (i.user_id = auth.uid() or public.is_staff())));
create policy image_tags_delete on public.image_tags for delete to authenticated
  using (exists (select 1 from public.images i where i.id = image_id and (i.user_id = auth.uid() or public.is_staff())));

-- favorites
create policy favorites_read   on public.favorites for select to authenticated using (user_id = auth.uid());
create policy favorites_insert on public.favorites for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from public.images i where i.id = image_id));
create policy favorites_delete on public.favorites for delete to authenticated using (user_id = auth.uid());

-- collections
create policy collections_read   on public.collections for select using (is_public or user_id = auth.uid());
create policy collections_insert on public.collections for insert to authenticated
  with check (user_id = auth.uid() and not public.is_current_user_banned());
create policy collections_update on public.collections for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy collections_delete on public.collections for delete to authenticated using (user_id = auth.uid());

-- collection_images
create policy collection_images_read on public.collection_images for select
  using (exists (select 1 from public.collections c where c.id = collection_id and (c.is_public or c.user_id = auth.uid())));
create policy collection_images_insert on public.collection_images for insert to authenticated
  with check (exists (select 1 from public.collections c where c.id = collection_id and c.user_id = auth.uid())
              and exists (select 1 from public.images i where i.id = image_id));
create policy collection_images_delete on public.collection_images for delete to authenticated
  using (exists (select 1 from public.collections c where c.id = collection_id and c.user_id = auth.uid()));

-- downloads (inserta el servidor con service role) y views (solo vía RPC)
create policy downloads_read on public.downloads for select to authenticated
  using (user_id = auth.uid() or public.is_staff());
create policy views_read on public.views for select to authenticated using (public.is_staff());

-- comments
create policy comments_read   on public.comments for select
  using (exists (select 1 from public.images i where i.id = image_id));
create policy comments_insert on public.comments for insert to authenticated
  with check (user_id = auth.uid() and not public.is_current_user_banned()
              and exists (select 1 from public.images i where i.id = image_id));
create policy comments_delete on public.comments for delete to authenticated
  using (user_id = auth.uid() or public.is_staff());
