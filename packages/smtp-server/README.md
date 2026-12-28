# Replay SMTP submission server

Send through Replay from any app that speaks SMTP — WordPress, Laravel,
Django, legacy code — without changing it to the HTTP API.

| Setting | Value |
| --- | --- |
| Host | `smtp.replay.email` (managed) or your own host (self-host) |
| Port | `587` STARTTLS, or `465` implicit TLS |
| Encryption | TLS required — AUTH is refused before TLS |
| Username | `replay` |
| Password | Your Replay API key (`rp_...`, from Dashboard → API keys) |
| From | An address on a domain you verified in Replay |

Every SMTP send goes through the same Replay send path as the API and MCP:
verified sender domain, plan quota and rate limit, suppressions,
idempotency (from `Message-ID`), delivery log, signed webhooks and the
Powered by Replay footer. Text and HTML bodies are supported; attachments
are rejected with a clear error (the send API does not carry them yet).
Maximum 50 recipients and 2 MB per message.

## Self-host

The server is zero-dependency Node ≥ 22 and forwards to a Replay API:

```sh
SMTP_HOSTNAME=smtp.example.com \
SMTP_TLS_CERT_FILE=/path/fullchain.pem \
SMTP_TLS_KEY_FILE=/path/privkey.pem \
REPLAY_API_URL=https://replay.email/api/public/emails \
node src/server.mjs
```

Or with the Replay Docker pack (profile `smtp`, certificates in
`./smtp-certs/fullchain.pem` + `privkey.pem`):

```sh
docker compose --profile smtp up -d --build
```

Environment: `SMTP_PORT` (587), `SMTP_TLS_PORT` (465, `0` disables),
`SMTP_BIND` (0.0.0.0), `SMTP_HOSTNAME`, `SMTP_TLS_CERT_FILE`,
`SMTP_TLS_KEY_FILE`, `REPLAY_API_URL`. Without a certificate the server
refuses to start; `SMTP_ALLOW_INSECURE=1` exists for local testing only and
must never be used on a public host.

Get a certificate for your SMTP hostname (for example Let's Encrypt with
certbot or Caddy) and point `smtp.<your-domain>` DNS at the host. The
certificate name must match the hostname clients connect to.
