begin;

-- Existing dated events default to closing when they start.
alter table public.events disable trigger track_event_details_update;

update public.events
set registration_closes_at = event_date
where event_date is not null
  and (registration_closes_at is null or registration_closes_at > event_date);

update public.events
set registration_closes_at = null
where event_date is null and registration_closes_at is not null;

alter table public.events enable trigger track_event_details_update;

alter table public.events
  drop constraint registration_closes_by_event_end,
  add constraint registration_closes_by_event_start
    check (
      (event_date is null and registration_closes_at is null)
      or (event_date is not null and registration_closes_at is not null
        and registration_closes_at <= event_date)
    );

create or replace function public.check_event_registration_deadline()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status is not distinct from 'cancelled' then
    return new;
  end if;

  if tg_op = 'UPDATE' then
    if old.status is distinct from 'cancelled'
        and new.event_id is not distinct from old.event_id
        and new.user_id is not distinct from old.user_id then
      return new;
    end if;
  end if;

  perform 1
    from public.events
    where id = new.event_id
      and registration_closes_at > statement_timestamp()
      and event_date > statement_timestamp();

  if not found then
    raise exception 'Registration is closed for this event.';
  end if;
  return new;
end;
$$;

commit;
