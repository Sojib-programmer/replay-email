// Replay SMTP submission server (zero dependencies, Node >= 22).
//
// Security model — this is a submission endpoint, never an open relay:
//   * STARTTLS on 587 (implicit TLS on 465); AUTH is refused before TLS.
//   * Username "replay", password = the customer's Replay API key (rp_...).
//     The key is verified against the Replay API at AUTH time and is never
//     stored or logged; only its SHA-256 hash is kept in a short cache.
//   * MAIL FROM / RCPT TO are refused until authenticated.
//   * Every accepted message is handed to the Replay send API, so verified
//     sender domain, quota, rate limit, suppressions, idempotency, delivery
//     log, webhooks and the Powered-by-Replay footer all apply exactly as
//     they do for API/MCP sends. This server adds no sending path of its own.

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import net from "node:net";
import tls from "node:tls";
import { pathToFileURL } from "node:url";

import { bareAddress, parseMessage, SmtpDataError } from "./mime.mjs";

export const DEFAULT_API_URL = "https://replay.email/api/public/emails";
const MAX_LINE = 1000;
const AUTH_CACHE_MS = 5 * 60_000;
const AUTH_FAIL_LIMIT = 10;
const AUTH_FAIL_WINDOW_MS = 10 * 60_000;

function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}

export function smtpCodeForApiStatus(status) {
  if (status === 401) return 535;
  if (status === 403 || status === 422) return 550;
  if (status === 429) return 452;
  return 451;
}

export function createSmtpService(options = {}) {
  const {
    hostname = "smtp.replay.email",
    apiUrl = DEFAULT_API_URL,
    tlsOptions = null,
    // Test/local only: allow AUTH without TLS. Production must never set this.
    allowInsecureAuth = false,
    maxMessageBytes = 2_000_000,
    maxRecipients = 50,
    maxConnections = 100,
    socketTimeoutMs = 120_000,
    fetchFn = fetch,
    logger = console,
  } = options;

  const authCache = new Map(); // sha256(key) -> expiry timestamp
  const authFailures = new Map(); // ip -> [timestamps]
  let connections = 0;

  async function verifyApiKey(key) {
    if (!key.startsWith("rp_") || key.length < 12) return false;
    const hash = sha256(key);
    if ((authCache.get(hash) ?? 0) > Date.now()) return true;
    const response = await fetchFn(`${apiUrl}?limit=1`, {
      headers: { authorization: `Bearer ${key}` },
    });
    if (response.status === 200) {
      authCache.set(hash, Date.now() + AUTH_CACHE_MS);
      return true;
    }
    if (response.status === 401) return false;
    throw new Error(`Replay API auth check returned ${response.status}`);
  }

  async function submit(apiKey, envelope, raw) {
    const parsed = parseMessage(raw);
    const fromAddress = parsed.fromAddress ?? envelope.from;
    if (fromAddress.split("@")[1] !== envelope.from.split("@")[1]) {
      throw new SmtpDataError(550, "From header domain must match the MAIL FROM domain");
    }
    const envelopeSet = new Set(envelope.recipients);
    const cc = parsed.ccHeader.filter((a) => envelopeSet.has(a));
    const to = parsed.toHeader.filter((a) => envelopeSet.has(a) && !cc.includes(a));
    const bcc = envelope.recipients.filter((a) => !to.includes(a) && !cc.includes(a));
    const payload = {
      from: parsed.from ?? envelope.from,
      to: to.length ? to : bcc.splice(0, bcc.length),
      ...(cc.length ? { cc } : {}),
      ...(bcc.length ? { bcc } : {}),
      ...(parsed.reply_to ? { reply_to: parsed.reply_to } : {}),
      subject: parsed.subject,
      ...(parsed.text ? { text: parsed.text } : {}),
      ...(parsed.html ? { html: parsed.html } : {}),
    };
    const headers = {
      authorization: `Bearer ${apiKey}`,
      "content-type": "application/json",
    };
    // A stable Message-ID makes SMTP retries idempotent in the Replay API.
    if (parsed.messageId) headers["idempotency-key"] = `smtp-${sha256(parsed.messageId).slice(0, 48)}`;
    const response = await fetchFn(apiUrl, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    });
    let body = {};
    try {
      body = await response.json();
    } catch {
      /* non-JSON upstream: fall through to status mapping */
    }
    if (response.status !== 200) {
      const detail = typeof body.message === "string" ? body.message : "Replay rejected the message";
      throw new SmtpDataError(smtpCodeForApiStatus(response.status), detail.replace(/[\r\n]+/g, " "));
    }
    return body;
  }

  function handleSocket(socket, { implicitTls = false } = {}) {
    if (connections >= maxConnections) {
      socket.end("421 4.7.0 Too many connections, try again later\r\n");
      return;
    }
    connections += 1;
    let closed = false;
    const release = () => {
      if (!closed) {
        closed = true;
        connections -= 1;
      }
    };
    socket.on("close", release);
    socket.on("error", release);
    socket.setTimeout(socketTimeoutMs, () => socket.destroy());

    const state = {
      tls: implicitTls,
      apiKey: null,
      mailFrom: null,
      recipients: [],
      dataMode: false,
      dataChunks: [],
      dataBytes: 0,
      authStage: null, // { mechanism, username? }
      buffer: Buffer.alloc(0),
      busy: false,
      queue: [],
    };
    const remoteIp = socket.remoteAddress ?? "unknown";
    const send = (line) => {
      if (!socket.destroyed) socket.write(`${line}\r\n`);
    };
    send(`220 ${hostname} ESMTP Replay`);

    function resetTransaction() {
      state.mailFrom = null;
      state.recipients = [];
    }

    function recentAuthFailures() {
      const now = Date.now();
      const list = (authFailures.get(remoteIp) ?? []).filter((t) => now - t < AUTH_FAIL_WINDOW_MS);
      authFailures.set(remoteIp, list);
      return list;
    }

    async function attemptAuth(username, password) {
      if (recentAuthFailures().length >= AUTH_FAIL_LIMIT) {
        send("421 4.7.0 Too many authentication failures, try again later");
        socket.end();
        return;
      }
      const userOk = username.toLowerCase() === "replay" || username === password;
      let ok = false;
      try {
        ok = userOk && (await verifyApiKey(password));
      } catch {
        send("451 4.7.0 Authentication service unavailable, try again later");
        return;
      }
      if (!ok) {
        recentAuthFailures().push(Date.now());
        send("535 5.7.8 Authentication credentials invalid");
        return;
      }
      state.apiKey = password;
      send("235 2.7.0 Authentication successful");
    }

    async function handleDataLine(line) {
      if (line === ".") {
        state.dataMode = false;
        const raw = Buffer.concat(state.dataChunks);
        const envelope = { from: state.mailFrom, recipients: [...state.recipients] };
        state.dataChunks = [];
        state.dataBytes = 0;
        resetTransaction();
        try {
          const result = await submit(state.apiKey, envelope, raw);
          send(`250 2.0.0 Ok: queued as ${result.id ?? "accepted"}`);
        } catch (error) {
          if (error instanceof SmtpDataError) send(`${error.code} ${error.message}`);
          else {
            logger.error?.("smtp submit failed", error instanceof Error ? error.message : error);
            send("451 4.3.0 Temporary failure, try again later");
          }
        }
        return;
      }
      const unstuffed = line.startsWith("..") ? line.slice(1) : line;
      const chunk = Buffer.from(`${unstuffed}\r\n`, "latin1");
      state.dataBytes += chunk.length;
      if (state.dataBytes > maxMessageBytes) {
        state.dataMode = false;
        state.dataChunks = [];
        resetTransaction();
        send(`552 5.3.4 Message exceeds ${maxMessageBytes} byte limit`);
        return;
      }
      state.dataChunks.push(chunk);
    }

    async function handleCommand(rawLine) {
      const line = rawLine.replace(/\r$/, "");
      if (state.dataMode) return handleDataLine(line);

      if (state.authStage) {
        const stage = state.authStage;
        state.authStage = null;
        if (line.trim() === "*") return send("501 5.7.0 Authentication aborted");
        const decoded = Buffer.from(line.trim(), "base64").toString("utf8");
        if (stage.mechanism === "LOGIN" && stage.username === undefined) {
          state.authStage = { mechanism: "LOGIN", username: decoded };
          return send(`334 ${Buffer.from("Password:").toString("base64")}`);
        }
        return attemptAuth(stage.username ?? "", decoded);
      }

      const space = line.indexOf(" ");
      const verb = (space === -1 ? line : line.slice(0, space)).toUpperCase();
      const arg = space === -1 ? "" : line.slice(space + 1).trim();

      switch (verb) {
        case "EHLO":
        case "HELO": {
          const extensions = [`250-${hostname} greets ${arg || "you"}`, `250-SIZE ${maxMessageBytes}`, "250-8BITMIME"];
          if (!state.tls && tlsOptions) extensions.push("250-STARTTLS");
          if (state.tls || allowInsecureAuth) extensions.push("250-AUTH PLAIN LOGIN");
          extensions.push("250 HELP");
          for (const ext of extensions) send(ext);
          return;
        }
        case "STARTTLS": {
          if (state.tls) return send("503 5.5.1 TLS already active");
          if (!tlsOptions) return send("454 4.7.0 TLS not available");
          send("220 2.0.0 Ready to start TLS");
          const plain = socket;
          plain.removeAllListeners("data");
          const secure = new tls.TLSSocket(plain, {
            isServer: true,
            ...tlsOptions,
            minVersion: "TLSv1.2",
          });
          secure.on("secure", () => {
            state.tls = true;
            resetTransaction();
            state.apiKey = null;
            attach(secure);
          });
          secure.on("error", () => plain.destroy());
          return;
        }
        case "AUTH": {
          if (!state.tls && !allowInsecureAuth) {
            return send("538 5.7.11 Encryption required for authentication");
          }
          if (state.apiKey) return send("503 5.5.1 Already authenticated");
          const [mechanismRaw, initial] = arg.split(/\s+/, 2);
          const mechanism = (mechanismRaw ?? "").toUpperCase();
          if (mechanism === "PLAIN") {
            if (initial) {
              const parts = Buffer.from(initial, "base64").toString("utf8").split("\0");
              return attemptAuth(parts[1] ?? "", parts[2] ?? "");
            }
            // PLAIN continuation carries the whole \0user\0pass blob.
            state.authStage = { mechanism: "PLAIN_BLOB" };
            return send("334 ");
          }
          if (mechanism === "LOGIN") {
            if (initial) {
              state.authStage = {
                mechanism: "LOGIN",
                username: Buffer.from(initial, "base64").toString("utf8"),
              };
              return send(`334 ${Buffer.from("Password:").toString("base64")}`);
            }
            state.authStage = { mechanism: "LOGIN" };
            return send(`334 ${Buffer.from("Username:").toString("base64")}`);
          }
          return send("504 5.5.4 Unrecognized authentication type");
        }
        case "MAIL": {
          if (!state.apiKey) return send("530 5.7.0 Authentication required");
          const match = /^FROM:\s*<([^<>]*)>\s*(.*)$/i.exec(arg);
          if (!match) return send("501 5.5.4 Syntax: MAIL FROM: <address>");
          const from = bareAddress(match[1]);
          if (!from) return send("550 5.1.7 Invalid sender address");
          const size = /SIZE=(\d+)/i.exec(match[2] ?? "");
          if (size && Number(size[1]) > maxMessageBytes) {
            return send(`552 5.3.4 Message exceeds ${maxMessageBytes} byte limit`);
          }
          state.mailFrom = from;
          state.recipients = [];
          return send("250 2.1.0 Ok");
        }
        case "RCPT": {
          if (!state.apiKey) return send("530 5.7.0 Authentication required");
          if (!state.mailFrom) return send("503 5.5.1 MAIL FROM required first");
          const match = /^TO:\s*<([^<>]*)>/i.exec(arg);
          const rcpt = match ? bareAddress(match[1]) : null;
          if (!rcpt) return send("550 5.1.3 Invalid recipient address");
          if (state.recipients.length >= maxRecipients) {
            return send(`452 4.5.3 Too many recipients (max ${maxRecipients})`);
          }
          if (!state.recipients.includes(rcpt)) state.recipients.push(rcpt);
          return send("250 2.1.5 Ok");
        }
        case "DATA": {
          if (!state.apiKey) return send("530 5.7.0 Authentication required");
          if (!state.mailFrom || state.recipients.length === 0) {
            return send("503 5.5.1 MAIL FROM and RCPT TO required first");
          }
          state.dataMode = true;
          state.dataChunks = [];
          state.dataBytes = 0;
          return send("354 End data with <CR><LF>.<CR><LF>");
        }
        case "RSET":
          resetTransaction();
          return send("250 2.0.0 Ok");
        case "NOOP":
          return send("250 2.0.0 Ok");
        case "QUIT":
          send("221 2.0.0 Bye");
          socket.end();
          return;
        case "VRFY":
        case "EXPN":
          return send("502 5.5.1 Command not implemented");
        default:
          return send("502 5.5.2 Command not recognized");
      }
    }

    // AUTH PLAIN without an initial response arrives as one base64 blob.
    const handleLine = async (line) => {
      if (state.authStage?.mechanism === "PLAIN_BLOB" && !state.dataMode) {
        state.authStage = null;
        if (line.trim() === "*") return send("501 5.7.0 Authentication aborted");
        const parts = Buffer.from(line.trim(), "base64").toString("utf8").split("\0");
        return attemptAuth(parts[1] ?? "", parts[2] ?? "");
      }
      return handleCommand(line);
    };

    function attach(sock) {
      socket = sock;
      sock.setTimeout(socketTimeoutMs, () => sock.destroy());
      sock.on("data", (chunk) => {
        state.buffer = Buffer.concat([state.buffer, chunk]);
        if (!state.dataMode && state.buffer.length > MAX_LINE * 4 && !state.buffer.includes(0x0a)) {
          send("500 5.5.2 Line too long");
          sock.destroy();
          return;
        }
        let index;
        while ((index = state.buffer.indexOf(0x0a)) !== -1) {
          const line = state.buffer.subarray(0, index).toString("latin1").replace(/\r$/, "");
          state.buffer = state.buffer.subarray(index + 1);
          state.queue.push(line);
        }
        if (!state.busy) {
          state.busy = true;
          (async () => {
            while (state.queue.length) {
              await handleLine(state.queue.shift());
            }
            state.busy = false;
          })().catch(() => sock.destroy());
        }
      });
    }
    attach(socket);
  }

  function listen(server, port, host) {
    return new Promise((resolve, reject) => {
      server.once("error", reject);
      server.listen(port, host, () => resolve(server.address()));
    });
  }

  return {
    /** STARTTLS submission server (port 587 in production). */
    createStartTlsServer() {
      return net.createServer((socket) => handleSocket(socket));
    },
    /** Implicit-TLS submission server (port 465 in production). */
    createImplicitTlsServer() {
      if (!tlsOptions) throw new Error("Implicit TLS requires tlsOptions");
      return tls.createServer({ ...tlsOptions, minVersion: "TLSv1.2" }, (socket) =>
        handleSocket(socket, { implicitTls: true }),
      );
    },
    listen,
  };
}

export async function startFromEnv(env = process.env) {
  const certFile = env.SMTP_TLS_CERT_FILE;
  const keyFile = env.SMTP_TLS_KEY_FILE;
  const allowInsecureAuth = env.SMTP_ALLOW_INSECURE === "1";
  if ((!certFile || !keyFile) && !allowInsecureAuth) {
    throw new Error(
      "SMTP_TLS_CERT_FILE and SMTP_TLS_KEY_FILE are required (or SMTP_ALLOW_INSECURE=1 for local testing only)",
    );
  }
  const apiUrl = env.REPLAY_API_URL || DEFAULT_API_URL;
  const parsed = new URL(apiUrl);
  if (parsed.protocol !== "https:" && parsed.hostname !== "localhost" && parsed.hostname !== "127.0.0.1" && parsed.hostname !== "replay") {
    throw new Error("REPLAY_API_URL must be https (http only for localhost / compose service)");
  }
  const tlsOptions =
    certFile && keyFile
      ? { cert: readFileSync(certFile), key: readFileSync(keyFile) }
      : null;
  const service = createSmtpService({
    hostname: env.SMTP_HOSTNAME || "smtp.replay.email",
    apiUrl,
    tlsOptions,
    allowInsecureAuth,
  });
  const host = env.SMTP_BIND || "0.0.0.0";
  const startTlsPort = Number(env.SMTP_PORT ?? 587);
  const implicitPort = Number(env.SMTP_TLS_PORT ?? 465);
  const servers = [];
  if (startTlsPort > 0) {
    const server = service.createStartTlsServer();
    await service.listen(server, startTlsPort, host);
    servers.push(server);
    console.log(`Replay SMTP STARTTLS listening on ${host}:${startTlsPort}`);
  }
  if (implicitPort > 0 && tlsOptions) {
    const server = service.createImplicitTlsServer();
    await service.listen(server, implicitPort, host);
    servers.push(server);
    console.log(`Replay SMTP implicit TLS listening on ${host}:${implicitPort}`);
  }
  return servers;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  startFromEnv().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
