# Replay Python SDK

Zero-dependency (stdlib only) client for the Replay email API — send, list and
inspect transactional email from your verified domain.

## Install

From this repository (not on PyPI yet):

```sh
pip install ./packages/sdk-python
```

## Usage

```python
import os
from replay_email import Replay, ReplayError

replay = Replay(api_key=os.environ["REPLAY_API_KEY"])  # rp_… key from the dashboard

sent = replay.emails.send(
    from_="hello@yourapp.com",        # domain must be verified in Replay
    to="user@example.com",
    subject="Welcome",
    text="Your account is ready.",
    idempotency_key="welcome-user-42",  # safe retries for 24h
)
print(sent["id"], sent["status"])     # queued | sent | failed

recent = replay.emails.list(20)
one = replay.emails.get(sent["id"])   # current status incl. delivered/bounced
```

Every send carries a small “Powered by Replay” footer, on every plan.
Errors raise `ReplayError` with `status` and `code`
(`unauthorized`, `validation_error`, `domain_not_verified`, `rate_limited`, …).

Full guide: https://replay.email/docs
