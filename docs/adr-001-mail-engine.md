# ADR-001 — Mail engine selection (WP-002, 10 Dec 2026)

Status: PROPOSED, owner decision already made for Postal integration; this ADR
records the comparison and host constraints. No server provisioned, no DNS
changed, no email sent in this work package.

## Candidates
| Engine | License | Maturity | Stack | Notes |
|---|---|---|---|---|
| Postal | MIT | Mature, widely self-hosted | Docker, MariaDB 10.6+, 2 CPU / 4 GB RAM / 25 GB disk minimum | Full MTA: HTTP API, SMTP, queues, tracking, DKIM, webhooks. Replay client already integrated. |
| Hyvor Relay | AGPL-3.0 (enterprise licence paid) | Young, pre-1.0/beta reports | Docker, PostgreSQL, PHP/Go/SvelteKit, built-in DNS server | Network copyleft obligations if modified/hosted; legal review needed before reuse. DNS automation is attractive. |
| Managed relay (SES/OCI Email Delivery/etc.) | Commercial terms | Mature | API/SMTP 587 | Fastest delivery, but per-message cost and third-party dependence; conflicts with self-hosted positioning except as fallback. |

## Decision
Postal remains the selected engine: MIT licence fits open-source release,
maturity and existing Replay integration outweigh Hyvor's DNS automation,
and AGPL obligations add legal risk for a future managed edition. Retain
Postal copyright/license notices; do not imply endorsement. Verify LICENSE
at the exact Postal version deployed (compose pack currently pins 3.3.5;
check for newer stable before install).

## Host constraints (VERIFIED from provider/docs research, 10 Dec 2026)
- Postal needs a dedicated host: 2 CPU, 4 GB RAM, 25 GB disk, MariaDB 10.6+,
  Docker, stable public IPv4, outbound TCP 25, custom PTR/rDNS.
- Oracle Cloud tenancies created after 23 Jun 2021 cannot send on outbound
  port 25 by default; exemption requires a service limits request. A new
  tenancy will hit this. Fallback: relay via OCI Email Delivery SMTP 587,
  which sidesteps port 25 but means mail leaves from Oracle IPs.
- Agent VM cannot run Docker (namespace join blocked) — proven 10 Dec 2026.
- Cloudflare Workers cannot host Postal and cannot open outbound port 25;
  Worker is only a possible front door/queue.

## Gaps before production sending
- Owner completes Oracle Free Tier signup (card verification) or chooses
  another VPS with port 25 + rDNS confirmed in writing.
- IP reputation/blocklist check, SPF/DKIM/DMARC/return-path DNS (owner
  approves exact records), TLS, abuse controls, backups, monitoring.
- Test sends only to owned/consenting inboxes; no artificial warm-up;
  no inbox-placement claims.

## Sources checked 10 Dec 2026
- Postal docs/GitHub via search: MIT, minimum spec, MariaDB, port 25.
- Hyvor Relay repo/docs via search: AGPL-3.0, beta, PostgreSQL, DNS server.
- Oracle release note: port 25 blocked for post-23-Jun-2021 tenancies,
  service limits exemption route.
