-- Nobar (nonton bareng) MIYOO STORE.
-- Satu room utama (id 'main'): video YouTube + status play/pause + posisi,
-- disinkronkan ke semua penonton. Karakter pixel gacha (49 karakter,
-- char-01..49) jadi avatar penonton di kursi bioskop. Chat room dengan
-- bubble di atas karakter pengirim. Riwayat chat terhapus setelah 3 jam
-- (dibersihkan di API), penonton dianggap pergi kalau > 60 detik tanpa heartbeat.
create table if not exists public.user_characters (
  user_id uuid primary key,
  character_idx integer not null check (character_idx between 1 and 49),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.nobar_room (
  id text primary key,
  video_id text,
  is_playing boolean not null default false,
  position numeric not null default 0,
  updated_at timestamptz not null default now(),
  set_by uuid
);
insert into public.nobar_room (id) values ('main') on conflict (id) do nothing;

create table if not exists public.nobar_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  name text not null,
  message text not null,
  created_at timestamptz not null default now()
);
create index if not exists nobar_messages_created_idx
  on public.nobar_messages (created_at desc);

create table if not exists public.nobar_presence (
  user_id uuid primary key,
  name text not null,
  character_idx integer not null,
  avatar_url text,
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now()
);

grant all on public.user_characters to service_role;
grant all on public.nobar_room to service_role;
grant all on public.nobar_messages to service_role;
grant all on public.nobar_presence to service_role;
grant select on public.nobar_room to anon, authenticated;
grant select on public.nobar_messages to anon, authenticated;
grant select on public.nobar_presence to anon, authenticated;

-- Pesan GIF di room nobar (ditambah 2026-12-10): gif_url berisi link GIF
-- (Giphy dsb.); message boleh kosong kalau pesannya cuma GIF.
alter table public.nobar_messages add column if not exists gif_url text;
