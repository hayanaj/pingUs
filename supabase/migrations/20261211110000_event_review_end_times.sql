begin;

alter table public.events add column ends_at timestamptz;
alter table public.events
  add constraint events_end_after_start
  check (ends_at is null or (event_date is not null and ends_at > event_date));

create function public.require_ended_event_for_review()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (
    select 1
    from public.events
    where id = new.event_id
      and ends_at <= statement_timestamp()
  ) then
    raise exception 'Reviews open after the event has ended.';
  end if;
  return new;
end;
$$;

create trigger require_ended_event_for_review
before insert or update of event_id, rating, comment on public.reviews
for each row execute function public.require_ended_event_for_review();

commit;
