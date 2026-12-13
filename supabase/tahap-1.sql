-- Jalankan SETELAH membuat user di Authentication > Users
create table if not exists events (
  id bigint generated always as identity primary key,
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  guests int check (guests >= 0),
  in_main_budget boolean not null default true,
  own_budget bigint,
  position int not null default 0
);

create table if not exists categories (
  id bigint generated always as identity primary key,
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  unique (owner, name)
);

alter table events enable row level security;
alter table categories enable row level security;

drop policy if exists "pemilik" on events;
create policy "pemilik" on events for all to authenticated
  using (owner = auth.uid()) with check (owner = auth.uid());
drop policy if exists "pemilik" on categories;
create policy "pemilik" on categories for all to authenticated
  using (owner = auth.uid()) with check (owner = auth.uid());

grant select, insert, update, delete on events, categories to authenticated;

insert into events (owner, name, guests, in_main_budget, position)
select u.id, v.name, v.guests, v.main, v.pos
from (select id from auth.users order by created_at limit 1) u,
(values
  ('Sangjit', 30, true, 1),
  ('Prewedding', null::int, true, 2),
  ('Pemberkatan & Hari H', 300, true, 3),
  ('Honeymoon', null, false, 4),
  ('Makan Keluarga (opsional)', null, false, 5)
) v(name, guests, main, pos)
where not exists (select 1 from events);

insert into categories (owner, name)
select u.id, v.name
from (select id from auth.users order by created_at limit 1) u,
(values ('EO'), ('Gaun'), ('Dekorasi')) v(name)
on conflict do nothing;
