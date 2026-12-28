import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import http from "node:http";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import tls from "node:tls";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

// Zero-dependency .mjs package; types are intentionally loose here.
// @ts-expect-error untyped package module
import { createSmtpService } from "../../packages/smtp-server/src/server.mjs";
// @ts-expect-error untyped package module
import { parseMessage } from "../../packages/smtp-server/src/mime.mjs";

const API_KEY = "rp_testkey1234567890";

type MockCall = { method: string; auth: string | undefined; idempotency: string | undefined; body: unknown };

function startMockApi() {
  const calls: MockCall[] = [];
  const server = http.createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on("data", (c) => chunks.push(c as Buffer));
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8");
      calls.push({
        method: req.method ?? "",
        auth: req.headers.authorization,
        idempotency: req.headers["idempotency-key"] as string | undefined,
        body: raw ? JSON.parse(raw) : null,
      });
      res.setHeader("content-type", "application/json");
      if (req.headers.authorization !== `Bearer ${API_KEY}`) {
        res.statusCode = 401;
        res.end(JSON.stringify({ name: "unauthorized", message: "Missing or invalid API key" }));
        return;
      }
      if (req.method === "GET") {
        res.end(JSON.stringify({ emails: [] }));
        return;
      }
      res.end(JSON.stringify({ id: "email-123", status: "sent" }));
    });
  });
  return new Promise<{ server: http.Server; url: string; calls: MockCall[] }>((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const address = server.address() as net.AddressInfo;
      resolve({ server, url: `http://127.0.0.1:${address.port}/api/public/emails`, calls });
    });
  });
}

class SmtpClient {
  private buffer = "";
  private waiters: Array<(line: string) => void> = [];
  private lines: string[] = [];

  constructor(private socket: net.Socket | tls.TLSSocket) {
    this.attach(socket);
  }

  private attach(socket: net.Socket | tls.TLSSocket) {
    socket.setEncoding("utf8");
    socket.on("data", (chunk: string) => {
      this.buffer += chunk;
      let index;
      while ((index = this.buffer.indexOf("\n")) !== -1) {
        const line = this.buffer.slice(0, index).replace(/\r$/, "");
        this.buffer = this.buffer.slice(index + 1);
        const waiter = this.waiters.shift();
        if (waiter) waiter(line);
        else this.lines.push(line);
      }
    });
  }

  readLine(): Promise<string> {
    const line = this.lines.shift();
    if (line !== undefined) return Promise.resolve(line);
    return new Promise((resolve) => this.waiters.push(resolve));
  }

  /** Read a (possibly multiline) SMTP reply; returns the final line. */
  async reply(): Promise<string> {
    let line = await this.readLine();
    while (/^\d{3}-/.test(line)) line = await this.readLine();
    return line;
  }

  async command(cmd: string): Promise<string> {
    this.socket.write(`${cmd}\r\n`);
    return this.reply();
  }

  async startTls(): Promise<void> {
    const plain = this.socket as net.Socket;
    plain.removeAllListeners("data");
    const secure = tls.connect({ socket: plain, rejectUnauthorized: false, servername: "localhost" });
    await new Promise<void>((resolve, reject) => {
      secure.once("secureConnect", resolve);
      secure.once("error", reject);
    });
    this.socket = secure;
    this.buffer = "";
    this.lines = [];
    this.attach(secure);
  }

  close() {
    this.socket.destroy();
  }
}

function connect(port: number): Promise<SmtpClient> {
  return new Promise((resolve, reject) => {
    const socket = net.connect(port, "127.0.0.1", () => resolve(new SmtpClient(socket)));
    socket.once("error", reject);
  });
}

describe("SMTP MIME parser", () => {
  it("parses multipart alternative with encoded subject", () => {
    const raw = [
      "From: Replay Test <hello@tx.example.com>",
      "To: user@example.org",
      "Cc: copy@example.org",
      "Subject: =?utf-8?B?SGVsbG8g4pyT?=",
      "Message-ID: <abc@example.com>",
      'Content-Type: multipart/alternative; boundary="b1"',
      "",
      "--b1",
      "Content-Type: text/plain; charset=utf-8",
      "",
      "Plain body",
      "--b1",
      "Content-Type: text/html; charset=utf-8",
      "Content-Transfer-Encoding: base64",
      "",
      Buffer.from("<p>HTML body</p>").toString("base64"),
      "--b1--",
      "",
    ].join("\r\n");
    const parsed = parseMessage(raw);
    expect(parsed.fromAddress).toBe("hello@tx.example.com");
    expect(parsed.subject).toBe("Hello ✓");
    expect(parsed.text).toContain("Plain body");
    expect(parsed.html).toContain("<p>HTML body</p>");
    expect(parsed.ccHeader).toEqual(["copy@example.org"]);
    expect(parsed.messageId).toBe("abc@example.com");
  });

  it("rejects attachments instead of dropping them", () => {
    const raw = [
      "From: hello@tx.example.com",
      "Subject: file",
      'Content-Type: multipart/mixed; boundary="b1"',
      "",
      "--b1",
      "Content-Type: text/plain",
      "",
      "see attached",
      "--b1",
      "Content-Type: application/pdf",
      'Content-Disposition: attachment; filename="a.pdf"',
      "",
      "JVBERi0=",
      "--b1--",
    ].join("\r\n");
    expect(() => parseMessage(raw)).toThrow(/Attachments are not supported/);
  });
});

describe("SMTP submission server", () => {
  let mock: Awaited<ReturnType<typeof startMockApi>>;
  let server: net.Server;
  let port: number;

  beforeAll(async () => {
    mock = await startMockApi();
    const dir = mkdtempSync(path.join(os.tmpdir(), "replay-smtp-test-"));
    execFileSync("openssl", [
      "req", "-x509", "-newkey", "rsa:2048", "-nodes",
      "-keyout", path.join(dir, "key.pem"),
      "-out", path.join(dir, "cert.pem"),
      "-days", "1", "-subj", "/CN=localhost",
    ], { stdio: "ignore" });
    const service = createSmtpService({
      hostname: "smtp.example.com",
      apiUrl: mock.url,
      tlsOptions: {
        key: readFileSync(path.join(dir, "key.pem")),
        cert: readFileSync(path.join(dir, "cert.pem")),
      },
      logger: { error: () => undefined },
    });
    server = service.createStartTlsServer();
    const address = await service.listen(server, 0, "127.0.0.1");
    port = address.port;
  });

  afterAll(async () => {
    server.close();
    mock.server.close();
  });

  it("refuses AUTH and MAIL before TLS/authentication (no open relay)", async () => {
    const client = await connect(port);
    expect(await client.reply()).toMatch(/^220 /);
    expect(await client.command("EHLO tester")).toMatch(/^250 /);
    const plain = Buffer.from(`\0replay\0${API_KEY}`).toString("base64");
    expect(await client.command(`AUTH PLAIN ${plain}`)).toMatch(/^538 /);
    expect(await client.command("MAIL FROM: <hello@tx.example.com>")).toMatch(/^530 /);
    client.close();
  });

  it("rejects a wrong API key after STARTTLS", async () => {
    const client = await connect(port);
    await client.reply();
    await client.command("EHLO tester");
    expect(await client.command("STARTTLS")).toMatch(/^220 /);
    await client.startTls();
    await client.command("EHLO tester");
    const plain = Buffer.from("\0replay\0rp_wrongkey123456").toString("base64");
    expect(await client.command(`AUTH PLAIN ${plain}`)).toMatch(/^535 /);
    client.close();
  });

  it("accepts an authenticated message and forwards it to the Replay API", async () => {
    const client = await connect(port);
    await client.reply();
    await client.command("EHLO tester");
    await client.command("STARTTLS");
    await client.startTls();
    const ehlo = await client.command("EHLO tester");
    expect(ehlo).toMatch(/^250 /);
    const plain = Buffer.from(`\0replay\0${API_KEY}`).toString("base64");
    expect(await client.command(`AUTH PLAIN ${plain}`)).toMatch(/^235 /);
    expect(await client.command("MAIL FROM: <hello@tx.example.com>")).toMatch(/^250 /);
    expect(await client.command("RCPT TO: <user@example.org>")).toMatch(/^250 /);
    expect(await client.command("RCPT TO: <hidden@example.org>")).toMatch(/^250 /);
    expect(await client.command("DATA")).toMatch(/^354 /);
    const message = [
      "From: Hello <hello@tx.example.com>",
      "To: user@example.org",
      "Subject: SMTP proof",
      "Message-ID: <proof-1@tx.example.com>",
      "Content-Type: text/plain; charset=utf-8",
      "",
      "Sent through SMTP.",
      ".",
    ].join("\r\n");
    expect(await client.command(message)).toMatch(/^250 .*queued as email-123/);
    expect(await client.command("QUIT")).toMatch(/^221 /);
    client.close();

    const post = mock.calls.find((c) => c.method === "POST");
    expect(post?.auth).toBe(`Bearer ${API_KEY}`);
    expect(post?.idempotency).toMatch(/^smtp-/);
    expect(post?.body).toMatchObject({
      from: "Hello <hello@tx.example.com>",
      to: ["user@example.org"],
      bcc: ["hidden@example.org"],
      subject: "SMTP proof",
      text: "Sent through SMTP.",
    });
  });
});
