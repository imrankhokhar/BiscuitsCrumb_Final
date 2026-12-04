-- Lets a signed-in user send feedback or an email to every active admin.
-- A normal user cannot read the admin row, so this runs with the table owner's rights.
-- Run this once in the Supabase SQL editor.

create or replace function public.send_to_admins(kind text, subject text, message text)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  me_id uuid := auth.uid();
  me_name text;
  me_email text;
  text_subject text;
  text_body text;
  note text;
  admin_count integer;
begin
  if me_id is null then
    raise exception 'Not signed in';
  end if;

  if kind not in ('feedback', 'email') then
    raise exception 'Invalid message';
  end if;

  text_body := btrim(coalesce(message, ''));
  text_subject := btrim(coalesce(case when kind = 'feedback' then 'Feedback' else subject end, ''));
  if text_body = '' or text_subject = '' then
    raise exception 'Write a message first.';
  end if;
  if char_length(text_body) > 4000 then
    raise exception 'Message is too long.';
  end if;

  select btrim(coalesce(u.firstname, '') || ' ' || coalesce(u.lastname, '')), u.email
    into me_name, me_email
  from public."Users" u
  where u.id = me_id;

  if me_email is null then
    raise exception 'Profile not found';
  end if;
  if me_name = '' then
    me_name := me_email;
  end if;

  note := me_name || ' (' || me_email || ')' || E'\n\n' || text_body;

  insert into public."Notifications" ("userId", type, title, message, "isRead")
  select a.id,
         case when kind = 'feedback' then 'feedback' else 'user_email' end,
         case when kind = 'feedback' then 'Feedback received' else text_subject end,
         note,
         false
  from public."Users" a
  join public."Roles" r on r.id = a."roleId"
  where coalesce(a."isActive", true)
    and lower(r.code) = 'admin';

  get diagnostics admin_count = row_count;
  if admin_count = 0 then
    raise exception 'No admin is available.';
  end if;

  if kind = 'email' then
    insert into public."EmailMessage" (
      "toUserId", "toEmail", "fromEmail", subject, body, status,
      "errorMessage", "sentByUserId", "sentAt", "createdAt"
    )
    select a.id, a.email, me_email, text_subject, text_body, 'saved',
           '', me_id, now(), now()
    from public."Users" a
    join public."Roles" r on r.id = a."roleId"
    where coalesce(a."isActive", true)
      and lower(r.code) = 'admin';
  end if;

  return admin_count;
end;
$$;

revoke all on function public.send_to_admins(text, text, text) from public;
grant execute on function public.send_to_admins(text, text, text) to authenticated;

-- Admin reply to the person who sent that feedback or email.
create or replace function public.reply_to_user(notification_id text, message text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  me_id uuid := auth.uid();
  me_name text;
  is_admin boolean;
  note_message text;
  note_type text;
  sender_email text;
  sender_id uuid;
  text_body text;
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
    raise exception 'Only an admin can reply';
  end if;

  text_body := btrim(coalesce(message, ''));
  if text_body = '' then
    raise exception 'Write a reply first.';
  end if;
  if char_length(text_body) > 4000 then
    raise exception 'Message is too long.';
  end if;

  select n.message, n.type
    into note_message, note_type
  from public."Notifications" n
  where n.id::text = notification_id
    and n."userId"::text = me_id::text;

  if note_message is null then
    raise exception 'Message not found';
  end if;
  if note_type not in ('feedback', 'user_email') then
    raise exception 'This message cannot be answered here';
  end if;

  sender_email := substring(split_part(note_message, E'\n', 1) from '\(([^)]+)\)\s*$');
  if sender_email is null or btrim(sender_email) = '' then
    raise exception 'Could not find the sender';
  end if;

  select u.id into sender_id
  from public."Users" u
  where lower(u.email) = lower(btrim(sender_email))
  limit 1;

  if sender_id is null then
    raise exception 'That user is no longer available';
  end if;

  select btrim(coalesce(u.firstname, '') || ' ' || coalesce(u.lastname, ''))
    into me_name
  from public."Users" u
  where u.id = me_id;
  if me_name is null or me_name = '' then
    me_name := 'Admin';
  end if;

  insert into public."Notifications" ("userId", type, title, message, "isRead")
  values (sender_id, 'admin_reply', 'Reply from ' || me_name, text_body, false);
end;
$$;

revoke all on function public.reply_to_user(text, text) from public;
grant execute on function public.reply_to_user(text, text) to authenticated;
