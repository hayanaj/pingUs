begin;

alter table public.events
  add column registration_closes_at timestamptz,
  add column details_changed_at timestamptz,
  add constraint registration_closes_by_event_end
    check (registration_closes_at is null
      or ends_at is null
      or registration_closes_at <= ends_at);

create function public.check_event_registration_deadline()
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
      and (registration_closes_at is null
        or registration_closes_at > statement_timestamp());

  if not found then
    raise exception 'Registration is closed for this event.';
  end if;
  return new;
end;
$$;

create trigger enforce_event_registration_deadline
before insert or update of status, event_id, user_id on public.registrations
for each row execute function public.check_event_registration_deadline();

create function public.track_event_details_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.participation_type is distinct from old.participation_type then
    raise exception 'Participation type is locked after event creation.';
  end if;

  if row(new.title, new.description, new.category, new.location, new.event_date,
      new.ends_at, new.registration_closes_at, new.status, new.capacity, new.banner_url)
      is distinct from
     row(old.title, old.description, old.category, old.location, old.event_date,
      old.ends_at, old.registration_closes_at, old.status, old.capacity, old.banner_url) then
    new.details_changed_at := statement_timestamp();
  else
    new.details_changed_at := old.details_changed_at;
  end if;

  return new;
end;
$$;

create trigger track_event_details_update
before update on public.events
for each row execute function public.track_event_details_update();

commit;
