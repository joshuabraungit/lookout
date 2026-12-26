-- Lookout database. Paste this whole file into Supabase > SQL Editor and press Run.
-- Safe to run more than once.

create table if not exists settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists reps (
  id bigint generated always as identity primary key,
  name text not null,
  email text not null unique,
  timezone text not null default 'America/New_York',
  sign_off text not null default '',
  reply_token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists signals (
  id bigint generated always as identity primary key,
  family text not null check (family in ('people','hiring','money','systems','business')),
  name text not null,
  look_for text not null default '',
  where_to_look text not null default '',
  weight int not null default 3 check (weight between 1 and 5),
  active boolean not null default true
);

-- The playbook: plain-English rules. "suggested" ones wait for a yes.
create table if not exists rules (
  id bigint generated always as identity primary key,
  kind text not null default 'other' check (kind in ('fit','signal','people','proof','voice','other')),
  text text not null,
  status text not null default 'active' check (status in ('active','suggested','removed')),
  source text not null default 'setup page',
  created_at timestamptz not null default now()
);

create table if not exists accounts (
  id bigint generated always as identity primary key,
  name text not null,
  domain text not null unique,
  origin text not null default 'found' check (origin in ('uploaded','found','lookalike')),
  rep_id bigint references reps(id) on delete set null,
  industry text not null default '',
  headcount text not null default '',
  notes text not null default '',
  fit int check (fit between 1 and 5),
  fit_reason text not null default '',
  status text not null default 'active' check (status in ('active','skipped')),
  skip_reason text not null default '',
  last_checked_at timestamptz,
  created_at timestamptz not null default now()
);

-- Things that happened. No link and date, no row.
create table if not exists findings (
  id bigint generated always as identity primary key,
  account_id bigint not null references accounts(id) on delete cascade,
  signal_id bigint references signals(id) on delete set null,
  family text not null,
  weight int not null,
  what_happened text not null,
  source_url text not null,
  source_title text not null default '',
  event_date date not null,
  status text not null default 'new' check (status in ('new','confirmed','rejected')),
  found_at timestamptz not null default now(),
  unique (account_id, source_url, family)
);

-- One note to one rep: the weekly one, or a same-day alert.
create table if not exists notes (
  id bigint generated always as identity primary key,
  rep_id bigint not null references reps(id) on delete cascade,
  kind text not null default 'weekly' check (kind in ('weekly','alert')),
  dedupe text not null unique,
  send_at timestamptz not null,
  status text not null default 'building' check (status in ('building','sent','failed')),
  created_at timestamptz not null default now()
);

create table if not exists picks (
  id bigint generated always as identity primary key,
  note_id bigint not null references notes(id) on delete cascade,
  account_id bigint not null references accounts(id) on delete cascade,
  score numeric not null default 0,
  finding_ids bigint[] not null default '{}',
  why_now text not null default '',
  stack_note text not null default '',
  who jsonb not null default '{}',
  people jsonb not null default '[]',
  emails jsonb not null default '[]',
  rules_used bigint[] not null default '{}',
  flags jsonb not null default '[]',
  status text not null default 'pending' check (status in ('pending','ready','dropped')),
  feedback text check (feedback in ('not_fit','more_like')),
  feedback_reason text not null default '',
  created_at timestamptz not null default now(),
  unique (note_id, account_id)
);

create table if not exists jobs (
  id bigint generated always as identity primary key,
  kind text not null,
  payload jsonb not null default '{}',
  dedupe text unique,
  priority int not null default 5,
  status text not null default 'queued' check (status in ('queued','running','done','failed')),
  attempts int not null default 0,
  run_after timestamptz not null default now(),
  locked_at timestamptz,
  error text,
  created_at timestamptz not null default now()
);

create table if not exists usage_days (
  day date primary key,
  input_tokens bigint not null default 0,
  output_tokens bigint not null default 0,
  searches int not null default 0
);

create index if not exists findings_account on findings (account_id, event_date desc);
create index if not exists picks_account on picks (account_id, created_at desc);
create index if not exists jobs_next on jobs (status, priority, id);

-- Hands out one job at a time, even if two workers ask at once.
create or replace function claim_job() returns setof jobs
language sql set search_path = public as $$
  update jobs set status = 'running', attempts = attempts + 1, locked_at = now()
  where id = (
    select id from jobs
    where (status = 'queued' and run_after <= now())
       or (status = 'running' and locked_at < now() - interval '10 minutes')
    order by priority, id
    for update skip locked
    limit 1
  )
  returning *;
$$;

create or replace function add_usage(p_day date, p_input bigint, p_output bigint, p_searches int) returns void
language sql set search_path = public as $$
  insert into usage_days (day, input_tokens, output_tokens, searches)
  values (p_day, p_input, p_output, p_searches)
  on conflict (day) do update set
    input_tokens = usage_days.input_tokens + excluded.input_tokens,
    output_tokens = usage_days.output_tokens + excluded.output_tokens,
    searches = usage_days.searches + excluded.searches;
$$;

-- Lock everything down. Only Lookout's own secret key can read or write.
do $$
declare t text;
begin
  foreach t in array array['settings','reps','signals','rules','accounts','findings','notes','picks','jobs','usage_days'] loop
    execute format('alter table %I enable row level security', t);
    execute format('revoke all on %I from anon, authenticated', t);
    execute format('grant all on %I to service_role', t);
  end loop;
end $$;
revoke execute on function claim_job() from public, anon, authenticated;
revoke execute on function add_usage(date, bigint, bigint, int) from public, anon, authenticated;
grant execute on function claim_job() to service_role;
grant execute on function add_usage(date, bigint, bigint, int) to service_role;
grant usage on schema public to service_role;

-- Tell the data API about any new tables right away.
notify pgrst, 'reload schema';
