-- MIYOO STORE database schema. Run in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.products (
 id uuid primary key default gen_random_uuid(),
 name text not null,
 slug text not null unique,
 description text,
 price bigint not null check(price >= 0),
 compare_at_price bigint check(compare_at_price is null or compare_at_price >= 0),
 image_url text,
 category_id uuid,
 stock integer,
 is_published boolean not null default false,
 is_featured boolean not null default false,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

create table if not exists public.orders (
 id uuid primary key default gen_random_uuid(),
 order_code text not null unique,
 customer_name text not null,
 customer_email text not null,
 whatsapp text,
 total_amount bigint not null check(total_amount >= 0),
 payment_method text not null check(payment_method in ('bank_transfer','qris')),
 payment_status text not null default 'pending' check(payment_status in ('pending','paid','failed','expired','refunded','waiting_verification')),
 order_status text not null default 'pending_payment',
 created_at timestamptz not null default now()
);
create table if not exists public.order_items (
 id uuid primary key default gen_random_uuid(),
 order_id uuid not null references public.orders(id) on delete cascade,
 product_id uuid references public.products(id),
 product_name text not null,
 quantity integer not null check(quantity > 0),
 unit_price bigint not null,
 line_total bigint not null
);
create table if not exists public.payments (
 id uuid primary key default gen_random_uuid(),
 order_id uuid not null references public.orders(id) on delete cascade,
 provider text not null,
 provider_reference text,
 status text not null default 'pending',
 amount bigint not null,
 verified_at timestamptz,
 created_at timestamptz not null default now()
);
create table if not exists public.payment_events (
 id uuid primary key default gen_random_uuid(),
 provider_event_id text unique,
 order_id uuid references public.orders(id),
 event_type text not null,
 payload jsonb not null default '{}'::jsonb,
 processed_at timestamptz,
 created_at timestamptz not null default now()
);
create table if not exists public.product_categories (
 id uuid primary key default gen_random_uuid(),
 name text not null,
 slug text not null unique,
 created_at timestamptz not null default now()
);
create table if not exists public.digital_inventory (
 id uuid primary key default gen_random_uuid(),
 product_id uuid not null references public.products(id) on delete cascade,
 delivery_type text not null check(delivery_type in ('file','code','manual','link')),
 private_storage_path text,
 digital_code text,
 is_assigned boolean not null default false,
 assigned_order_item_id uuid references public.order_items(id),
 created_at timestamptz not null default now()
);
create table if not exists public.deliveries (
 id uuid primary key default gen_random_uuid(),
 order_item_id uuid not null references public.order_items(id),
 status text not null default 'pending',
 delivered_at timestamptz,
 created_at timestamptz not null default now()
);
create table if not exists public.audit_logs (
 id uuid primary key default gen_random_uuid(),
 actor_email text,
 action text not null,
 entity_type text not null,
 entity_id uuid,
 details jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now()
);

-- Enable RLS. Public can only read published products.
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.payment_events enable row level security;
alter table public.product_categories enable row level security;
alter table public.digital_inventory enable row level security;
alter table public.deliveries enable row level security;
alter table public.audit_logs enable row level security;

drop policy if exists "published products are readable" on public.products;
create policy "published products are readable" on public.products for select using (is_published = true);
drop policy if exists "categories public read" on public.product_categories;
create policy "categories public read" on public.product_categories for select using (true);

-- Do not create public insert/update policies for owner data.
-- Server routes use service-role key and MUST perform explicit owner checks.
-- Never expose SUPABASE_SERVICE_ROLE_KEY to browser code.

insert into storage.buckets(id,name,public) values ('product-files','product-files',false) on conflict(id) do nothing;

-- Pesanan milik akun pembeli (Supabase Auth).
alter table public.orders add column if not exists user_id uuid references auth.users(id) on delete set null;
create index if not exists idx_orders_user_id on public.orders(user_id);



