#!/usr/bin/env node
// Replay CLI — send and inspect email from the terminal.
// Auth: REPLAY_API_KEY. Self-hosted: REPLAY_BASE_URL (default https://replay.email).

const baseUrl = (process.env.REPLAY_BASE_URL ?? "https://replay.email").replace(/\/$/, "");
const apiKey = process.env.REPLAY_API_KEY;

const HELP = `Replay CLI v0.2.0

Usage:
  replay send --from <address> --to <address> --subject <text> (--text <body> | --html <body>)
  replay list [--limit <n>]
  replay get <email-id>

Environment:
  REPLAY_API_KEY    API key from the Replay dashboard (required)
  REPLAY_BASE_URL   Replay host (default https://replay.email)
`;

function parseFlags(args) {
  const flags = {};
  const positional = [];
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg.startsWith("--")) {
      const [name, inline] = arg.slice(2).split("=", 2);
      flags[name] = inline ?? args[++i];
    } else positional.push(arg);
  }
  return { flags, positional };
}

async function api(path, init = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${apiKey}`,
      "content-type": "application/json",
      ...(init.headers ?? {}),
    },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    console.error(`Error ${response.status}: ${body.message ?? "request failed"}`);
    process.exit(1);
  }
  return body;
}

async function main() {
  const [command, ...rest] = process.argv.slice(2);
  if (!command || command === "--help" || command === "-h" || command === "help") {
    console.log(HELP);
    return;
  }
  if (!apiKey) {
    console.error("Set REPLAY_API_KEY first (create a key in the Replay dashboard).");
    process.exit(1);
  }
  const { flags, positional } = parseFlags(rest);

  if (command === "send") {
    for (const required of ["from", "to", "subject"]) {
      if (!flags[required]) {
        console.error(`Missing --${required}\n\n${HELP}`);
        process.exit(1);
      }
    }
    if (!flags.text && !flags.html) {
      console.error(`Provide --text or --html\n\n${HELP}`);
      process.exit(1);
    }
    const result = await api("/api/public/emails", {
      method: "POST",
      body: JSON.stringify({
        from: flags.from,
        to: flags.to,
        subject: flags.subject,
        ...(flags.text ? { text: flags.text } : {}),
        ...(flags.html ? { html: flags.html } : {}),
        ...(flags["reply-to"] ? { reply_to: flags["reply-to"] } : {}),
      }),
    });
    console.log(`${result.id}  ${result.status}`);
    return;
  }

  if (command === "list") {
    const limit = flags.limit ?? "20";
    const { emails } = await api(`/api/public/emails?limit=${encodeURIComponent(limit)}`);
    for (const email of emails) {
      console.log(`${email.created_at}  ${email.status.padEnd(7)}  ${email.id}  ${email.subject}`);
    }
    if (!emails.length) console.log("No emails yet.");
    return;
  }

  if (command === "get") {
    if (!positional[0]) {
      console.error(`Usage: replay get <email-id>`);
      process.exit(1);
    }
    console.log(JSON.stringify(await api(`/api/public/emails/${positional[0]}`), null, 2));
    return;
  }

  console.error(`Unknown command: ${command}\n\n${HELP}`);
  process.exit(1);
}

await main();
