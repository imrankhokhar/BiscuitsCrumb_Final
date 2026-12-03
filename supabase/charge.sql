-- Plus and minus each run as one database call.
-- Run this once in the Supabase SQL editor.

create or replace function public.charge_item(item_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  item public."Items"%rowtype;
  account public."PayableAccount"%rowtype;
  currency_id public."Items"."currencyId"%type;
  next_qty numeric;
  charge_id text;
begin
  if uid is null then
    raise exception 'Not signed in';
  end if;

  select * into item
  from public."Items"
  where id::text = item_id and "isActive" = true
  for update;

  if not found then
    raise exception 'Item not found';
  end if;
  if item.quantity <= 0 then
    raise exception 'Item is out of stock';
  end if;

  update public."Items"
  set quantity = quantity - 1
  where id = item.id
  returning quantity into next_qty;

  select "currencyId" into currency_id from public."Setting" limit 1;
  if currency_id is null then
    currency_id := item."currencyId";
  end if;

  select * into account
  from public."PayableAccount"
  where "userId"::text = uid::text
  order by "createdAt"
  limit 1
  for update;

  if found and account."deletedAt" is not null then
    update public."PayableAccount"
    set "deletedAt" = null, "deletedByUserId" = null, "deleteByName" = ''
    where id = account.id
    returning * into account;
  elsif not found then
    insert into public."PayableAccount" (
      "userId", "currencyId", balance, "totalCharged", "totalPaid", "deleteByName", "createdAt", "updatedAt"
    ) values (
      uid, currency_id, 0, 0, 0, '', now(), now()
    )
    returning * into account;
  end if;

  insert into public."ItemCharge" (
    "payableAccountId", "userId", "itemId", "itemTitle", amount, "costAmount", "currencyId", "deletedByName", "createdAt"
  ) values (
    account.id, uid, item.id, item.title, item.price, item."buyingPrice", currency_id, '', now()
  )
  returning id::text into charge_id;

  update public."PayableAccount"
  set
    balance = round((balance + item.price)::numeric, 2),
    "totalCharged" = round(("totalCharged" + item.price)::numeric, 2),
    "currencyId" = currency_id
  where id = account.id
  returning * into account;

  return jsonb_build_object(
    'chargeId', charge_id,
    'itemId', item.id::text,
    'quantity', next_qty,
    'amount', account.balance,
    'totalCharged', account."totalCharged",
    'totalPaid', account."totalPaid"
  );
end;
$$;

create or replace function public.undo_charge(charge_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  charge public."ItemCharge"%rowtype;
  account public."PayableAccount"%rowtype;
  pending_total numeric := 0;
  remaining numeric := 0;
  locked boolean := false;
  row record;
  actor_name text;
  next_qty numeric;
begin
  if uid is null then
    raise exception 'Not signed in';
  end if;

  select * into charge
  from public."ItemCharge"
  where id::text = charge_id and "userId"::text = uid::text and "deletedAt" is null
  for update;

  if not found then
    raise exception 'Charge not found';
  end if;

  select coalesce(sum(amount)::numeric, 0) into pending_total
  from public."Payment"
  where "userId"::text = uid::text and status = 'pending';

  if pending_total > 0 then
    remaining := pending_total;
    for row in
      select id, amount
      from public."ItemCharge"
      where "userId"::text = uid::text and "deletedAt" is null
      order by "createdAt" asc
      limit 500
    loop
      exit when remaining <= 0;
      if row.id::text = charge.id::text then
        locked := true;
      end if;
      remaining := round((remaining - row.amount)::numeric, 2);
    end loop;
    if locked then
      raise exception 'This item is covered by a pending payment request and cannot be unselected until admin accepts or rejects it.';
    end if;
  end if;

  select nullif(trim(concat_ws(' ', firstname, lastname)), '') into actor_name
  from public."Users"
  where id = uid;
  if actor_name is null then
    select email into actor_name from public."Users" where id = uid;
  end if;

  update public."ItemCharge"
  set "deletedAt" = now(), "deletedByUserId" = uid, "deletedByName" = coalesce(actor_name, '')
  where id = charge.id;

  update public."Items"
  set quantity = quantity + 1
  where id = charge."itemId"
  returning quantity into next_qty;

  select * into account
  from public."PayableAccount"
  where "userId"::text = uid::text and "deletedAt" is null
  order by "createdAt"
  limit 1
  for update;

  if not found then
    raise exception 'Payable account not found';
  end if;

  update public."PayableAccount"
  set
    balance = greatest(0, round((balance - charge.amount)::numeric, 2)),
    "totalCharged" = greatest(0, round(("totalCharged" - charge.amount)::numeric, 2))
  where id = account.id
  returning * into account;

  return jsonb_build_object(
    'chargeId', charge.id::text,
    'itemId', charge."itemId"::text,
    'quantity', coalesce(next_qty, 0),
    'amount', account.balance,
    'totalCharged', account."totalCharged",
    'totalPaid', account."totalPaid"
  );
end;
$$;

revoke all on function public.charge_item(text) from public;
revoke all on function public.undo_charge(text) from public;
grant execute on function public.charge_item(text) to authenticated;
grant execute on function public.undo_charge(text) to authenticated;
