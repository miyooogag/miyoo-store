# MIYOO STORE — Owner

Web owner terpisah dari web toko. Keduanya terhubung lewat **proyek Supabase yang sama** (produk, pesanan, chat, notifikasi), jadi data selalu sinkron. Bedanya hanya tampilan & alamat: web ini dashboard admin bersih (slate/indigo, tanpa tema pixel toko).

## Halaman

- `/` → redirect ke `/owner`
- `/owner` — dashboard: statistik, Transaksi, Produk, Chat pembeli, Pelanggan, Pengaturan + lonceng notifikasi
- `/owner/login` — login khusus owner (email dicek server-side vs `OWNER_EMAIL`)
- `/profil` — nama tampilan + foto profil owner (foto disimpan sebagai file di bucket `avatars`)

## API routes

- `/api/auth/session` — sinkronisasi sesi browser → cookie server
- `/api/chat/conversations`, `/api/chat/messages`, `/api/chat/upload` — chat owner ↔ pembeli
- `/api/notifications`, `/api/notifications/read` — lonceng notifikasi
- `/api/owner/logout`, `/api/owner/orders`, `/api/owner/products`, `/api/owner/proof`, `/api/owner/upload` — area owner
- `/api/profile/avatar` — upload foto profil ke bucket `avatars`

## Deploy (Vercel)

Buat proyek Vercel baru dari repo yang sama (`miyoo-store`), dengan **Root Directory `owner-app`**. Isi Environment Variables yang sama seperti web toko:

`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `OWNER_EMAIL`, `NEXT_PUBLIC_OWNER_EMAIL` (plus `BANK_NAME`, `BANK_ACCOUNT_NUMBER`, `BANK_ACCOUNT_HOLDER` bila sudah ada).

## Jalankan lokal

```bash
cd owner-app
npm install
npm run build
npm run dev
```
