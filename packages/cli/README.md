# Replay CLI

Send and inspect Replay email from the terminal.

```sh
export REPLAY_API_KEY=rp_…          # from the Replay dashboard
# export REPLAY_BASE_URL=https://your-replay-host   # self-hosted only

node packages/cli/bin/replay.mjs send \
  --from hello@yourapp.com --to user@example.com \
  --subject "Welcome" --text "Your account is ready."

node packages/cli/bin/replay.mjs list --limit 20
node packages/cli/bin/replay.mjs get <email-id>
```

The sender domain must be verified in your Replay account.
