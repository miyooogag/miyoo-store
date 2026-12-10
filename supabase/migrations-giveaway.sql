-- Giveaway MIYOO STORE: tabel + giveaway pertama.
-- Peserta WAJIB login (akun pembeli), 1 akun = 1 entri (unique per user).
-- Pemenang diundi owner dari halaman /giveaway (slot machine).
create table if not exists public.giveaways (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  prizes jsonb not null default '[]'::jsonb,
  status text not null default 'open' check (status in ('open', 'drawn', 'closed')),
  created_at timestamptz not null default now(),
  drawn_at timestamptz
);

create table if not exists public.giveaway_entries (
  id uuid primary key default gen_random_uuid(),
  giveaway_id uuid not null references public.giveaways(id) on delete cascade,
  user_id uuid,
  name text not null,
  whatsapp text not null,
  created_at timestamptz not null default now()
);

create unique index if not exists giveaway_entries_one_per_user
  on public.giveaway_entries (giveaway_id, user_id);

create table if not exists public.giveaway_winners (
  id uuid primary key default gen_random_uuid(),
  giveaway_id uuid not null references public.giveaways(id) on delete cascade,
  entry_id uuid not null references public.giveaway_entries(id) on delete cascade,
  prize_label text not null,
  prize_slot int not null default 0,
  created_at timestamptz not null default now()
);

grant all on public.giveaways, public.giveaway_entries, public.giveaway_winners to service_role;

-- Giveaway pertama (hanya kalau belum ada yang sedang dibuka).
insert into public.giveaways (title, prizes, status)
select 'Giveaway MIYOO STORE 🎁',
  '[{"label":"Canva Invite 1 Bulan","winners":2},{"label":"Alight Motion Pro 1 Tahun","winners":1}]'::jsonb,
  'open'
where not exists (select 1 from public.giveaways where status = 'open');
