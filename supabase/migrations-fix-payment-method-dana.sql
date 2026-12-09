-- MIYOO STORE — izinkan payment_method 'dana' di tabel orders.
-- Jalankan di Supabase SQL Editor (satu langkah, copy-paste seluruh file ini).
-- Aplikasi TIDAK menjalankan DDL; file ini hanya dokumentasi migrasi.
-- Aman dijalankan berulang.
--
-- Latar: skema awal membatasi payment_method ke ('bank_transfer','qris')
-- (lihat supabase/schema.sql baris 27). Sejak 2026-12-09 checkout hanya
-- memakai DANA, sehingga INSERT pesanan 'dana' selalu gagal CHECK dan
-- checkout mengembalikan 500 "Pesanan gagal dibuat. Periksa konfigurasi
-- database." — padahal produk dan koneksi database-nya sehat. Setelah
-- migrasi ini dijalankan, tombol "Buat pesanan" kembali berfungsi.

DO $$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.orders'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%payment_method%'
  LOOP
    EXECUTE 'ALTER TABLE public.orders DROP CONSTRAINT ' || quote_ident(r.conname);
  END LOOP;
END $$;

ALTER TABLE public.orders
  ADD CONSTRAINT orders_payment_method_check
  CHECK (payment_method IN ('bank_transfer', 'qris', 'dana'));
