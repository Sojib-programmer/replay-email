# Security Policy

## Reporting a vulnerability

Report privately via https://replay.email/contact — do not open public
issues with exploit details, and never include real API keys, tokens, or
customer data in a report. Include: affected surface (API, MCP, dashboard,
webhooks), steps to reproduce with test data, and impact.

We aim to acknowledge reports within 3 business days and to fix confirmed
critical issues before any public disclosure. Please give us a reasonable
window to remediate before publishing details.

## Scope

In scope: replay.email, the public API (`/api/public/*`), the MCP endpoint
and OAuth flow, webhook signing/verification, dashboard auth and RLS
boundaries. Out of scope: third-party providers (AWS, Supabase, Cloudflare),
social engineering, and denial-of-service load testing against production.

## How Replay protects data (verified in code)

- API keys and OAuth tokens are stored as SHA-256 hashes; secrets are
  show-once and rotatable.
- Webhooks are HMAC-SHA256 signed with timestamp + event-id replay
  protection; webhook targets are SSRF-checked (DNS-resolved IPs, private
  and link-local ranges blocked).
- SNS delivery events are signature-verified and topic-allowlisted.
- Sending requires a verified domain (SPF/DKIM/DMARC); suppressions are
  checked before every send.
- Rate limits, quotas and idempotency are enforced atomically in Postgres.
- Email bodies are retained while an account is active (see the
  data-retention page); configurable retention is on the roadmap.

## Supported versions

The managed service at replay.email is the supported production version.
Self-hosted deployments are an ownership path in progress and are not yet
a supported release — see docs/self-hosting.md.
