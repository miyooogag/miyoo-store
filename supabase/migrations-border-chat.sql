-- Border avatar eksklusif + chat publik MIYOO STORE.
-- Border diklaim setelah pembeli punya >= 10 pesanan berstatus paid
-- (owner langsung punya tanpa klaim). Chat publik hanya bisa dikirim
-- pemilik border + owner; pesannya cuma lewat (tidak ada balasan).
create table if not exists public.avatar_borders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  border_key text not null default 'eksklusif',
  claimed_at timestamptz not null default now(),
  unique (user_id, border_key)
);

create table if not exists public.public_chat_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  name text not null,
  message text not null,
  is_owner boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists public_chat_messages_created_idx
  on public.public_chat_messages (created_at desc);

grant all on public.avatar_borders to service_role;
grant all on public.public_chat_messages to service_role;
grant select on public.public_chat_messages to anon, authenticated;

-- Foto profil pengirim disimpan di tiap pesan supaya muncul di bubble chat
-- (publik + ticker beranda). Dijalankan 2026-12-10.
alter table public.public_chat_messages
  add column if not exists avatar_url text;
