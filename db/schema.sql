-- Products, stock, orders, shop settings, staff and customers. Safe to run more than once.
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

alter table shop_settings add column if not exists changed_by text;

create table if not exists staff (
  id uuid primary key default gen_random_uuid(),
  name text not null check (name <> ''),
  -- Always lower case.
  email text not null unique check (email = lower(email)),
  role text not null check (role in ('CEO', 'App Manager', 'Technical Support', 'Stock keeper', 'Accountant', 'Customer Support')),
  status text not null default 'Invited' check (status in ('Invited', 'Active', 'Suspended')),
  password_hash text,
  -- Raised with each new password, which signs out older sessions.
  session_version integer not null default 1,
  invite_hash text unique,
  invite_expires timestamptz,
  failed integer not null default 0,
  locked_until timestamptz,
  order_emails boolean not null default true,
  last_sign_in timestamptz,
  created_at timestamptz not null default now(),
  check (status <> 'Active' or password_hash is not null)
);

-- Brings a staff table made before the CEO hierarchy up to date.
alter table staff drop constraint if exists staff_role_check;

update staff set role = case role when 'Owner' then 'CEO' when 'Manager' then 'App Manager' else 'Customer Support' end where role in ('Owner', 'Manager', 'Support');

alter table staff add constraint staff_role_check check (role in ('CEO', 'App Manager', 'Technical Support', 'Stock keeper', 'Accountant', 'Customer Support'));

-- What this person can do, when the CEO chose something other than the role's defaults.
alter table staff add column if not exists access text[];

-- Password links the person asked for themselves, to limit how many are sent.
alter table staff add column if not exists link_sent timestamptz;

alter table staff add column if not exists links integer not null default 0;

-- Browsers that asked for new-order notifications. No staff_id means the shared login.
create table if not exists push_subscriptions (
  endpoint text primary key,
  staff_id uuid references staff (id) on delete cascade,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

-- Shoppers who signed in with Google. Never mixed with staff.
create table if not exists customers (
  id uuid primary key default gen_random_uuid(),
  -- Google's permanent ID for the person.
  google_id text not null unique,
  email text not null,
  name text not null check (name <> ''),
  -- From their latest order, to fill in checkout.
  phone text not null default '',
  area text not null default '',
  address text not null default '',
  last_sign_in timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- Null for orders placed without signing in.
alter table orders add column if not exists customer_id uuid references customers (id) on delete set null;

create index if not exists orders_customer on orders (customer_id, id desc);
