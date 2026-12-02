-- Lumina · Esquema principal
-- NOTA: la tabla "users" solicitada es auth.users (gestionada por Supabase Auth).
-- public.profiles extiende a auth.users 1:1.

create extension if not exists pg_trgm;

-- ───────── Roles ─────────
create table public.roles (
  id   smallint primary key,
  name text not null unique
);
insert into public.roles (id, name) values (1,'user'), (2,'moderator'), (3,'admin');

-- ───────── Perfiles ─────────
create table public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  username     text not null unique check (username ~ '^[a-z0-9_]{3,30}$'),
  display_name text check (char_length(display_name) <= 60),
  bio          text check (char_length(bio) <= 300),
  avatar_url   text,
  role_id      smallint not null default 1 references public.roles(id),
  is_banned    boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index profiles_role_idx on public.profiles (role_id);

-- ───────── Helpers de rol (SECURITY DEFINER evita recursión de RLS) ─────────
create or replace function public.current_role_id() returns smallint
language sql stable security definer set search_path = public as
$$ select role_id from public.profiles where id = auth.uid() $$;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as
$$ select coalesce((select role_id >= 2 from public.profiles where id = auth.uid()), false) $$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as
$$ select coalesce((select role_id >= 3 from public.profiles where id = auth.uid()), false) $$;

create or replace function public.is_current_user_banned() returns boolean
language sql stable security definer set search_path = public as
$$ select coalesce((select is_banned from public.profiles where id = auth.uid()), false) $$;

create or replace function public.set_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;

create trigger profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();

-- Solo admins (o SQL/service role, donde auth.uid() es null) cambian rol o baneo
create or replace function public.protect_profile_columns() returns trigger
language plpgsql as $$
begin
  if (new.role_id is distinct from old.role_id or new.is_banned is distinct from old.is_banned)
     and auth.uid() is not null and not public.is_admin() then
    raise exception 'insufficient privileges';
  end if;
  return new;
end $$;
create trigger profiles_protect before update on public.profiles
  for each row execute function public.protect_profile_columns();

-- Perfil automático al registrarse
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare base text; candidate text; n int := 0;
begin
  base := lower(regexp_replace(
    coalesce(new.raw_user_meta_data->>'username', split_part(new.email,'@',1)), '[^a-zA-Z0-9_]', '', 'g'));
  if char_length(base) < 3 then base := 'user' || substr(replace(new.id::text,'-',''),1,6); end if;
  base := left(base, 24);
  candidate := base;
  while exists (select 1 from public.profiles where username = candidate) loop
    n := n + 1; candidate := base || n::text;
  end loop;
  insert into public.profiles (id, username, display_name)
  values (new.id, candidate, left(coalesce(new.raw_user_meta_data->>'display_name', candidate), 60));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ───────── Categorías y etiquetas ─────────
create table public.categories (
  id          integer generated always as identity primary key,
  name        text not null unique check (char_length(name) between 2 and 40),
  slug        text not null unique,
  description text,
  created_at  timestamptz not null default now()
);

create table public.tags (
  id   integer generated always as identity primary key,
  name text not null check (char_length(name) between 1 and 30),
  slug text not null unique
);

-- ───────── Imágenes ─────────
create table public.images (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references public.profiles(id) on delete cascade,
  category_id         integer references public.categories(id) on delete set null,
  title               text not null check (char_length(title) between 3 and 120),
  description         text check (char_length(description) <= 2000),
  storage_path        text not null unique,   -- bucket privado "uploads"
  preview_path        text not null unique,   -- bucket público "previews"
  width               integer not null,
  height              integer not null,
  size_bytes          bigint  not null,
  mime_type           text    not null default 'image/webp',
  download_permission text    not null default 'authenticated'
                      check (download_permission in ('public','authenticated','owner')),
  status              text    not null default 'published'
                      check (status in ('published','hidden','removed')),
  views_count         bigint  not null default 0,
  downloads_count     bigint  not null default 0,
  favorites_count     bigint  not null default 0,
  popularity          bigint  generated always as (views_count + favorites_count * 5 + downloads_count * 3) stored,
  search              tsvector generated always as
                      (to_tsvector('simple', coalesce(title,'') || ' ' || coalesce(description,''))) stored,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index images_user_idx       on public.images (user_id);
create index images_category_idx   on public.images (category_id);
create index images_recent_idx     on public.images (created_at desc) where status = 'published';
create index images_popular_idx    on public.images (popularity desc)  where status = 'published';
create index images_search_idx     on public.images using gin (search);
create index images_title_trgm_idx on public.images using gin (title gin_trgm_ops);
create trigger images_updated before update on public.images
  for each row execute function public.set_updated_at();

create table public.image_tags (
  image_id uuid    not null references public.images(id) on delete cascade,
  tag_id   integer not null references public.tags(id)   on delete cascade,
  primary key (image_id, tag_id)
);
create index image_tags_tag_idx on public.image_tags (tag_id);

-- ───────── Favoritos y colecciones ─────────
create table public.favorites (
  user_id    uuid not null references public.profiles(id) on delete cascade,
  image_id   uuid not null references public.images(id)   on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, image_id)
);
create index favorites_image_idx on public.favorites (image_id);

create table public.collections (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  name        text not null check (char_length(name) between 2 and 60),
  description text check (char_length(description) <= 300),
  is_public   boolean not null default false,
  created_at  timestamptz not null default now()
);
create index collections_user_idx on public.collections (user_id);

create table public.collection_images (
  collection_id uuid not null references public.collections(id) on delete cascade,
  image_id      uuid not null references public.images(id)      on delete cascade,
  added_at      timestamptz not null default now(),
  primary key (collection_id, image_id)
);
create index collection_images_image_idx on public.collection_images (image_id);

-- ───────── Descargas, vistas, comentarios ─────────
create table public.downloads (
  id         bigint generated always as identity primary key,
  image_id   uuid not null references public.images(id) on delete cascade,
  user_id    uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index downloads_user_idx  on public.downloads (user_id, created_at desc);
create index downloads_image_idx on public.downloads (image_id);

create table public.views (
  id         bigint generated always as identity primary key,
  image_id   uuid not null references public.images(id) on delete cascade,
  viewer_id  uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index views_image_time_idx on public.views (image_id, created_at desc);
create index views_time_idx       on public.views (created_at);

create table public.comments (
  id         uuid primary key default gen_random_uuid(),
  image_id   uuid not null references public.images(id)   on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  body       text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index comments_image_idx on public.comments (image_id, created_at desc);

-- ───────── Contadores y funciones ─────────
create or replace function public.bump_favorites() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    update public.images set favorites_count = favorites_count + 1 where id = new.image_id;
  else
    update public.images set favorites_count = greatest(favorites_count - 1, 0) where id = old.image_id;
  end if;
  return null;
end $$;
create trigger favorites_count_trg after insert or delete on public.favorites
  for each row execute function public.bump_favorites();

create or replace function public.bump_downloads() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.images set downloads_count = downloads_count + 1 where id = new.image_id;
  return null;
end $$;
create trigger downloads_count_trg after insert on public.downloads
  for each row execute function public.bump_downloads();

create or replace function public.register_view(p_image_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.images where id = p_image_id and status = 'published') then return; end if;
  insert into public.views (image_id, viewer_id) values (p_image_id, auth.uid());
  update public.images set views_count = views_count + 1 where id = p_image_id;
end $$;

create or replace function public.set_image_status(p_image_id uuid, p_status text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'insufficient privileges'; end if;
  if p_status not in ('published','hidden','removed') then raise exception 'invalid status'; end if;
  update public.images set status = p_status where id = p_image_id;
end $$;

create or replace function public.trending_images(p_days int default 7, p_limit int default 24, p_offset int default 0)
returns setof public.images language sql stable security definer set search_path = public as $$
  select i.* from public.images i
  left join (select image_id, count(*) c from public.views
             where created_at > now() - make_interval(days => p_days) group by image_id) v on v.image_id = i.id
  left join (select image_id, count(*) c from public.favorites
             where created_at > now() - make_interval(days => p_days) group by image_id) f on f.image_id = i.id
  where i.status = 'published'
  order by coalesce(v.c,0) + coalesce(f.c,0) * 5 desc, i.created_at desc
  limit p_limit offset p_offset
$$;

create or replace function public.admin_stats() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'insufficient privileges'; end if;
  return jsonb_build_object(
    'users',         (select count(*) from public.profiles),
    'images',        (select count(*) from public.images where status <> 'removed'),
    'downloads',     (select count(*) from public.downloads),
    'views',         (select coalesce(sum(views_count),0) from public.images),
    'new_users_7d',  (select count(*) from public.profiles where created_at > now() - interval '7 days'),
    'new_images_7d', (select count(*) from public.images   where created_at > now() - interval '7 days'),
    'recent_images', (select coalesce(jsonb_agg(t), '[]') from (
        select i.id, i.title, i.status, i.created_at, p.username
        from public.images i join public.profiles p on p.id = i.user_id
        order by i.created_at desc limit 8) t),
    'recent_users',  (select coalesce(jsonb_agg(t), '[]') from (
        select id, username, created_at from public.profiles order by created_at desc limit 8) t)
  );
end $$;

grant execute on function public.register_view(uuid) to anon, authenticated;
grant execute on function public.trending_images(int,int,int) to anon, authenticated;
grant execute on function public.set_image_status(uuid,text) to authenticated;
grant execute on function public.admin_stats() to authenticated;

-- Columnas protegidas: los usuarios no pueden tocar contadores ni estado
revoke insert, update on public.images from anon, authenticated;
grant insert (user_id, category_id, title, description, storage_path, preview_path,
              width, height, size_bytes, mime_type, download_permission)
  on public.images to authenticated;
grant update (title, description, category_id, download_permission) on public.images to authenticated;
