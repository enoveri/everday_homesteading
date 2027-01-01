-- Products, stock, orders and shop settings. Safe to run more than once.
-- Statements are separated by a blank line: scripts/db-setup.mjs relies on it.

create table if not exists products (
  slug text primary key,
  -- Highest first, so the newest product leads.
  position bigint generated always as identity,
  name text not null check (name <> ''),
  department text not null check (department in ('beauty', 'kitchen', 'home', 'fashion', 'shoes-bags', 'electronics', 'sports')),
  aisle text not null,
  unit text not null,
  description text not null default '',
  -- Whole Uganda shillings.
  price integer not null check (price > 0),
  was integer check (was > price),
  cost integer not null check (cost >= 0),
  stock integer not null default 0 check (stock >= 0),
  reorder_at integer not null default 0 check (reorder_at >= 0),
  hidden boolean not null default false,
  rating real not null default 0,
  ratings integer not null default 0,
  images jsonb not null default '[]',
  options jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists stock_movements (
  id bigint generated always as identity primary key,
  slug text not null references products (slug),
  name text not null,
  change integer not null check (change <> 0),
  reason text not null,
  created_at timestamptz not null default now()
);

create index if not exists stock_movements_slug on stock_movements (slug, id desc);

create table if not exists orders (
  id bigint generated always as identity (start with 1001) primary key,
  -- The unguessable part of the customer's order link.
  token uuid not null unique,
  -- Sent by the checkout page, so a retry can't create a second order.
  request_id uuid not null unique,
  -- Keyed fingerprint of the sender's address, only used to limit abuse.
  source text not null,
  name text not null check (name <> ''),
  phone text not null,
  area text not null,
  address text not null,
  note text not null default '',
  payment text not null check (payment in ('MTN MoMo', 'Airtel Money', 'Cash on delivery')),
  payment_ref text,
  paid_at timestamptz,
  status text not null default 'New' check (status in ('New', 'Packing', 'Out for delivery', 'Delivered', 'Cancelled', 'Refunded')),
  -- Whole Uganda shillings, without delivery.
  total integer not null check (total > 0),
  -- Null means the fee is agreed by phone.
  delivery integer check (delivery >= 0),
  -- Names, prices and costs are copied, so later changes don't rewrite old orders.
  lines jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists orders_created on orders (created_at);

-- Each save adds a version and the highest one is used, so old payment numbers can be traced.
create table if not exists shop_settings (
  version integer primary key check (version > 0),
  data jsonb not null,
  created_at timestamptz not null default now()
);
