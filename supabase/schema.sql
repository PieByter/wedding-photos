-- Jalankan seluruh file ini sekali di Supabase Dashboard -> SQL Editor -> New query.

-- 1. Bucket penyimpanan foto (bisa dibaca publik lewat URL)
insert into storage.buckets (id, name, public)
values ('wedding-photos', 'wedding-photos', true)
on conflict (id) do update set public = true;

-- 2. Tabel metadata foto
create table if not exists public.photos (
  id uuid primary key,
  storage_path text not null,
  guest_name text,
  caption text,
  width integer,
  height integer,
  created_at timestamptz not null default now()
);

create index if not exists photos_created_at_idx
  on public.photos (created_at desc);

-- 3. Kunci akses: hanya service role key (server) yang boleh membaca/menulis tabel.
--    Aplikasi tidak memakai anon key sama sekali.
alter table public.photos enable row level security;

-- Tidak ada policy untuk anon/authenticated.
-- Foto tetap bisa dibuka lewat public URL bucket, sesuai pengaturan public = true.
