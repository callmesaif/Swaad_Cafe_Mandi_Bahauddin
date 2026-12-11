-- Run in Supabase SQL Editor to enable secure, atomic order creation.
create or replace function public.create_customer_order(p_customer_name text,p_phone text,p_fulfillment_type text,p_delivery_address text,p_notes text,p_items jsonb)
returns uuid language plpgsql security definer set search_path=public as $$
declare v_order_id uuid; v_subtotal integer:=0; v_item jsonb; v_menu public.menu_items%rowtype; v_qty integer;
begin
 if length(trim(p_customer_name))<2 or length(trim(p_phone))<7 then raise exception 'Please provide a valid name and phone number'; end if;
 if p_fulfillment_type not in ('pickup','delivery') then raise exception 'Invalid fulfilment type'; end if;
 if p_fulfillment_type='delivery' and length(trim(coalesce(p_delivery_address,'')))<8 then raise exception 'Delivery address is required'; end if;
 if jsonb_typeof(p_items)<>'array' or jsonb_array_length(p_items)<1 or jsonb_array_length(p_items)>40 then raise exception 'Cart is empty or too large'; end if;
 for v_item in select value from jsonb_array_elements(p_items) loop
  v_qty:=(v_item->>'quantity')::integer; if v_qty<1 or v_qty>30 then raise exception 'Invalid quantity'; end if;
  select * into v_menu from public.menu_items where id=(v_item->>'menu_item_id')::bigint and is_available=true;
  if not found then raise exception 'An item is no longer available'; end if; v_subtotal:=v_subtotal+v_menu.price*v_qty;
 end loop;
 insert into public.orders(customer_name,phone,fulfillment_type,delivery_address,notes,subtotal,total,status)
 values(trim(p_customer_name),trim(p_phone),p_fulfillment_type,nullif(trim(coalesce(p_delivery_address,'')),''),nullif(trim(coalesce(p_notes,'')),''),v_subtotal,v_subtotal,'pending') returning id into v_order_id;
 for v_item in select value from jsonb_array_elements(p_items) loop
  v_qty:=(v_item->>'quantity')::integer; select * into v_menu from public.menu_items where id=(v_item->>'menu_item_id')::bigint and is_available=true;
  insert into public.order_items(order_id,menu_item_id,item_name,unit_price,quantity,line_total) values(v_order_id,v_menu.id,v_menu.name,v_menu.price,v_qty,v_menu.price*v_qty);
 end loop; return v_order_id; end; $$;

REVOKE ALL ON FUNCTION public.create_customer_order(text,text,text,text,text,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.create_customer_order(text,text,text,text,text,jsonb) TO service_role;