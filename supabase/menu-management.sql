-- Swaad Cafe: Admin menu management permissions
-- Run this in Supabase SQL Editor for the project's existing public.menu_items table.
-- The application uses the server-side service role key only in app/api/admin/menu/route.ts.

grant usage on schema public to service_role;
grant select, insert, update, delete on table public.menu_items to service_role;

-- If menu_items uses an integer identity/serial sequence, allow service_role to generate IDs.
do $$
declare seq_name text;
begin
  seq_name := pg_get_serial_sequence('public.menu_items', 'id');
  if seq_name is not null then
    execute format('grant usage, select on sequence %s to service_role', seq_name);
  end if;
end $$;

-- Public customers read only available menu rows directly using the publishable key.
-- Keep existing RLS policies; this grant does not disable RLS.
grant select on table public.menu_items to anon, authenticated;
