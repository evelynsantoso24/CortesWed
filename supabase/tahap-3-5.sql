-- Jalankan SEKALI di SQL Editor Supabase (setelah tahap-1 dan tahap-2).

-- ===== Tahap 3: lampiran =====
create table if not exists attachments (
  id bigint generated always as identity primary key,
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  vendor_id bigint not null references vendors(id) on delete cascade,
  kind text not null check (kind in ('foto','pdf','link')),
  title text not null,
  url text,
  path text,
  created_at timestamptz not null default now()
);

-- ===== Tahap 4: budget dan skenario =====
create table if not exists settings (
  owner uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  main_budget bigint not null default 500000000 check (main_budget >= 0)
);

create table if not exists scenarios (
  id bigint generated always as identity primary key,
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  reserve_pct numeric not null default 10 check (reserve_pct >= 0 and reserve_pct <= 100),
  approved boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists scenario_items (
  id bigint generated always as identity primary key,
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  scenario_id bigint not null references scenarios(id) on delete cascade,
  package_id bigint not null references packages(id) on delete cascade,
  payer text not null default 'belum' check (payer in ('perempuan','laki-laki','belum')),
  unique (scenario_id, package_id)
);

-- ===== Tahap 5: pembayaran =====
create table if not exists payments (
  id bigint generated always as identity primary key,
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  package_id bigint not null references packages(id) on delete cascade,
  kind text not null default 'dp' check (kind in ('dp','pelunasan')),
  amount bigint not null check (amount >= 0),
  due_date date,
  paid boolean not null default false
);

-- ===== Aturan akses: hanya pemilik =====
alter table attachments enable row level security;
alter table settings enable row level security;
alter table scenarios enable row level security;
alter table scenario_items enable row level security;
alter table payments enable row level security;

drop policy if exists "pemilik" on attachments;
create policy "pemilik" on attachments for all to authenticated using (owner = auth.uid()) with check (owner = auth.uid());
drop policy if exists "pemilik" on settings;
create policy "pemilik" on settings for all to authenticated using (owner = auth.uid()) with check (owner = auth.uid());
drop policy if exists "pemilik" on scenarios;
create policy "pemilik" on scenarios for all to authenticated using (owner = auth.uid()) with check (owner = auth.uid());
drop policy if exists "pemilik" on scenario_items;
create policy "pemilik" on scenario_items for all to authenticated using (owner = auth.uid()) with check (owner = auth.uid());
drop policy if exists "pemilik" on payments;
create policy "pemilik" on payments for all to authenticated using (owner = auth.uid()) with check (owner = auth.uid());

grant select, insert, update, delete on attachments, settings, scenarios, scenario_items, payments to authenticated;

-- ===== Tempat simpan file (privat, maks 10 MB per file) =====
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('lampiran', 'lampiran', false, 10485760,
  array['image/jpeg','image/png','image/webp','image/heic','application/pdf'])
on conflict (id) do nothing;

drop policy if exists "lampiran pemilik baca" on storage.objects;
create policy "lampiran pemilik baca" on storage.objects for select to authenticated
  using (bucket_id = 'lampiran' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "lampiran pemilik unggah" on storage.objects;
create policy "lampiran pemilik unggah" on storage.objects for insert to authenticated
  with check (bucket_id = 'lampiran' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "lampiran pemilik hapus" on storage.objects;
create policy "lampiran pemilik hapus" on storage.objects for delete to authenticated
  using (bucket_id = 'lampiran' and (storage.foldername(name))[1] = auth.uid()::text);
