-- Avi's Little Gallery: private shared photo bucket
-- Replace the two example email addresses with the exact two account emails.
-- Run this in Supabase Dashboard -> SQL Editor -> New query.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avi-private-gallery',
  'avi-private-gallery',
  false,
  8388608,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update set
  public = false,
  file_size_limit = 8388608,
  allowed_mime_types = excluded.allowed_mime_types;

-- Both approved accounts can list/view photos in this bucket.
create policy "Avi gallery approved viewers"
on storage.objects for select
to authenticated
using (
  bucket_id = 'avi-private-gallery'
  and lower((auth.jwt() ->> 'email')) in (
    lower('YOUR_EMAIL@example.com'),
    lower('AVI_EMAIL@example.com')
  )
);

-- Both approved accounts can upload photos.
create policy "Avi gallery approved uploaders"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'avi-private-gallery'
  and lower((auth.jwt() ->> 'email')) in (
    lower('YOUR_EMAIL@example.com'),
    lower('AVI_EMAIL@example.com')
  )
);

-- Both approved accounts can delete photos from the shared gallery.
create policy "Avi gallery approved deleters"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'avi-private-gallery'
  and lower((auth.jwt() ->> 'email')) in (
    lower('YOUR_EMAIL@example.com'),
    lower('AVI_EMAIL@example.com')
  )
);
