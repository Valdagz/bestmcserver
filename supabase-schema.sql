create table if not exists public.minecraft_servers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  software text not null,
  version text not null,
  memory text not null,
  region text not null,
  status text not null default 'provisioning',
  join_address text,
  created_at timestamptz not null default now()
);

create table if not exists public.server_files (
  id uuid primary key default gen_random_uuid(),
  server_id uuid not null references public.minecraft_servers(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  file_name text not null,
  file_path text not null,
  file_size bigint not null default 0,
  created_at timestamptz not null default now()
);

alter table public.minecraft_servers enable row level security;
alter table public.server_files enable row level security;

create policy "Users can read their own servers"
on public.minecraft_servers for select
using (auth.uid() = user_id);

create policy "Users can create their own servers"
on public.minecraft_servers for insert
with check (auth.uid() = user_id);

create policy "Users can update their own servers"
on public.minecraft_servers for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users can read their own files"
on public.server_files for select
using (auth.uid() = user_id);

create policy "Users can create their own file records"
on public.server_files for insert
with check (auth.uid() = user_id);

insert into storage.buckets (id, name, public)
values ('server-files', 'server-files', false)
on conflict (id) do nothing;

create policy "Users can upload their own server files"
on storage.objects for insert
with check (
  bucket_id = 'server-files'
  and auth.uid()::text = (storage.foldername(name))[1]
);

create policy "Users can read their own server files"
on storage.objects for select
using (
  bucket_id = 'server-files'
  and auth.uid()::text = (storage.foldername(name))[1]
);
