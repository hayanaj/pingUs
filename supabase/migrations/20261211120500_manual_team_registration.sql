begin;

create table public.team_registrations (
  registration_id uuid primary key references public.registrations(id) on delete cascade,
  team_name text not null check (char_length(team_name) between 1 and 100),
  members jsonb not null check (jsonb_typeof(members) = 'array')
);

alter table public.team_registrations enable row level security;
revoke all on public.team_registrations from public, anon, authenticated;
grant select on public.team_registrations to authenticated;

create policy read_own_or_managed_team_registration
on public.team_registrations for select to authenticated
using (
  exists (
    select 1 from public.registrations r
    join public.events e on e.id = r.event_id
    where r.id = registration_id
      and (r.user_id = auth.uid() or e.organiser_id = auth.uid())
  )
  or exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'
  )
);

create function public.count_event_registration_seats(p_event_id uuid)
returns bigint
language sql stable security definer set search_path = ''
as $$
  select coalesce(sum(1 + coalesce(jsonb_array_length(t.members), 0)), 0)
  from public.events e
  join public.registrations r on r.event_id = e.id
  left join public.team_registrations t on t.registration_id = r.id
  where e.id = p_event_id and e.status = 'published'
    and r.status is distinct from 'cancelled';
$$;

revoke all on function public.count_event_registration_seats(uuid) from public;
grant execute on function public.count_event_registration_seats(uuid) to anon, authenticated;

create function public.require_team_roster_on_admission()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user not in ('authenticated', 'anon') or new.status = 'cancelled' then
    return new;
  end if;
  if tg_op = 'UPDATE' then
    if old.status is distinct from 'cancelled'
      and new.event_id is not distinct from old.event_id
      and new.user_id is not distinct from old.user_id then
      return new;
    end if;
  end if;

  if exists (
    select 1 from public.events e where e.id = new.event_id
      and lower(trim(e.participation_type::text)) in ('team', 'team-based')
  ) then
    raise exception 'Enter a team name and member details to register for this event.';
  end if;
  return new;
end;
$$;

create trigger require_team_roster_on_admission
before insert or update of status, event_id, user_id on public.registrations
for each row execute function public.require_team_roster_on_admission();

create function public.register_named_event_team(
  p_event_id uuid,
  p_team_name text,
  p_members jsonb,
  p_notes text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  leader_id uuid := auth.uid();
  leader_email text;
  event_row public.events%rowtype;
  booking public.registrations%rowtype;
  member jsonb;
  clean_name text;
  clean_email text;
  roster jsonb := '[]'::jsonb;
  roster_emails text[];
  team_size integer;
  occupied bigint;
begin
  select lower(email) into leader_email from auth.users where id = leader_id;
  if leader_id is null or leader_email is null then
    raise exception 'Sign in to register a team.';
  end if;

  select * into event_row from public.events where id = p_event_id for update;
  if not found or event_row.status is distinct from 'published'
    or coalesce(lower(trim(event_row.participation_type::text)), '') not in ('team', 'team-based') then
    raise exception 'This event is unavailable for team registration.';
  end if;

  select * into booking from public.registrations
    where event_id = p_event_id and user_id = leader_id for update;

  if booking.id is not null and booking.status is distinct from 'cancelled'
    and exists (select 1 from public.team_registrations where registration_id = booking.id) then
    raise exception 'You already submitted a team for this event.';
  end if;

  if event_row.event_date is null or event_row.event_date <= clock_timestamp()
    or event_row.registration_closes_at is null
    or event_row.registration_closes_at <= clock_timestamp() then
    raise exception 'Registration is closed for this event.';
  end if;

  p_team_name := btrim(p_team_name);
  if p_team_name is null or char_length(p_team_name) not between 1 and 100 then
    raise exception 'Enter a team name of up to 100 characters.';
  end if;

  if jsonb_typeof(p_members) is distinct from 'array' then
    raise exception 'Enter the details of your team members.';
  end if;
  team_size := 1 + jsonb_array_length(p_members);
  if team_size < coalesce(event_row.min_team_size, 2)
    or team_size > coalesce(event_row.max_team_size, 4) then
    raise exception 'This event requires % to % members per team.',
      coalesce(event_row.min_team_size, 2), coalesce(event_row.max_team_size, 4);
  end if;

  roster_emails := array[leader_email];
  for member in select value from jsonb_array_elements(p_members) loop
    clean_name := btrim(member ->> 'name');
    clean_email := lower(btrim(member ->> 'email'));
    if clean_name is null or char_length(clean_name) not between 1 and 120
      or clean_email is null or char_length(clean_email) > 254
      or clean_email !~ '^[^[:space:]@]+@siswa[.]um[.]edu[.]my$' then
      raise exception 'Enter each member’s full name and SiswaMail address.';
    end if;
    if clean_email = any(roster_emails) then
      raise exception 'Each team member must have a different SiswaMail address.';
    end if;
    roster_emails := array_append(roster_emails, clean_email);
    roster := roster || jsonb_build_array(jsonb_build_object('name', clean_name, 'email', clean_email));
  end loop;

  if exists (
    select 1 from public.registrations r
    left join public.team_registrations t on t.registration_id = r.id
    join auth.users u on u.id = r.user_id
    where r.event_id = p_event_id and r.user_id <> leader_id
      and r.status is distinct from 'cancelled'
      and (lower(u.email) = any(roster_emails) or exists (
        select 1 from jsonb_array_elements(t.members) m
        where (m.value ->> 'email') = any(roster_emails)
      ))
  ) then
    raise exception 'Someone on this roster is already registered for this event.';
  end if;

  occupied := public.count_event_registration_seats(p_event_id);
  if booking.id is not null and booking.status is distinct from 'cancelled' then
    occupied := occupied - 1;
  end if;
  if event_row.capacity is not null and occupied + team_size > event_row.capacity then
    raise exception 'There aren’t enough seats left for the whole team.';
  end if;

  if booking.id is null then
    insert into public.registrations (event_id, user_id, status, notes)
      values (p_event_id, leader_id, 'registered', nullif(btrim(p_notes), ''))
      returning id into booking.id;
  else
    update public.registrations
      set status = case when status = 'cancelled' then 'registered' else status end,
        notes = nullif(btrim(p_notes), ''),
        created_at = case when status = 'cancelled' then statement_timestamp() else created_at end
      where id = booking.id;
  end if;

  insert into public.team_registrations (registration_id, team_name, members)
    values (booking.id, p_team_name, roster)
    on conflict (registration_id) do update
      set team_name = excluded.team_name, members = excluded.members;
  return booking.id;
end;
$$;

revoke all on function public.register_named_event_team(uuid, text, jsonb, text) from public, anon;
grant execute on function public.register_named_event_team(uuid, text, jsonb, text) to authenticated;

commit;
