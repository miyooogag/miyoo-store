-- Hadiah Nobar (2026-12-10): hadiah emoji gratis + hadiah produk toko.
-- Hadiah emoji langsung tercatat di tabel gifts. Hadiah produk dibuat sebagai
-- pesanan (orders.gift_recipient_id/name) + baris gifts (order_code);
-- masuk ke profil penerima (Diterima) setelah pesanan dibayar.
create table if not exists public.gifts (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null,
  sender_name text not null default '',
  recipient_id uuid not null,
  recipient_name text not null default '',
  gift_type text not null check (gift_type in ('emoji', 'product')),
  gift_key text not null,
  gift_label text not null,
  product_id uuid,
  order_code text,
  created_at timestamptz not null default now()
);
create index if not exists idx_gifts_recipient on public.gifts (recipient_id, created_at desc);
create index if not exists idx_gifts_sender on public.gifts (sender_id, created_at desc);
grant all on public.gifts to service_role;
grant select on public.gifts to anon, authenticated;
alter table public.orders add column if not exists gift_recipient_id uuid;
alter table public.orders add column if not exists gift_recipient_name text;
