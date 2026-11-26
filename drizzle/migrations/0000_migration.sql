create extension if not exists pgcrypto with schema extensions;

create type public.app_role as enum ('admin');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "own roles readable" on public.user_roles for select to authenticated using (user_id = auth.uid());

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  username_lower text not null unique,
  data jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "own profile select" on public.profiles for select to authenticated using (user_id = auth.uid());
create policy "own profile insert" on public.profiles for insert to authenticated with check (user_id = auth.uid());
create policy "own profile update" on public.profiles for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare uname text;
begin
  uname := coalesce(nullif(new.raw_user_meta_data->>'username',''), split_part(new.email,'@',1));
  insert into public.profiles (user_id, username, username_lower)
  values (new.id, uname, lower(uname))
  on conflict do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

create table public.catalog (
  id int primary key default 1 check (id = 1),
  custom_cars jsonb not null default '[]'::jsonb,
  car_overrides jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
grant select on public.catalog to anon, authenticated;
grant insert, update on public.catalog to authenticated;
grant all on public.catalog to service_role;
alter table public.catalog enable row level security;
create policy "catalog public read" on public.catalog for select to anon, authenticated using (true);
create policy "catalog admin insert" on public.catalog for insert to authenticated with check (public.has_role(auth.uid(),'admin'));
create policy "catalog admin update" on public.catalog for update to authenticated using (public.has_role(auth.uid(),'admin'));
insert into public.catalog (id) values (1);

create table public.admin_config (
  id int primary key default 1 check (id = 1),
  passcode_hash text not null
);
grant all on public.admin_config to service_role;
alter table public.admin_config enable row level security;

create or replace function public.admin_status()
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'configured', exists(select 1 from public.admin_config),
    'isAdmin', coalesce(public.has_role(auth.uid(),'admin'), false))
$$;

create or replace function public.claim_admin(passcode text)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
begin
  if auth.uid() is null then raise exception 'Neprihlásený používateľ.'; end if;
  if length(coalesce(passcode,'')) < 6 then raise exception 'Admin heslo musí mať aspoň 6 znakov.'; end if;
  if exists(select 1 from public.admin_config) then raise exception 'Admin heslo už je nastavené.'; end if;
  insert into public.admin_config(id, passcode_hash) values (1, extensions.crypt(passcode, extensions.gen_salt('bf')));
  insert into public.user_roles(user_id, role) values (auth.uid(), 'admin') on conflict do nothing;
  return true;
end $$;

create or replace function public.login_admin(passcode text)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
declare h text;
begin
  if auth.uid() is null then raise exception 'Neprihlásený používateľ.'; end if;
  select passcode_hash into h from public.admin_config where id = 1;
  if h is null or extensions.crypt(passcode, h) <> h then raise exception 'Nesprávne admin heslo.'; end if;
  insert into public.user_roles(user_id, role) values (auth.uid(), 'admin') on conflict do nothing;
  return true;
end $$;

revoke execute on function public.claim_admin(text), public.login_admin(text), public.admin_status() from public, anon;
grant execute on function public.claim_admin(text), public.login_admin(text), public.admin_status() to authenticated;