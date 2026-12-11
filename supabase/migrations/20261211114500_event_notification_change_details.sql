begin;

alter table public.events
  add column details_changes jsonb not null default '{}'::jsonb;

create or replace function public.track_event_details_update()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  previous_details jsonb := to_jsonb(old);
  current_details jsonb := to_jsonb(new);
  changes jsonb;
begin
  if new.participation_type is distinct from old.participation_type then
    raise exception 'Participation type is locked after event creation.';
  end if;

  select jsonb_object_agg(field,
    case when field in ('description', 'banner_url') then '{}'::jsonb
    else jsonb_build_object('before', previous_details -> field, 'after', current_details -> field)
    end)
  into changes
  from unnest(array[
    'title', 'category', 'location', 'event_date', 'ends_at',
    'registration_closes_at', 'status', 'capacity', 'description', 'banner_url'
  ]) as fields(field)
  where previous_details -> field is distinct from current_details -> field;

  if changes is null then
    new.details_changed_at := old.details_changed_at;
    new.details_changes := old.details_changes;
  else
    new.details_changed_at := statement_timestamp();
    new.details_changes := changes;
  end if;

  return new;
end;
$$;

commit;
