-- MIYOO STORE — migrasi Tahap 2. Jalankan di Supabase SQL Editor.
-- Aplikasi TIDAK menjalankan DDL; file ini hanya dokumentasi migrasi.
-- Aman dijalankan berulang (semua memakai IF NOT EXISTS).

-- Tabel notifikasi (broadcast produk + balasan chat tertarget)
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_user_id uuid references auth.users(id) on delete cascade,
  recipient_guest_id text,
  type text not null check (type in ('product','chat')),
  title text not null,
  body text not null,
  link text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists idx_notifications_recipient on public.notifications (recipient_user_id, recipient_guest_id, created_at);
create index if not exists idx_notifications_created on public.notifications (created_at desc);
alter table public.notifications enable row level security;
drop policy if exists "notifications anon read" on public.notifications;
create policy "notifications anon read" on public.notifications for select to anon using (true);
-- TIDAK ada policy insert/update/delete untuk anon: tulis & ubah hanya lewat service-role (API route server).

-- Bucket bukti pembayaran (privat; dibaca owner lewat service-role + signed URL)
insert into storage.buckets(id,name,public) values ('payment-proofs','payment-proofs',false) on conflict(id) do nothing;
-- JANGAN buat ulang bucket chat-images / product-images dan JANGAN ubah tabel chat yang sudah ada.

-- Pesanan tamu: pengikat guest_id supaya tamu bisa melihat pesanan/chat/
-- notifikasinya tanpa login. Saat tamu login, pesanan juga tercatat user_id.
alter table public.orders add column if not exists guest_id text;
create index if not exists idx_orders_guest_id on public.orders (guest_id);

-- Jejak bukti pembayaran pada pesanan (path privat di bucket payment-proofs).
alter table public.orders add column if not exists payment_proof_path text;

-- Kategori teks produk untuk filter katalog di beranda
-- (Semua, AI Tools, Editing, Desain, Produktivitas, Edukasi, Lainnya).
alter table public.products add column if not exists category text not null default 'Lainnya';
create index if not exists idx_products_category on public.products (category);
