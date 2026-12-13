-- MenuQR: pega todo esto en Supabase > SQL Editor y dale "Run".

-- ============ Tablas ============
create table if not exists public.menu_negocio (
  id         uuid primary key default gen_random_uuid(),
  nombre     text not null,
  logo_url   text,
  whatsapp   text,
  owner_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.menu_categoria (
  id         uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references public.menu_negocio(id) on delete cascade,
  nombre     text not null,
  orden      int  not null default 0
);

create table if not exists public.menu_plato (
  id           uuid primary key default gen_random_uuid(),
  categoria_id uuid not null references public.menu_categoria(id) on delete cascade,
  nombre       text not null,
  descripcion  text,
  precio       numeric(12,0) not null default 0 check (precio >= 0),
  foto_url     text,
  disponible   boolean not null default true,
  created_at   timestamptz not null default now()
);

create index if not exists menu_categoria_negocio_idx on public.menu_categoria(negocio_id);
create index if not exists menu_plato_categoria_idx   on public.menu_plato(categoria_id);

-- Permisos de la API (lectura para todos, escritura solo con sesión; RLS filtra el resto)
grant select on public.menu_negocio, public.menu_categoria, public.menu_plato to anon, authenticated;
grant insert, update, delete on public.menu_negocio, public.menu_categoria, public.menu_plato to authenticated;

-- ============ RLS ============
alter table public.menu_negocio   enable row level security;
alter table public.menu_categoria enable row level security;
alter table public.menu_plato     enable row level security;

-- Todos pueden leer
create policy "lectura publica negocio"   on public.menu_negocio   for select using (true);
create policy "lectura publica categoria" on public.menu_categoria for select using (true);
create policy "lectura publica plato"     on public.menu_plato     for select using (true);

-- Solo el dueño escribe
create policy "dueno escribe negocio" on public.menu_negocio
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "dueno escribe categoria" on public.menu_categoria
  for all to authenticated
  using (exists (select 1 from public.menu_negocio n
                 where n.id = negocio_id and n.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.menu_negocio n
                 where n.id = negocio_id and n.owner_id = (select auth.uid())));

create policy "dueno escribe plato" on public.menu_plato
  for all to authenticated
  using (exists (select 1 from public.menu_categoria c
                 join public.menu_negocio n on n.id = c.negocio_id
                 where c.id = categoria_id and n.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.menu_categoria c
                 join public.menu_negocio n on n.id = c.negocio_id
                 where c.id = categoria_id and n.owner_id = (select auth.uid())));

-- ============ Storage (fotos) ============
-- Bucket público: cualquiera ve las fotos; cada dueño sube solo a su carpeta (<su user id>/...)
insert into storage.buckets (id, name, public)
values ('menu-fotos', 'menu-fotos', true)
on conflict (id) do nothing;

create policy "dueno sube fotos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'menu-fotos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "dueno edita fotos" on storage.objects
  for update to authenticated
  using (bucket_id = 'menu-fotos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "dueno borra fotos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'menu-fotos' and (storage.foldername(name))[1] = (select auth.uid())::text);
