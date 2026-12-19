create table if not exists vendors (
  id bigint generated always as identity primary key,
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  event_id bigint not null references events(id) on delete cascade,
  category_id bigint not null references categories(id),
  name text not null,
  contact text,
  status text not null default 'diincar' check (status in ('diincar','shortlist','dipilih','dicoret')),
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists packages (
  id bigint generated always as identity primary key,
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  vendor_id bigint not null references vendors(id) on delete cascade,
  name text not null,
  price bigint not null check (price >= 0),
  price_type text not null default 'tetap' check (price_type in ('tetap','per_tamu')),
  extra_cost bigint not null default 0 check (extra_cost >= 0),
  detail text,
  service text,
  price_note text,
  quoted_at date
);

alter table vendors enable row level security;
alter table packages enable row level security;

drop policy if exists "pemilik" on vendors;
create policy "pemilik" on vendors for all to authenticated
  using (owner = auth.uid()) with check (owner = auth.uid());
drop policy if exists "pemilik" on packages;
create policy "pemilik" on packages for all to authenticated
  using (owner = auth.uid()) with check (owner = auth.uid());

grant select, insert, update, delete on vendors, packages to authenticated;
