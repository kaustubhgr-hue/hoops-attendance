-- Hoops Attendance: run this whole file once in Supabase > SQL Editor.

-- ========== TABLES ==========
create table if not exists public.admin_emails (
  email text primary key
);

create table if not exists public.players (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  jersey_number int,
  position text,
  email text unique,
  active boolean not null default true,
  prior_attended int not null default 0 check (prior_attended >= 0),
  prior_total int not null default 0 check (prior_total >= 0),
  user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint prior_ok check (prior_attended <= prior_total)
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin','player')),
  player_id uuid references public.players(id) on delete set null
);

create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  date date not null,
  type text not null check (type in ('practice','match')),
  notes text,
  created_at timestamptz not null default now(),
  unique (date, type)
);

create table if not exists public.attendance (
  session_id uuid not null references public.sessions(id) on delete cascade,
  player_id uuid not null references public.players(id) on delete cascade,
  status text not null check (status in ('present','late','absent','excused')),
  primary key (session_id, player_id)
);

create table if not exists public.settings (
  id int primary key default 1 check (id = 1),
  threshold int not null default 75 check (threshold between 0 and 100)
);
insert into public.settings (id) values (1) on conflict do nothing;

-- ========== HELPERS ==========
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$;

-- Only emails that an admin registered can create an account.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  p_id uuid;
begin
  if exists (select 1 from admin_emails where lower(email) = lower(new.email)) then
    insert into profiles (id, role) values (new.id, 'admin');
    return new;
  end if;

  select id into p_id from players
   where lower(email) = lower(new.email) and active
   limit 1;

  if p_id is null then
    raise exception 'This email is not registered with the team. Ask an admin to add you.';
  end if;

  insert into profiles (id, role, player_id) values (new.id, 'player', p_id);
  update players set user_id = new.id where id = p_id;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ========== SECURITY (Row Level Security) ==========
alter table public.admin_emails enable row level security;
alter table public.players      enable row level security;
alter table public.profiles     enable row level security;
alter table public.sessions     enable row level security;
alter table public.attendance   enable row level security;
alter table public.settings     enable row level security;

-- Everyone logged in can READ team data; only admins can WRITE.
do $$
declare t text;
begin
  foreach t in array array['players','sessions','attendance','settings'] loop
    execute format('drop policy if exists "read_%1$s" on public.%1$s', t);
    execute format('drop policy if exists "admin_write_%1$s" on public.%1$s', t);
    execute format('create policy "read_%1$s" on public.%1$s for select to authenticated using (true)', t);
    execute format('create policy "admin_write_%1$s" on public.%1$s for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

drop policy if exists "own_profile" on public.profiles;
create policy "own_profile" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists "admin_emails_admin" on public.admin_emails;
create policy "admin_emails_admin" on public.admin_emails for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Let the app's logged-in users reach these tables (Row Level Security above still decides what they can see or change).
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant execute on function public.is_admin() to authenticated;

-- ========== YOUR ADMINS ==========
-- Replace these with the 3 admin emails, then run.
insert into public.admin_emails (email) values
  ('admin1@example.com'),
  ('admin2@example.com'),
  ('admin3@example.com')
on conflict do nothing;
