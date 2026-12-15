-- Letterstage shared projects: database setup for Supabase.
-- Run once in the Supabase SQL editor (Database > SQL editor > New query > paste > Run).
-- Safe to run on a new, empty project. Everything is protected by row-level security:
-- a person only ever sees projects they own or were invited into.

create extension if not exists pgcrypto;

-- ---------- tables ----------
create table if not exists public.shared_projects (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name        text not null default 'Untitled project' check (char_length(name) <= 200),
  meta        jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  updated_by  uuid default auth.uid()
);

create table if not exists public.shared_pieces (
  project_id  uuid not null references public.shared_projects(id) on delete cascade,
  id          text not null,
  data        jsonb not null,
  updated_at  timestamptz not null default now(),
  updated_by  uuid default auth.uid(),
  primary key (project_id, id)
);

-- Photos people upload into a project. Kept as data URLs for now, same as the browser version.
-- A later step can move them to Supabase Storage if the database gets large.
create table if not exists public.shared_uploads (
  project_id  uuid not null references public.shared_projects(id) on delete cascade,
  id          text not null,
  data        jsonb not null,
  created_at  timestamptz not null default now(),
  primary key (project_id, id)
);

create table if not exists public.project_members (
  project_id  uuid not null references public.shared_projects(id) on delete cascade,
  user_id     uuid not null references auth.users(id) on delete cascade,
  role        text not null default 'editor' check (role in ('owner', 'editor')),
  name        text,
  email       text,
  joined_at   timestamptz not null default now(),
  primary key (project_id, user_id)
);

create table if not exists public.project_invites (
  token       text primary key default (replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')),
  project_id  uuid not null references public.shared_projects(id) on delete cascade,
  created_by  uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null default now() + interval '14 days',
  revoked_at  timestamptz,
  uses        int not null default 0
);

create index if not exists project_members_user on public.project_members(user_id);
create index if not exists project_invites_project on public.project_invites(project_id);

-- realtime needs the whole old row to tell people which piece was deleted
alter table public.shared_pieces replica identity full;

-- ---------- helpers (security definer so policies don't loop) ----------
create or replace function public.is_member(pid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from project_members where project_id = pid and user_id = auth.uid());
$$;

create or replace function public.is_owner(pid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from shared_projects where id = pid and owner_id = auth.uid());
$$;

create or replace function public.display_name(uid uuid) returns text
language sql stable security definer set search_path = public, auth as $$
  select coalesce(nullif(u.raw_user_meta_data->>'name', ''), split_part(u.email, '@', 1)) from auth.users u where u.id = uid;
$$;

-- ---------- triggers ----------
-- the person who makes a project is its owner and first member
create or replace function public.on_project_created() returns trigger
language plpgsql security definer set search_path = public, auth as $$
begin
  insert into project_members (project_id, user_id, role, name, email)
  select new.id, new.owner_id, 'owner', display_name(new.owner_id), u.email from auth.users u where u.id = new.owner_id;
  return new;
end $$;
drop trigger if exists project_created on public.shared_projects;
create trigger project_created after insert on public.shared_projects for each row execute function public.on_project_created();

-- stamp who changed what, and never let anyone change the owner
create or replace function public.stamp() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  new.updated_by := auth.uid();
  if tg_table_name = 'shared_projects' and tg_op = 'UPDATE' then new.owner_id := old.owner_id; new.id := old.id; end if;
  if tg_table_name = 'shared_pieces' and tg_op = 'UPDATE' then new.project_id := old.project_id; end if;
  return new;
end $$;
drop trigger if exists stamp_projects on public.shared_projects;
create trigger stamp_projects before insert or update on public.shared_projects for each row execute function public.stamp();
drop trigger if exists stamp_pieces on public.shared_pieces;
create trigger stamp_pieces before insert or update on public.shared_pieces for each row execute function public.stamp();

-- invites: only the token's columns that matter can change, and only revoked_at by people
create or replace function public.guard_invite() returns trigger
language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    new.created_by := auth.uid(); new.created_at := now(); new.expires_at := now() + interval '14 days'; new.revoked_at := null; new.uses := 0;
  elsif current_user in ('authenticated', 'anon') then
    -- people may only turn a link off; accept_invite() (which runs as the database owner) may count uses
    new.token := old.token; new.project_id := old.project_id; new.created_by := old.created_by;
    new.created_at := old.created_at; new.expires_at := old.expires_at; new.uses := old.uses;
  end if;
  return new;
end $$;
drop trigger if exists guard_invite on public.project_invites;
create trigger guard_invite before insert or update on public.project_invites for each row execute function public.guard_invite();

-- ---------- row-level security ----------
alter table public.shared_projects enable row level security;
alter table public.shared_pieces   enable row level security;
alter table public.shared_uploads  enable row level security;
alter table public.project_members enable row level security;
alter table public.project_invites enable row level security;

drop policy if exists "members read projects" on public.shared_projects;
create policy "members read projects" on public.shared_projects for select to authenticated using (owner_id = auth.uid() or is_member(id));
drop policy if exists "anyone signed in makes their own project" on public.shared_projects;
create policy "anyone signed in makes their own project" on public.shared_projects for insert to authenticated with check (owner_id = auth.uid());
drop policy if exists "members rename projects" on public.shared_projects;
create policy "members rename projects" on public.shared_projects for update to authenticated using (is_member(id)) with check (is_member(id));
drop policy if exists "owner deletes project" on public.shared_projects;
create policy "owner deletes project" on public.shared_projects for delete to authenticated using (owner_id = auth.uid());

drop policy if exists "members use pieces" on public.shared_pieces;
create policy "members use pieces" on public.shared_pieces for all to authenticated using (is_member(project_id)) with check (is_member(project_id));

drop policy if exists "members use uploads" on public.shared_uploads;
create policy "members use uploads" on public.shared_uploads for all to authenticated using (is_member(project_id)) with check (is_member(project_id));

drop policy if exists "members see each other" on public.project_members;
create policy "members see each other" on public.project_members for select to authenticated using (is_member(project_id));
-- owner removes people; anyone can remove themselves (leave); nobody removes the owner row this way
drop policy if exists "owner removes, people leave" on public.project_members;
create policy "owner removes, people leave" on public.project_members for delete to authenticated
  using (role <> 'owner' and (is_owner(project_id) or user_id = auth.uid()));
-- no insert/update policies: people join only through accept_invite()

drop policy if exists "owner reads invites" on public.project_invites;
create policy "owner reads invites" on public.project_invites for select to authenticated using (is_owner(project_id));
drop policy if exists "owner makes invites" on public.project_invites;
create policy "owner makes invites" on public.project_invites for insert to authenticated with check (is_owner(project_id));
drop policy if exists "owner turns invites off" on public.project_invites;
create policy "owner turns invites off" on public.project_invites for update to authenticated using (is_owner(project_id)) with check (is_owner(project_id));

-- ---------- invite functions ----------
-- what an invite link shows before someone signs in: project name, who sent it, how many pieces
create or replace function public.invite_preview(invite_token text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare i project_invites; p shared_projects;
begin
  select * into i from project_invites where token = invite_token;
  if not found then return jsonb_build_object('status', 'missing'); end if;
  select * into p from shared_projects where id = i.project_id;
  if not found then return jsonb_build_object('status', 'missing'); end if;
  return jsonb_build_object(
    'status', case when i.revoked_at is not null then 'off' when i.expires_at < now() then 'expired' else 'ok' end,
    'project_name', p.name,
    'from_name', display_name(i.created_by),
    'pieces', (select count(*) from shared_pieces where project_id = p.id),
    'project_id', case when auth.uid() is not null and is_member(p.id) then p.id end,
    'member', auth.uid() is not null and is_member(p.id));
end $$;

-- join a project with a working invite link; returns the project id
create or replace function public.accept_invite(invite_token text) returns uuid
language plpgsql security definer set search_path = public, auth as $$
declare i project_invites;
begin
  if auth.uid() is null then raise exception 'Sign in first.'; end if;
  select * into i from project_invites where token = invite_token for update;
  if not found then raise exception 'This invite link doesn’t work.'; end if;
  if i.revoked_at is not null then raise exception 'This invite link was turned off.'; end if;
  if i.expires_at < now() then raise exception 'This invite link is more than 14 days old.'; end if;
  if not exists (select 1 from project_members where project_id = i.project_id and user_id = auth.uid()) then
    insert into project_members (project_id, user_id, role, name, email)
    select i.project_id, auth.uid(), 'editor', display_name(auth.uid()), u.email from auth.users u where u.id = auth.uid();
    update project_invites set uses = uses + 1 where token = i.token;
  end if;
  return i.project_id;
end $$;

revoke all on function public.invite_preview(text) from public;
revoke all on function public.accept_invite(text) from public;
grant execute on function public.invite_preview(text) to anon, authenticated;
grant execute on function public.accept_invite(text) to authenticated;

-- ---------- live updates ----------
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin alter publication supabase_realtime add table public.shared_projects; exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table public.shared_pieces;   exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table public.project_members; exception when duplicate_object then null; end;
  end if;
end $$;
