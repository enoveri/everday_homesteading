-- Products and stock. Safe to run more than once.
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
