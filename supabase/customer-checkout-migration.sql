-- IronStock customer authentication + protected checkout migration
-- Run once in Supabase SQL Editor after backing up production data.

alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (role in ('admin','cashier','inventory','customer'));
alter table public.customers add column if not exists auth_user_id uuid unique references auth.users(id) on delete set null;
alter table public.orders add column if not exists user_id uuid references auth.users(id) on delete set null;

create or replace function public.handle_new_auth_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id, full_name, email, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''), new.email, case when new.raw_user_meta_data->>'requested_role'='customer' then 'customer' else 'cashier' end)
  on conflict (id) do update set email=excluded.email;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_auth_user();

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

drop policy if exists "orders_sales_read" on public.orders;
create policy "orders_sales_read" on public.orders for select to authenticated
using (public.current_user_role() in ('admin','cashier') or user_id=auth.uid());

drop policy if exists "order_items_sales_read" on public.order_items;
create policy "order_items_sales_read" on public.order_items for select to authenticated
using (public.current_user_role() in ('admin','cashier') or exists (
  select 1 from public.orders o where o.id=order_id and o.user_id=auth.uid()
));

revoke all on function public.place_customer_order(text,text,text,text,text,text,text,text,jsonb) from public;
grant execute on function public.place_customer_order(text,text,text,text,text,text,text,text,jsonb) to authenticated;
grant select on public.orders, public.order_items to authenticated;

-- New customer signups receive role='customer' from the auth trigger.
-- Staff accounts continue to default to cashier; promote the initial administrator separately.
