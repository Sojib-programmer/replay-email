-- Universal remote-MCP OAuth 2.1 (21 Dec 2026): DCR clients, single-use
-- PKCE authorization codes, opaque scoped access/refresh tokens.
-- Apply via Lovable query_database. Idempotent. Do not hand-edit
-- supabase/migrations/ or drizzle/; schema change is not in Drizzle
-- history (same caveat as payment_requests / mailbox / hardening).
-- Only SHA-256 hashes of secrets/codes/tokens are stored. RLS enabled
-- with no policies: service-role access only.

create table if not exists public.mcp_oauth_clients (
  client_id text primary key,
  client_name text not null default 'MCP client',
  redirect_uris text[] not null,
  grant_types text[] not null default '{authorization_code,refresh_token}',
  token_endpoint_auth_method text not null default 'none',
  client_secret_hash text,
  registration_ip_hash text,
  created_at timestamptz not null default now()
);
create index if not exists mcp_oauth_clients_ip_idx
  on public.mcp_oauth_clients (registration_ip_hash, created_at desc);

create table if not exists public.mcp_oauth_codes (
  code_hash text primary key,
  client_id text not null references public.mcp_oauth_clients(client_id) on delete cascade,
  user_id uuid not null,
  redirect_uri text not null,
  scopes text[] not null default '{}',
  resource text not null,
  code_challenge text not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists mcp_oauth_codes_user_idx
  on public.mcp_oauth_codes (user_id, created_at desc);

create table if not exists public.mcp_oauth_tokens (
  token_hash text primary key,
  kind text not null check (kind in ('access','refresh')),
  client_id text not null references public.mcp_oauth_clients(client_id) on delete cascade,
  user_id uuid not null,
  scopes text[] not null default '{}',
  resource text not null,
  family_id uuid not null,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  last_used_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists mcp_oauth_tokens_user_idx
  on public.mcp_oauth_tokens (user_id, created_at desc);
create index if not exists mcp_oauth_tokens_family_idx
  on public.mcp_oauth_tokens (family_id);

alter table public.mcp_oauth_clients enable row level security;
alter table public.mcp_oauth_codes enable row level security;
alter table public.mcp_oauth_tokens enable row level security;
