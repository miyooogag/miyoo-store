-- Toko Border: 9 border avatar baru yang dibeli semua pengguna pakai coin.
-- Satu border yang dipakai per pengguna (is_equipped); border eksklusif
-- yang sudah diklaim langsung ditandai terpasang.
alter table public.avatar_borders
  add column if not exists is_equipped boolean not null default false;

create index if not exists avatar_borders_equipped_idx
  on public.avatar_borders (user_id, is_equipped);

-- Border eksklusif yang sudah diklaim langsung terpasang.
update public.avatar_borders
  set is_equipped = true
  where border_key = 'eksklusif';
