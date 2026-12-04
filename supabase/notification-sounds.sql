-- Feedback and payment-rejection tones, plus admin delete of their own notifications.
-- Run this once in the Supabase SQL editor.

alter table public."Setting" add column if not exists "feedbackSoundUrl" text not null default '';
alter table public."Setting" add column if not exists "rejectionSoundUrl" text not null default '';

drop function if exists public.app_sounds();

create function public.app_sounds()
returns table (
  "notificationSoundEnabled" boolean,
  "notificationSoundUrl" text,
  "paymentSoundUrl" text,
  "unselectedSoundUrl" text,
  "feedbackSoundUrl" text,
  "rejectionSoundUrl" text
)
language sql
stable
security definer
set search_path = public
as $$
  select
    coalesce(s."notificationSoundEnabled", true),
    coalesce(s."notificationSoundUrl", ''),
    coalesce(s."paymentSoundUrl", ''),
    coalesce(s."unselectedSoundUrl", ''),
    coalesce(s."feedbackSoundUrl", ''),
    coalesce(s."rejectionSoundUrl", '')
  from public."Setting" s
  limit 1;
$$;

revoke all on function public.app_sounds() from public;
grant execute on function public.app_sounds() to anon, authenticated;

create or replace function public.delete_my_notifications(ids text[])
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  me_id uuid := auth.uid();
  is_admin boolean;
  removed integer;
begin
  if me_id is null then
    raise exception 'Not signed in';
  end if;

  select exists (
    select 1
    from public."Users" u
    join public."Roles" r on r.id = u."roleId"
    where u.id = me_id
      and coalesce(u."isActive", true)
      and lower(r.code) = 'admin'
  ) into is_admin;

  if not is_admin then
    raise exception 'Only an admin can delete notifications';
  end if;

  delete from public."Notifications" n
  where n.id::text = any(ids)
    and n."userId"::text = me_id::text;

  get diagnostics removed = row_count;
  return removed;
end;
$$;

revoke all on function public.delete_my_notifications(text[]) from public;
grant execute on function public.delete_my_notifications(text[]) to authenticated;
