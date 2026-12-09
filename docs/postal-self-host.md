# Postal self-host — Replay delivery engine

Replay sends through [Postal](https://postalserver.io) (open source) once two
secrets exist. Until then emails stay honestly `queued` and the dashboard
banner says delivery is not connected. No fake `sent` state.

## What Replay needs from Postal

| Secret (Lovable Secrets) | Value |
| --- | --- |
| `POSTAL_API_URL` | `https://postal.replay.email` |
| `POSTAL_SERVER_API_KEY` | Postal server credential, API type (created in Postal UI) |

Replay calls `POST {POSTAL_API_URL}/api/v1/send/message` with header
`X-Server-API-Key`, mapping `html -> html_body`, `text -> plain_body`,
plus `to/cc/bcc/from/reply_to/subject`. On success the email row becomes
`sent` with Postal's `message_id` as `provider_id` and an `email.sent`
webhook fires; on failure it becomes `failed` with the error stored and an
`email.failed` webhook fires.

## Server requirements (blocker today)

No suitable server is known available yet. Postal needs a dedicated VPS:

- **2 CPU / 4 GB RAM / 25 GB SSD** minimum, dedicated to Postal
- Public IPv4, **outbound port 25 open** (many clouds block it — confirm
  with the provider before paying; test `nc -zv smtp.gmail.com 25`)
- **rDNS (PTR)** control: IP must resolve back to `postal.replay.email`
- Docker Engine + Compose plugin, `git`, `curl`, `jq`
- **MariaDB 10.6+** (use 10.11+; MySQL is not supported),
  `innodb_log_file_size` at least 10x max message size
- Money rule: no paid VPS without Sojib's approval

## DNS (Cloudflare zone replay.email, DNS-only / grey cloud)

Replace `<VPS_IP>` with the server IPv4. Add AAAA + `ip6:` if IPv6 exists.

| Host | Type | Value |
| --- | --- | --- |
| `postal.replay.email` | A | `<VPS_IP>` |
| `mx.postal.replay.email` | A | `<VPS_IP>` |
| `spf.postal.replay.email` | TXT | `v=spf1 ip4:<VPS_IP> ~all` |
| `rp.postal.replay.email` | A | `<VPS_IP>` |
| `rp.postal.replay.email` | MX | `10 postal.replay.email` |
| `rp.postal.replay.email` | TXT | `v=spf1 a mx include:spf.postal.replay.email ~all` |
| `routes.postal.replay.email` | MX | `10 postal.replay.email` |
| `postal._domainkey.rp.postal.replay.email` | TXT | output of `postal default-dkim-record` after install |

Per sending domain (each customer domain added in Postal + Replay):

| Host | Type | Value |
| --- | --- | --- |
| `<domain>` | TXT (SPF) | `v=spf1 include:spf.postal.replay.email ~all` (merge into existing SPF if present) |
| `postal._domainkey.<domain>` | TXT (DKIM) | shown in Postal when the domain is added |
| `_dmarc.<domain>` | TXT | `v=DMARC1; p=none; rua=mailto:dmarc@replay.email` (tighten later) |
| return-path | CNAME/TXT | exactly as Postal shows for the domain |

## Install (Postal 3, Docker)

```bash
# On the VPS (Ubuntu 24.04 LTS), as root:
apt update && apt install -y ca-certificates curl git jq
# Install Docker Engine + Compose plugin from Docker's apt repo, then:
git clone https://github.com/postalserver/install /opt/postal/install
ln -s /opt/postal/install/bin/postal /usr/bin/postal

# MariaDB, loopback only, named volume, strong generated password:
docker run -d --name postal-mariadb --restart always \
  -p 127.0.0.1:3306:3306 \
  -v postal-mariadb-data:/var/lib/mysql \
  -e MARIADB_DATABASE=postal \
  -e MARIADB_ROOT_PASSWORD='<generated-strong-password>' \
  mariadb:10.11

postal bootstrap postal.replay.email
# Edit /opt/postal/config/postal.yml: MariaDB host/credentials,
# dns section (mx/spf/return-path/routes hostnames above),
# web host postal.replay.email. Generate signing key if bootstrap asks.
postal initialize
postal make-user   # first admin user
postal start
postal status
postal default-dkim-record   # publish the TXT record above
```

Open firewall: 25 (SMTP), 80/443 (web/API + TLS), 22 (SSH, restricted).
Keep 3306 and 5000 closed to the internet.

## Postal UI setup

1. Sign in at `https://postal.replay.email`, create organisation **Replay**.
2. Build a mail server (e.g. **Replay production**).
3. Domains: add each sending domain, publish its DKIM/SPF/return-path
   records, wait for Postal to verify.
4. Credentials: create an **API** credential for the server. Copy it
   tab-to-tab into Lovable Secrets as `POSTAL_SERVER_API_KEY`, and set
   `POSTAL_API_URL=https://postal.replay.email`. Never put the key in git,
   chat, or this doc.
5. Republish Replay in Lovable so the secrets load.

## Test send checklist

- [ ] `nc -zv smtp.gmail.com 25` succeeds from the VPS; rDNS returns
      `postal.replay.email`
- [ ] Postal UI shows domain DKIM/SPF/return-path verified
- [ ] Direct Postal API test to an inbox you control returns
      `status:"success"` and the mail arrives (check spam + headers:
      SPF/DKIM/DMARC pass)
- [ ] Replay: sign in, verify the same domain, create API key,
      `POST /api/public/emails` returns `status:"sent"`
- [ ] Dashboard Emails shows `sent`, banner gone; webhook receives
      `email.queued` then `email.sent`
- [ ] Failure path: wrong key in a staging secret returns `failed`
      with stored error, never `sent`
- [ ] Warm up slowly: low volume first, watch bounces/complaints in Postal
