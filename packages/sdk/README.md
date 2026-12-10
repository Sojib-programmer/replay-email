# Replay TypeScript SDK

Client for the Replay email API — send, list and inspect transactional email
through infrastructure you own.

## Install

From this repository (the package lives in `packages/sdk`):

```sh
npm install ./packages/sdk
```

## Usage

```ts
import { Replay } from "@replay-email/sdk";

const replay = new Replay({ apiKey: process.env.REPLAY_API_KEY! });

const sent = await replay.emails.send({
  from: "hello@yourapp.com", // must be on a verified domain
  to: "user@example.com",
  subject: "Welcome",
  text: "Your account is ready.",
});

const recent = await replay.emails.list(20);
const one = await replay.emails.get(sent.id);
```

Self-hosted Replay: pass `baseUrl: "https://your-replay-host"`.

Errors throw `ReplayError` with `status` and `code`
(`unauthorized`, `validation_error`, `domain_not_verified`, `not_found`).
