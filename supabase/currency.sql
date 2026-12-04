-- App currency for every signed-in user.
-- Setting also holds the SMTP password, so regular users cannot read that row.
-- Run this once in the Supabase SQL editor.

create or replace function public.app_currency()
returns table (code text, name text, symbol text)
language sql
stable
security definer
set search_path = public
as $$
  select
    coalesce(c.code, 'PKR')::text,
    coalesce(c.name, 'Pakistani Rupee')::text,
    coalesce(c.symbol, 'Rs')::text
  from public."Setting" s
  left join public."Currency" c on c.id = s."currencyId"
  limit 1;
$$;

revoke all on function public.app_currency() from public;
grant execute on function public.app_currency() to anon, authenticated;
