-- Tighten public.profiles RLS and protect server-managed gamification columns.

drop policy if exists "Profiles are viewable by everyone" on public.profiles;

create policy "Users can view their own profile"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id);

create or replace function public.handle_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.protect_profile_gamification_columns()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if auth.role() = 'authenticated' then
    if tg_op = 'INSERT' then
      new.points := 0;
      new.level := 1;
    elsif tg_op = 'UPDATE' then
      if new.points is distinct from old.points or new.level is distinct from old.level then
        raise exception 'points and level are server-managed' using errcode = '42501';
      end if;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists profiles_protect_gamification on public.profiles;
create trigger profiles_protect_gamification
  before insert or update on public.profiles
  for each row
  execute function public.protect_profile_gamification_columns();
