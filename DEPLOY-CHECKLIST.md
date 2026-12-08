# Checklist sebelum MIYOO STORE dibuka ke publik

- [ ] Jalankan `supabase/schema.sql` pada project Supabase yang benar.
- [ ] Buat tepat satu akun OWNER melalui Supabase Auth.
- [ ] Tambahkan verifikasi owner di server untuk seluruh route dashboard dan API.
- [ ] Pastikan service role key hanya berada di server.
- [ ] Terapkan RLS untuk seluruh tabel sensitif.
- [ ] Selesaikan integrasi Midtrans/Xendit dan verifikasi signature webhook.
- [ ] Uji webhook berulang (idempotency).
- [ ] Selesaikan upload private storage dan signed download URL.
- [ ] Pastikan hanya order berstatus paid yang dapat menerima produk digital.
- [ ] Uji backup, rate limit, logging, dan pemulihan kegagalan.
- [ ] Jalankan pengujian sandbox end-to-end sebelum menerima uang sungguhan.
