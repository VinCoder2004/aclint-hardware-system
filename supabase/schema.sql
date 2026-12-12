-- IRONSTOCK | Shared operational database
-- Run this script once in the Supabase SQL Editor. It is safe to re-run for policies/triggers.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text unique,
  role text not null default 'customer' check (role in ('admin','cashier','inventory','customer')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles add column if not exists email text;
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (role in ('admin','cashier','inventory','customer'));

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text unique,
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  name text not null,
  sku text not null unique,
  brand text,
  supplier_name text,
  description text,
  unit text not null default 'pc',
  price numeric(12,2) not null check (price >= 0),
  cost_price numeric(12,2) not null default 0 check (cost_price >= 0),
  image_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.products add column if not exists supplier_name text;

create table if not exists public.inventory (
  product_id uuid primary key references public.products(id) on delete cascade,
  quantity_on_hand numeric(12,2) not null default 0 check (quantity_on_hand >= 0),
  reorder_level numeric(12,2) not null default 0 check (reorder_level >= 0),
  last_restocked_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  company_name text,
  email text not null unique,
  auth_user_id uuid unique references auth.users(id) on delete set null,
  phone text,
  address text,
  status text not null default 'active' check (status in ('active','inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.customers add column if not exists auth_user_id uuid unique references auth.users(id) on delete set null;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  customer_id uuid references public.customers(id) on delete set null,
  user_id uuid references auth.users(id) on delete set null,
  customer_name text not null,
  company_name text,
  customer_email text not null,
  customer_phone text,
  fulfillment text not null default 'Delivery' check (fulfillment in ('Delivery','Pickup')),
  delivery_address text,
  payment_method text not null,
  notes text,
  status text not null default 'pending' check (status in ('pending','confirmed','processing','ready','completed','cancelled')),
  subtotal numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.orders add column if not exists user_id uuid references auth.users(id) on delete set null;

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  sku text,
  unit text not null default 'pc',
  unit_price numeric(12,2) not null check (unit_price >= 0),
  quantity numeric(12,2) not null check (quantity > 0),
  line_total numeric(12,2) not null check (line_total >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete restrict,
  invoice_number text not null unique,
  amount numeric(12,2) not null check (amount >= 0),
  payment_method text not null,
  payment_status text not null default 'paid' check (payment_status in ('pending','paid','refunded')),
  recorded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.inventory_movements (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete restrict,
  user_id uuid references public.profiles(id) on delete set null,
  movement_type text not null check (movement_type in ('stock_in','stock_out','adjustment','order_reservation','order_release')),
  quantity_change numeric(12,2) not null,
  reference text,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists idx_products_active_category on public.products(is_active, category_id);
create index if not exists idx_orders_created_status on public.orders(created_at desc, status);
create index if not exists idx_orders_customer_email on public.orders(lower(customer_email));
create index if not exists idx_order_items_order on public.order_items(order_id);
create index if not exists idx_movements_product_created on public.inventory_movements(product_id, created_at desc);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles for each row execute function public.set_updated_at();
drop trigger if exists categories_set_updated_at on public.categories;
create trigger categories_set_updated_at before update on public.categories for each row execute function public.set_updated_at();
drop trigger if exists products_set_updated_at on public.products;
create trigger products_set_updated_at before update on public.products for each row execute function public.set_updated_at();
drop trigger if exists inventory_set_updated_at on public.inventory;
create trigger inventory_set_updated_at before update on public.inventory for each row execute function public.set_updated_at();
drop trigger if exists customers_set_updated_at on public.customers;
create trigger customers_set_updated_at before update on public.customers for each row execute function public.set_updated_at();
drop trigger if exists orders_set_updated_at on public.orders;
create trigger orders_set_updated_at before update on public.orders for each row execute function public.set_updated_at();

-- All direct Supabase Auth registrations are customer accounts by default.
-- Staff accounts are provisioned only through the protected create-user Edge Function,
-- which explicitly sets admin/cashier/inventory after creating the Auth user.
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles(id, full_name, email, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''), new.email, 'customer')
  on conflict (id) do update set email=excluded.email;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_auth_user();

create or replace function public.current_user_role()
returns text language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid() and is_active = true limit 1;
$$;

create or replace function public.update_my_profile(p_full_name text)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.profiles set full_name=left(trim(coalesce(p_full_name,'')),120) where id=auth.uid() and is_active=true;
  if not found then raise exception 'Active profile not found.'; end if;
end;
$$;

-- Public catalog RPC exposes active products and a simple availability flag only.
drop function if exists public.get_public_catalog();
create function public.get_public_catalog()
returns table (
  id uuid, category_id uuid, name text, sku text, brand text, description text,
  unit text, price numeric, image_url text, is_active boolean,
  category_name text, is_available boolean
)
language sql stable security definer set search_path = public as $$
  select p.id, p.category_id, p.name, p.sku, p.brand, p.description, p.unit, p.price,
         p.image_url, p.is_active, c.name as category_name, coalesce(i.quantity_on_hand,0) > 0 as is_available
  from public.products p
  left join public.categories c on c.id = p.category_id
  left join public.inventory i on i.product_id = p.id
  where p.is_active = true and coalesce(c.is_active,true) = true
  order by p.created_at desc;
$$;

-- Guest checkout: validates prices and stock on the server, reserves stock, and writes order history atomically.
create or replace function public.place_customer_order(
  p_customer_name text,
  p_company_name text,
  p_email text,
  p_phone text,
  p_fulfillment text,
  p_address text,
  p_payment_method text,
  p_notes text,
  p_items jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_customer_id uuid;
  v_user_id uuid := auth.uid();
  v_auth_email text := lower(coalesce(auth.jwt()->>'email',''));
  v_order_id uuid;
  v_order_number text;
  v_line record;
  v_product public.products%rowtype;
  v_stock numeric;
  v_subtotal numeric(12,2) := 0;
  v_line_total numeric(12,2);
begin
  if v_user_id is null then raise exception 'Please sign in with a customer account before checkout.'; end if;
  if public.current_user_role() <> 'customer' then raise exception 'A customer account is required to place an order.'; end if;
  if v_auth_email <> lower(trim(coalesce(p_email,''))) then raise exception 'Checkout email must match your signed-in account.'; end if;
  if nullif(trim(p_customer_name),'') is null or nullif(trim(p_email),'') is null then
    raise exception 'Name and email are required.';
  end if;
  if p_fulfillment not in ('Delivery','Pickup') then raise exception 'Invalid fulfillment option.'; end if;
  if p_fulfillment='Delivery' and nullif(trim(p_address),'') is null then raise exception 'A delivery address is required.'; end if;
  if p_payment_method not in ('Cash on delivery','Cash on pickup','Bank transfer') then raise exception 'Invalid payment method.'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then raise exception 'Your cart is empty.'; end if;

  insert into public.customers(full_name, company_name, email, auth_user_id, phone, address)
  values (trim(p_customer_name), nullif(trim(p_company_name),''), lower(trim(p_email)), v_user_id, nullif(trim(p_phone),''), nullif(trim(p_address),''))
  on conflict (email) do update set full_name=excluded.full_name, company_name=excluded.company_name,
    auth_user_id=excluded.auth_user_id, phone=excluded.phone, address=coalesce(excluded.address, public.customers.address), updated_at=now()
  returning id into v_customer_id;

  v_order_number := 'IS-' || to_char(now(),'YYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,6));
  insert into public.orders(order_number, customer_id, user_id, customer_name, company_name, customer_email, customer_phone, fulfillment, delivery_address, payment_method, notes, status)
  values (v_order_number, v_customer_id, v_user_id, trim(p_customer_name), nullif(trim(p_company_name),''), lower(trim(p_email)), nullif(trim(p_phone),''), p_fulfillment, nullif(trim(p_address),''), p_payment_method, nullif(trim(p_notes),''), 'pending')
  returning id into v_order_id;

  for v_line in select * from jsonb_to_recordset(p_items) as x(product_id uuid, quantity numeric) loop
    if v_line.quantity is null or v_line.quantity <= 0 then raise exception 'Invalid product quantity.'; end if;
    select * into v_product from public.products where id=v_line.product_id and is_active=true;
    if not found then raise exception 'A product in your cart is no longer available.'; end if;
    select quantity_on_hand into v_stock from public.inventory where product_id=v_product.id for update;
    if not found then v_stock := 0; end if;
    if v_stock < v_line.quantity then raise exception 'Not enough stock for %. Available: %.', v_product.name, v_stock; end if;
    v_line_total := round(v_product.price * v_line.quantity,2);
    v_subtotal := v_subtotal + v_line_total;
    insert into public.order_items(order_id, product_id, product_name, sku, unit, unit_price, quantity, line_total)
    values (v_order_id, v_product.id, v_product.name, v_product.sku, v_product.unit, v_product.price, v_line.quantity, v_line_total);
    update public.inventory set quantity_on_hand=quantity_on_hand-v_line.quantity where product_id=v_product.id;
    insert into public.inventory_movements(product_id, movement_type, quantity_change, reference, notes)
    values (v_product.id, 'order_reservation', -v_line.quantity, v_order_number, 'Stock reserved for customer order');
  end loop;

  update public.orders set subtotal=v_subtotal, total=v_subtotal where id=v_order_id;
  return jsonb_build_object('id',v_order_id,'order_number',v_order_number,'total',v_subtotal,'status','pending');
end;
$$;

-- Order updates are restricted to authorized sales operators. Cancelling releases reserved stock exactly once.
create or replace function public.update_order_status(p_order_id uuid, p_status text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_item record;
  v_invoice text;
begin
  if public.current_user_role() not in ('admin','cashier') then raise exception 'You do not have permission to update sales orders.'; end if;
  if p_status not in ('pending','confirmed','processing','ready','completed','cancelled') then raise exception 'Invalid order status.'; end if;
  select * into v_order from public.orders where id=p_order_id for update;
  if not found then raise exception 'Order not found.'; end if;
  if v_order.status='cancelled' and p_status<>'cancelled' then raise exception 'Cancelled orders cannot be reopened. Create a new order instead.'; end if;
  if v_order.status='completed' and p_status<>'completed' then raise exception 'Completed orders cannot be moved back to an earlier status.'; end if;
  if p_status <> v_order.status then
    if v_order.status='pending' and p_status not in ('confirmed','cancelled') then raise exception 'Confirm the order before processing it.'; end if;
    if v_order.status='confirmed' and p_status not in ('processing','cancelled') then raise exception 'Move a confirmed order into processing or cancel it.'; end if;
    if v_order.status='processing' and p_status not in ('ready','cancelled') then raise exception 'Move a processing order to ready or cancel it.'; end if;
    if v_order.status='ready' and p_status not in ('completed','cancelled') then raise exception 'A ready order can only be completed or cancelled.'; end if;
  end if;
  if p_status='cancelled' and v_order.status<>'cancelled' then
    for v_item in select product_id, quantity, product_name from public.order_items where order_id=v_order.id and product_id is not null loop
      update public.inventory set quantity_on_hand=quantity_on_hand+v_item.quantity where product_id=v_item.product_id;
      insert into public.inventory_movements(product_id,user_id,movement_type,quantity_change,reference,notes)
      values(v_item.product_id,auth.uid(),'order_release',v_item.quantity,v_order.order_number,'Reserved stock released after order cancellation');
    end loop;
  end if;
  update public.orders set status=p_status where id=p_order_id;
  if p_status='completed' then
    v_invoice := 'INV-' || to_char(now(),'YYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,6));
    insert into public.transactions(order_id,invoice_number,amount,payment_method,payment_status,recorded_by)
    values(v_order.id,v_invoice,v_order.total,v_order.payment_method,'paid',auth.uid())
    on conflict (order_id) do nothing;
  end if;
  return jsonb_build_object('id',p_order_id,'status',p_status);
end;
$$;

-- Manual stock movements, used by authorized inventory staff and administrators.
create or replace function public.update_inventory_reorder_level(p_product_id uuid, p_reorder_level numeric)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.current_user_role() not in ('admin','inventory') then raise exception 'You do not have permission to change reorder settings.'; end if;
  if p_reorder_level is null or p_reorder_level < 0 then raise exception 'Reorder level must be zero or greater.'; end if;
  update public.inventory set reorder_level=p_reorder_level where product_id=p_product_id;
  if not found then raise exception 'Inventory record not found.'; end if;
end;
$$;

create or replace function public.record_stock_movement(
  p_product_id uuid,
  p_movement_type text,
  p_quantity numeric,
  p_reference text default null,
  p_notes text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_current numeric;
  v_change numeric;
begin
  if public.current_user_role() not in ('admin','inventory') then raise exception 'You do not have permission to change stock.'; end if;
  if p_movement_type not in ('stock_in','stock_out','adjustment') then raise exception 'Invalid stock movement type.'; end if;
  if p_quantity is null or p_quantity=0 then raise exception 'Quantity must not be zero.'; end if;
  select quantity_on_hand into v_current from public.inventory where product_id=p_product_id for update;
  if not found then raise exception 'Inventory record not found.'; end if;
  if p_movement_type='stock_in' then v_change:=abs(p_quantity);
  elsif p_movement_type='stock_out' then v_change:=-abs(p_quantity);
  else v_change:=p_quantity; end if;
  if v_current + v_change < 0 then raise exception 'Movement would result in negative stock.'; end if;
  update public.inventory set quantity_on_hand=quantity_on_hand+v_change,
    last_restocked_at=case when v_change>0 then now() else last_restocked_at end where product_id=p_product_id;
  insert into public.inventory_movements(product_id,user_id,movement_type,quantity_change,reference,notes)
  values(p_product_id,auth.uid(),p_movement_type,v_change,p_reference,p_notes);
  return jsonb_build_object('product_id',p_product_id,'quantity_change',v_change,'new_quantity',v_current+v_change);
end;
$$;

-- Public order lookup needs both the reference and the checkout email.
create or replace function public.lookup_customer_order(p_order_number text, p_email text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'id',o.id,'order_number',o.order_number,'customer_name',o.customer_name,'customer_email',o.customer_email,
    'company_name',o.company_name,'status',o.status,'total',o.total,'fulfillment',o.fulfillment,
    'created_at',o.created_at,'items',coalesce((select jsonb_agg(jsonb_build_object('product_name',i.product_name,'sku',i.sku,'quantity',i.quantity,'unit_price',i.unit_price,'line_total',i.line_total)) from public.order_items i where i.order_id=o.id),'[]'::jsonb)
  ) from public.orders o
  where upper(o.order_number)=upper(trim(p_order_number)) and lower(o.customer_email)=lower(trim(p_email))
  limit 1;
$$;

-- RLS
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.inventory enable row level security;
alter table public.customers enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.transactions enable row level security;
alter table public.inventory_movements enable row level security;

drop policy if exists "profiles_read_self_or_admin" on public.profiles;
create policy "profiles_read_self_or_admin" on public.profiles for select to authenticated using (id=auth.uid() or public.current_user_role()='admin');
drop policy if exists "profiles_admin_update" on public.profiles;
create policy "profiles_admin_update" on public.profiles for update to authenticated using (public.current_user_role()='admin' and role<>'admin') with check (public.current_user_role()='admin' and role in ('admin','cashier','inventory'));

drop policy if exists "categories_public_read_active" on public.categories;
create policy "categories_public_read_active" on public.categories for select to anon,authenticated using (is_active=true or public.current_user_role() in ('admin','inventory'));
drop policy if exists "categories_staff_manage" on public.categories;
create policy "categories_staff_manage" on public.categories for all to authenticated using (public.current_user_role() in ('admin','inventory')) with check (public.current_user_role() in ('admin','inventory'));

drop policy if exists "products_public_read_active" on public.products;
create policy "products_public_read_active" on public.products for select to anon,authenticated using (is_active=true or public.current_user_role() in ('admin','inventory','cashier'));
drop policy if exists "products_staff_manage" on public.products;
create policy "products_staff_manage" on public.products for all to authenticated using (public.current_user_role() in ('admin','inventory')) with check (public.current_user_role() in ('admin','inventory'));

drop policy if exists "inventory_staff_read" on public.inventory;
create policy "inventory_staff_read" on public.inventory for select to authenticated using (public.current_user_role() in ('admin','inventory'));
drop policy if exists "inventory_staff_write" on public.inventory;
drop policy if exists "inventory_staff_insert" on public.inventory;
create policy "inventory_staff_insert" on public.inventory for insert to authenticated with check (public.current_user_role() in ('admin','inventory'));

drop policy if exists "customers_sales_read" on public.customers;
create policy "customers_sales_read" on public.customers for select to authenticated using (public.current_user_role() in ('admin','cashier'));
drop policy if exists "customers_sales_write" on public.customers;
create policy "customers_sales_write" on public.customers for all to authenticated using (public.current_user_role() in ('admin','cashier')) with check (public.current_user_role() in ('admin','cashier'));

drop policy if exists "orders_sales_read" on public.orders;
create policy "orders_sales_read" on public.orders for select to authenticated using (public.current_user_role() in ('admin','cashier') or user_id=auth.uid());
drop policy if exists "orders_sales_update" on public.orders; -- Status changes must go through update_order_status() so stock and sales stay consistent.
drop policy if exists "order_items_sales_read" on public.order_items;
create policy "order_items_sales_read" on public.order_items for select to authenticated using (public.current_user_role() in ('admin','cashier') or exists (select 1 from public.orders o where o.id=order_id and o.user_id=auth.uid()));
drop policy if exists "transactions_sales_read" on public.transactions;
create policy "transactions_sales_read" on public.transactions for select to authenticated using (public.current_user_role() in ('admin','cashier'));
drop policy if exists "movements_inventory_read" on public.inventory_movements;
create policy "movements_inventory_read" on public.inventory_movements for select to authenticated using (public.current_user_role() in ('admin','inventory'));

-- Anonymous browsers must use get_public_catalog(), which omits cost and exact stock counts.
revoke all on table public.products from anon;
revoke all on table public.inventory from anon;

-- Restrict RPC execution to intended roles while allowing guest checkout and order lookup.
revoke all on function public.place_customer_order(text,text,text,text,text,text,text,text,jsonb) from public;
grant execute on function public.place_customer_order(text,text,text,text,text,text,text,text,jsonb) to anon, authenticated;
revoke all on function public.get_public_catalog() from public;
grant execute on function public.get_public_catalog() to anon, authenticated;
revoke all on function public.lookup_customer_order(text,text) from public;
grant execute on function public.lookup_customer_order(text,text) to anon, authenticated;
revoke all on function public.update_order_status(uuid,text) from public;
grant execute on function public.update_order_status(uuid,text) to authenticated;
revoke all on function public.record_stock_movement(uuid,text,numeric,text,text) from public;
grant execute on function public.record_stock_movement(uuid,text,numeric,text,text) to authenticated;
revoke all on function public.update_inventory_reorder_level(uuid,numeric) from public;
grant execute on function public.update_inventory_reorder_level(uuid,numeric) to authenticated;
revoke all on function public.update_my_profile(text) from public;
grant execute on function public.update_my_profile(text) to authenticated;

-- Initial product groups. Product records are intentionally not seeded with fake sales/stock metrics.
insert into public.categories(name,slug) values
  ('Power Tools','power-tools'),('Hand Tools','hand-tools'),('Fasteners','fasteners'),
  ('Safety Equipment','safety'),('Electrical','electrical'),('Storage & Ladders','storage')
on conflict (name) do nothing;
