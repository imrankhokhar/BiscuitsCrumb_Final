-- App color theme. Run this once in the Supabase SQL editor.

alter table public."Setting" add column if not exists "colorTheme" text not null default 'mint';
alter table public."Setting" add column if not exists "colorAccent" text not null default '';
alter table public."Setting" add column if not exists "colorSecondary" text not null default '';

create or replace function public.app_theme()
returns table ("colorTheme" text, "colorAccent" text, "colorSecondary" text)
language sql
stable
security definer
set search_path = public
as $$
  select
    coalesce("colorTheme", 'mint'),
    coalesce("colorAccent", ''),
    coalesce("colorSecondary", '')
  from public."Setting"
  limit 1;
$$;

revoke all on function public.app_theme() from public;
grant execute on function public.app_theme() to anon, authenticated;
