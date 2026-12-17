-- Local Phase 2 foundation. Requires Supabase auth.users and roles.
begin;
create schema if not exists savestate_private;
revoke all on schema savestate_private from public, anon, authenticated;
grant usage on schema savestate_private to service_role;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 80),
  created_at timestamptz not null default now()
);
create table public.games (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 200),
  steam_app_id bigint unique check (steam_app_id > 0),
  description text,
  metadata_source_url text,
  created_at timestamptz not null default now()
);
create index games_title_search on public.games using gin (to_tsvector('simple', title));
create table public.platforms (
  id text primary key,
  label text not null unique
);
create table public.releases (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.games(id),
  platform_id text not null references public.platforms(id),
  region text not null default 'unknown',
  title_id text not null default 'unknown',
  version text not null default 'unknown',
  dlc text[] not null default '{}',
  unique (game_id, platform_id, region, title_id, version)
);
create index releases_platform on public.releases(platform_id);
create table public.saves (
  id uuid primary key default gen_random_uuid(),
  release_id uuid not null references public.releases(id),
  owner_id uuid references auth.users(id) on delete set null,
  title text not null check (char_length(title) between 1 and 160),
  category text not null check (char_length(category) between 1 and 60),
  instructions text check (char_length(instructions) <= 12000),
  status text not null default 'draft'
    check (status in ('draft','quarantined','review','approved','rejected','removed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz,
  check (status <> 'approved' or published_at is not null)
);
create index saves_release on public.saves(release_id);
create index saves_owner on public.saves(owner_id);
create index saves_published on public.saves(published_at desc, id) where status = 'approved';
create index saves_title_search on public.saves using gin (to_tsvector('simple', title));

-- Object keys and scan results are private. Only the trusted service accesses them.
create table savestate_private.files (
  id uuid primary key default gen_random_uuid(),
  save_id uuid not null references public.saves(id) on delete cascade,
  bucket text not null,
  object_key text not null,
  byte_size bigint not null check (byte_size > 0),
  sha256 bytea not null check (octet_length(sha256) = 32),
  verified_format text not null check (verified_format in ('zip','7z','rar','ps4_native','ps5_native')),
  validation_profile text not null,
  scan_status text not null default 'pending' check (scan_status in ('pending','clean','rejected','error')),
  scanned_at timestamptz,
  unique (bucket, object_key)
);
create index files_save on savestate_private.files(save_id);
create index files_hash on savestate_private.files(sha256);
create table savestate_private.upload_sessions (
  id uuid primary key default gen_random_uuid(),
  save_id uuid not null references public.saves(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  object_key text not null unique,
  expected_bytes bigint not null check (expected_bytes > 0),
  declared_format text not null check (declared_format in ('zip','7z','rar','ps4_native','ps5_native')),
  expires_at timestamptz not null,
  state text not null default 'issued' check (state in ('issued','received','expired','rejected'))
);
create index upload_sessions_save on savestate_private.upload_sessions(save_id);
create index upload_sessions_expiry on savestate_private.upload_sessions(expires_at) where state = 'issued';
create table savestate_private.download_receipts (
  id uuid primary key,
  save_id uuid not null references public.saves(id) on delete cascade,
  week_start date not null check (extract(isodow from week_start) = 1),
  issued_at timestamptz not null default now()
);
create index download_receipts_save on savestate_private.download_receipts(save_id);
create index download_receipts_expiry on savestate_private.download_receipts(issued_at);
create table savestate_private.moderation_events (
  id uuid primary key default gen_random_uuid(),
  save_id uuid not null references public.saves(id),
  actor_id uuid references auth.users(id) on delete set null,
  decision text not null,
  note text,
  created_at timestamptz not null default now()
);
create index moderation_save on savestate_private.moderation_events(save_id);
create table public.bookmarks (
  user_id uuid not null references auth.users(id) on delete cascade,
  save_id uuid not null references public.saves(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, save_id)
);
create index bookmarks_save on public.bookmarks(save_id);
create table public.requests (
  id uuid primary key default gen_random_uuid(),
  release_id uuid references public.releases(id),
  requester_id uuid default auth.uid() references auth.users(id) on delete set null,
  title text not null check (char_length(title) between 1 and 160),
  description text check (char_length(description) <= 4000),
  status text not null default 'open' check (status in ('open','fulfilled','closed')),
  fulfilled_save_id uuid references public.saves(id),
  created_at timestamptz not null default now(),
  check (status <> 'fulfilled' or fulfilled_save_id is not null)
);
create index requests_release on public.requests(release_id);
create index requests_user on public.requests(requester_id);
create index requests_fulfilled_save on public.requests(fulfilled_save_id);
create table public.activity (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('save_published','save_updated','request_fulfilled')),
  save_id uuid references public.saves(id),
  request_id uuid references public.requests(id),
  created_at timestamptz not null default now(),
  check (save_id is not null or request_id is not null)
);
create index activity_recent on public.activity(created_at desc, id);
create index activity_save on public.activity(save_id);
create index activity_request on public.activity(request_id);
create table public.weekly_counts (
  save_id uuid not null references public.saves(id) on delete cascade,
  week_start date not null check (extract(isodow from week_start) = 1),
  downloads bigint not null default 0 check (downloads >= 0),
  primary key (save_id, week_start)
);
create index weekly_rank on public.weekly_counts(week_start, downloads desc, save_id);

alter table public.profiles enable row level security;
alter table public.games enable row level security;
alter table public.platforms enable row level security;
alter table public.releases enable row level security;
alter table public.saves enable row level security;
alter table public.bookmarks enable row level security;
alter table public.requests enable row level security;
alter table public.activity enable row level security;
alter table public.weekly_counts enable row level security;
alter table savestate_private.files enable row level security;
alter table savestate_private.upload_sessions enable row level security;
alter table savestate_private.download_receipts enable row level security;
alter table savestate_private.moderation_events enable row level security;
revoke all on public.profiles, public.games, public.platforms, public.releases,
  public.saves, public.bookmarks, public.requests, public.activity, public.weekly_counts
  from public, anon, authenticated;
revoke all on all tables in schema savestate_private from public, anon, authenticated;
grant select on public.profiles, public.games, public.platforms, public.releases,
  public.saves, public.requests, public.activity, public.weekly_counts to anon, authenticated;
grant select, delete on public.bookmarks to authenticated;
grant insert (user_id, save_id) on public.bookmarks to authenticated;
grant insert (release_id, title, description) on public.requests to authenticated;
grant all on public.profiles, public.games, public.platforms, public.releases,
  public.saves, public.bookmarks, public.requests, public.activity, public.weekly_counts to service_role;
grant all on all tables in schema savestate_private to service_role;

create policy profiles_read on public.profiles for select to anon, authenticated using (true);
create policy games_read on public.games for select to anon, authenticated using (true);
create policy platforms_read on public.platforms for select to anon, authenticated using (true);
create policy releases_read on public.releases for select to anon, authenticated using (true);
create policy saves_read on public.saves for select to anon, authenticated
  using (status = 'approved' or owner_id = (select auth.uid()));
create policy bookmarks_read on public.bookmarks for select to authenticated
  using (user_id = (select auth.uid()));
create policy bookmarks_insert on public.bookmarks for insert to authenticated
  with check (user_id = (select auth.uid()) and exists (
    select 1 from public.saves s where s.id = save_id and s.status = 'approved'
  ));
create policy bookmarks_delete on public.bookmarks for delete to authenticated
  using (user_id = (select auth.uid()));
create policy requests_read on public.requests for select to anon, authenticated
  using (status in ('open','fulfilled') or requester_id = (select auth.uid()));
create policy requests_insert on public.requests for insert to authenticated
  with check (requester_id = (select auth.uid()) and status = 'open' and fulfilled_save_id is null);
create policy activity_read on public.activity for select to anon, authenticated
  using (
    (save_id is null or exists (select 1 from public.saves s where s.id = save_id and s.status = 'approved'))
    and (request_id is null or exists (select 1 from public.requests r where r.id = request_id and r.status = 'fulfilled'))
  );
create policy weekly_read on public.weekly_counts for select to anon, authenticated
  using (exists (select 1 from public.saves s where s.id = save_id and s.status = 'approved'));
commit;
