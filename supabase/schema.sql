-- APARNA COLLECTIONS – PostgreSQL / Supabase schema
-- The app creates these tables automatically on first start when DATABASE_URL is set,
-- and seeds the sample catalogue. Run this file manually only if you prefer to
-- provision the database yourself (Supabase → SQL Editor → paste → Run).
--
-- Each collection is a table of JSON documents (id + jsonb). The document shapes
-- are defined in lib/types.ts. Indexes below cover the lookups the app performs.

create table if not exists ac_users           (id text primary key, data jsonb not null, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table if not exists ac_products        (id text primary key, data jsonb not null, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table if not exists ac_categories      (id text primary key, data jsonb not null, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table if not exists ac_orders          (id text primary key, data jsonb not null, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table if not exists ac_coupons         (id text primary key, data jsonb not null, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table if not exists ac_reviews         (id text primary key, data jsonb not null, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table if not exists ac_banners         (id text primary key, data jsonb not null, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table if not exists ac_settings        (id text primary key, data jsonb not null, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table if not exists ac_subscribers     (id text primary key, data jsonb not null, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table if not exists ac_notify_requests (id text primary key, data jsonb not null, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table if not exists ac_carts           (id text primary key, data jsonb not null, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table if not exists ac_messages        (id text primary key, data jsonb not null, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table if not exists ac_outbox          (id text primary key, data jsonb not null, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table if not exists ac_password_resets (id text primary key, data jsonb not null, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table if not exists ac_chatbot         (id text primary key, data jsonb not null, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table if not exists ac_chat_sessions   (id text primary key, data jsonb not null, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table if not exists ac_chat_searches   (id text primary key, data jsonb not null, created_at timestamptz not null default now(), updated_at timestamptz not null default now());

create unique index if not exists ac_users_email      on ac_users ((data->>'email'));
create unique index if not exists ac_products_slug    on ac_products ((data->>'slug'));
create unique index if not exists ac_products_sku     on ac_products ((upper(data->>'sku')));
create index        if not exists ac_products_status  on ac_products ((data->>'status'));
create index        if not exists ac_orders_user      on ac_orders ((data->>'userId'));
create unique index if not exists ac_orders_number    on ac_orders ((data->>'number'));
create index        if not exists ac_orders_rzp       on ac_orders ((data->>'razorpayOrderId'));
create index        if not exists ac_reviews_product  on ac_reviews ((data->>'productId'));
create unique index if not exists ac_coupons_code     on ac_coupons ((data->>'code'));

-- Security: the website (storefront AND admin portal) connects with the server-side
-- connection string only; every admin change goes through requireAdmin() on the server.
-- Keep Row Level Security ON with no public policies on every table, so the Supabase
-- anon/public key can never read or change data directly – not even products or stock.
alter table ac_users enable row level security;
alter table ac_orders enable row level security;
alter table ac_carts enable row level security;
alter table ac_messages enable row level security;
alter table ac_subscribers enable row level security;
alter table ac_notify_requests enable row level security;
alter table ac_outbox enable row level security;
alter table ac_password_resets enable row level security;
alter table ac_products enable row level security;
alter table ac_categories enable row level security;
alter table ac_coupons enable row level security;
alter table ac_reviews enable row level security;
alter table ac_banners enable row level security;
alter table ac_settings enable row level security;
alter table ac_chatbot enable row level security;
alter table ac_chat_sessions enable row level security;
alter table ac_chat_searches enable row level security;
