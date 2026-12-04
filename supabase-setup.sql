-- Run this in Supabase SQL Editor.
-- The gateway Edge Function uses the service-role key server-side.
-- Keep both storage buckets PRIVATE.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avi-private-gallery', 'avi-private-gallery', false, 26214400, array['image/*']),
  ('avi-private-music', 'avi-private-music', false, 26214400, array['audio/*'])
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create table if not exists public.avi_shared_content (
  id text primary key,
  payload jsonb not null default '{"messages":[]}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.avi_shared_content enable row level security;
-- No anon/authenticated policies are created. Browser access goes through
-- the Edge Function, which uses the service-role key after checking the code.
