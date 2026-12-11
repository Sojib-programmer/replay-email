# Security

Report vulnerabilities privately via https://replay.email/contact — do not
open public issues with exploit details, and never include real API keys,
tokens, or customer data in a report.

Replay stores API keys as SHA-256 hashes, signs webhooks with HMAC, verifies
SNS event signatures, and checks suppressions before sending. Email bodies
are retained while an account is active (see the data-retention page).
