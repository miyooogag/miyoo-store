-- Panel Testimoni MIYOO STORE: ulasan pembeli (bintang 1-5 + pesan).
-- Pembeli WAJIB login, 1 akun = 1 testimoni. Testimoni baru berstatus
-- belum disetujui; owner menyetujui/menolaknya dari halaman /testimoni.
-- Hanya testimoni yang disetujui yang tampil publik (beranda + /testimoni).
create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  name text not null,
  rating int not null check (rating >= 1 and rating <= 5),
  message text not null,
  is_verified boolean not null default false,
  is_approved boolean not null default false,
  created_at timestamptz not null default now()
);

create unique index if not exists testimonials_one_per_user
  on public.testimonials (user_id);

grant all on public.testimonials to service_role;
grant select on public.testimonials to anon, authenticated;
