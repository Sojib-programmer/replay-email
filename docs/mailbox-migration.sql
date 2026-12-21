-- Replay Mailbox MVP. Idempotent. Apply via Lovable query_database.
create table if not exists public.mailbox_threads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  thread_key text not null,
  subject text not null default '',
  last_at timestamptz not null default now(),
  unique (user_id, thread_key)
);
create table if not exists public.mailbox_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  folder text not null default 'inbox' check (folder in ('inbox','sent','trash','spam')),
  thread_key text not null,
  message_id text,
  in_reply_to text,
  from_address text not null,
  to_addresses text[] not null default '{}',
  subject text not null default '',
  body_text text not null default '',
  body_html text,
  snippet text not null default '',
  is_read boolean not null default false,
  is_starred boolean not null default false,
  spam_verdict text,
  created_at timestamptz not null default now()
);
create unique index if not exists mailbox_messages_mid_idx
  on public.mailbox_messages (user_id, message_id) where message_id is not null;
create index if not exists mailbox_messages_user_idx
  on public.mailbox_messages (user_id, folder, created_at desc);
create table if not exists public.mailbox_drafts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  to_address text not null default '',
  subject text not null default '',
  body text not null default '',
  in_reply_to text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists mailbox_drafts_user_idx
  on public.mailbox_drafts (user_id, updated_at desc);
alter table public.mailbox_threads enable row level security;
alter table public.mailbox_messages enable row level security;
alter table public.mailbox_drafts enable row level security;
drop policy if exists mailbox_threads_owner on public.mailbox_threads;
create policy mailbox_threads_owner on public.mailbox_threads
  for select using (auth.uid() = user_id);
drop policy if exists mailbox_messages_owner on public.mailbox_messages;
create policy mailbox_messages_owner on public.mailbox_messages
  for select using (auth.uid() = user_id);
drop policy if exists mailbox_drafts_owner on public.mailbox_drafts;
create policy mailbox_drafts_owner on public.mailbox_drafts
  for select using (auth.uid() = user_id);
grant select on public.mailbox_threads, public.mailbox_messages, public.mailbox_drafts to authenticated;
grant all on public.mailbox_threads, public.mailbox_messages, public.mailbox_drafts to service_role;
notify pgrst, 'reload schema';
-- Draft From persistence (21 Dec 2026): reopening a draft must restore
-- the exact From identity, not reset to hello@<newest domain>.
alter table public.mailbox_drafts
  add column if not exists from_local text not null default 'hello'
    check (from_local in ('hello','enquiry','support')),
  add column if not exists from_domain text;
notify pgrst, 'reload schema';
