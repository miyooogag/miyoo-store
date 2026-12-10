-- Saldo MIYOO STORE (2026-12-10): dompet pengguna untuk hadiah + belanja.
-- Isi saldo: top-up DANA manual (QR + bukti, owner setujui) -> credit_wallet.
-- Pakai saldo: checkout & hadiah produk Nobar -> spend_wallet (atomik:
-- potong hanya kalau saldo cukup, gagal kalau tidak).
create table if not exists public.wallets (
  user_id uuid primary key,
  balance bigint not null default 0,
  updated_at timestamptz not null default now()
);
create table if not exists public.wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  type text not null check (type in ('topup', 'gift', 'purchase', 'refund')),
  amount bigint not null,
  description text not null default '',
  reference_code text,
  created_at timestamptz not null default now()
);
create index if not exists idx_wallet_tx_user on public.wallet_transactions (user_id, created_at desc);
create table if not exists public.topups (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  customer_name text not null default '',
  customer_email text not null default '',
  amount bigint not null check (amount > 0),
  payment_status text not null default 'pending' check (payment_status in ('pending', 'waiting_verification', 'paid', 'failed')),
  payment_proof_path text,
  created_at timestamptz not null default now()
);
create index if not exists idx_topups_user on public.topups (user_id, created_at desc);
grant all on public.wallets to service_role;
grant all on public.wallet_transactions to service_role;
grant all on public.topups to service_role;
grant select on public.wallets to anon, authenticated;
grant select on public.wallet_transactions to anon, authenticated;
grant select on public.topups to anon, authenticated;
create or replace function public.spend_wallet(p_user_id uuid, p_amount bigint, p_type text, p_description text, p_reference text)
returns boolean language plpgsql security definer as $$
begin
  update public.wallets set balance = balance - p_amount, updated_at = now()
  where user_id = p_user_id and balance >= p_amount;
  if not found then
    return false;
  end if;
  insert into public.wallet_transactions (user_id, type, amount, description, reference_code)
  values (p_user_id, p_type, -p_amount, p_description, p_reference);
  return true;
end;
$$;
create or replace function public.credit_wallet(p_user_id uuid, p_amount bigint, p_description text, p_reference text)
returns void language plpgsql security definer as $$
begin
  insert into public.wallets (user_id, balance) values (p_user_id, p_amount)
  on conflict (user_id) do update set balance = public.wallets.balance + p_amount, updated_at = now();
  insert into public.wallet_transactions (user_id, type, amount, description, reference_code)
  values (p_user_id, 'topup', p_amount, p_description, p_reference);
end;
$$;
grant execute on function public.spend_wallet(uuid, bigint, text, text, text) to service_role;
grant execute on function public.credit_wallet(uuid, bigint, text, text) to service_role;
