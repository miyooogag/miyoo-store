# MIYOO STORE — Starter Project

Fondasi aplikasi toko produk digital dengan Next.js, TypeScript, Tailwind CSS, dan Supabase.

## Yang sudah tersedia
- Homepage kawaii responsif dan katalog dari database.
- Detail produk.
- Checkout satu produk dan pembuatan order di PostgreSQL.
- Halaman detail order.
- Login OWNER melalui Supabase Auth.
- Dashboard awal untuk membuat draft produk dan publish/unpublish.
- SQL schema dengan tabel produk, pesanan, pembayaran, inventori digital, pengiriman, dan audit log.
- RLS dasar untuk katalog publik.

## Catatan cakupan yang jujur
Ini adalah **starter/MVP awal**, belum seluruh fitur marketplace dalam spesifikasi master. Belum diaktifkan: keranjang multi-item persisten, akun pelanggan, QRIS live, webhook Midtrans, verifikasi transfer di dashboard, upload file privat, signed download URL, kode digital otomatis, referral, email/WhatsApp, analitik lengkap, serta pengujian end-to-end. Jangan menerima pembayaran sungguhan sebelum integrasi pembayaran dan verifikasi server-side selesai.

## 1. Persiapan
Install Node.js versi 20.9 atau lebih baru. Buat project Supabase baru di https://supabase.com.

## 2. Siapkan database
1. Buka Supabase Dashboard → SQL Editor.
2. Jalankan seluruh isi `supabase/schema.sql`.
3. Dari Project Settings → API, salin Project URL dan anon/public key.
4. Simpan service role key untuk server saja. Jangan pernah memasukkannya ke variabel `NEXT_PUBLIC_`.

## 3. Buat akun OWNER
1. Supabase → Authentication → Users → Add user.
2. Buat satu user dengan email yang akan menjadi OWNER.
3. Matikan/ jangan sediakan sign-up publik untuk aplikasi.
4. Isi `OWNER_EMAIL` dengan email yang sama.
5. `NEXT_PUBLIC_OWNER_EMAIL` juga harus ditambahkan dengan email OWNER agar pemeriksaan awal di browser cocok. Catatan: otorisasi final wajib ditegakkan di server dan RLS sebelum produksi.

## 4. Konfigurasi lokal
Salin `.env.example` menjadi `.env.local`, lalu isi:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `OWNER_EMAIL`
- `NEXT_PUBLIC_OWNER_EMAIL`
- `NEXT_PUBLIC_STORE_URL`

Jangan commit `.env.local` ke Git.

## 5. Jalankan
```bash
npm install
npm run dev
```
Buka http://localhost:3000.

## 6. Uji alur dasar
1. Login di `/owner/login`.
2. Tambahkan produk di dashboard. Gunakan slug tanpa spasi, misalnya `template-notes-pink`.
3. Produk tersimpan sebagai draft.
4. Tekan Publish untuk menampilkan di homepage.
5. Buka produk, tekan Beli sekarang, lalu buat pesanan.
6. Periksa tabel `orders`, `order_items`, dan `payments` di Supabase.

## 7. Deploy ke Vercel
1. Push proyek ke repository Git.
2. Import repository di Vercel.
3. Tambahkan environment variables yang sama di Vercel Project Settings.
4. Deploy.
5. Tambahkan domain pada Vercel dan atur DNS sesuai instruksi Vercel.
6. Pastikan URL Supabase Auth redirect URLs memuat domain produksi.

## 8. Pembayaran QRIS/Midtrans
Buat akun merchant Midtrans dan lengkapi verifikasi bisnis. Setelah itu:
- Isi server key hanya pada `MIDTRANS_SERVER_KEY` di environment server.
- Isi client key pada `MIDTRANS_CLIENT_KEY` jika integrasi Snap/client digunakan.
- Implementasikan endpoint webhook server-side yang memvalidasi signature Midtrans.
- Cocokkan order ID, nominal, status transaksi, dan status settlement/capture.
- Simpan event ID/provider reference secara unik untuk idempotency.
- Ubah order menjadi `paid` hanya setelah verifikasi server berhasil.
- Trigger pengiriman digital dalam transaksi database setelah status paid.

Saat ini pilihan QRIS hanya mencatat metode yang dipilih dan status pending; **belum membuat QRIS sungguhan**.

## 9. Keamanan sebelum produksi — wajib
- Tambahkan middleware/server-side session check untuk semua `/owner/**` dan seluruh `/api/owner/**`.
- Gunakan satu OWNER ID tetap (bukan hanya email) dan cek role di server.
- Jangan gunakan service-role key dari komponen client.
- Pindahkan operasi tambah/edit/publish produk ke route handler server yang memvalidasi sesi OWNER.
- Tambahkan RLS policies untuk operasi OWNER yang sesuai atau gunakan server service-role hanya setelah verifikasi OWNER.
- Jangan pernah mengizinkan client mengubah status pembayaran.
- Jangan membuka bucket `product-files` ke publik.
- Implementasikan signed URL berdurasi singkat dan pemeriksaan order paid sebelum mengunduh.
- Tambahkan rate limit, audit log, CSRF/origin protection, validasi webhook, backup database, dan monitoring.
- Jalankan test keamanan dan alur pembayaran sandbox sebelum produksi.

## Struktur utama
```text
app/
  api/orders/route.ts
  checkout/page.tsx
  owner/login/page.tsx
  owner/page.tsx
  orders/[code]/page.tsx
  products/[slug]/page.tsx
components/
lib/
supabase/schema.sql
```

## Penting
Proyek ini tidak membuat akun admin tambahan dan tidak memiliki sistem multi-vendor. Namun, sebelum dipakai untuk transaksi publik, selesaikan daftar keamanan dan integrasi di atas. Jangan menganggap bukti transfer berupa gambar sebagai konfirmasi pembayaran otomatis.
