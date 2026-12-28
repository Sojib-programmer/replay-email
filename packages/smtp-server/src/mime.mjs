// Minimal, dependency-free MIME reader for SMTP submission.
//
// Scope is deliberate: Replay's send API accepts from/to/cc/bcc/reply_to,
// subject, text and html — no attachments, no custom headers. Anything the
// API cannot carry is rejected with a clear SMTP error instead of being
// silently dropped, so a sender never believes an attachment was delivered.

export class SmtpDataError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

const ADDRESS = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

export function bareAddress(value) {
  if (!value) return null;
  const bracketed = /<([^<>]+)>\s*$/.exec(String(value).trim());
  const address = (bracketed?.[1] ?? String(value)).trim().toLowerCase();
  return ADDRESS.test(address) ? address : null;
}

/** Split an address header into bare addresses (display names dropped). */
export function addressList(value) {
  if (!value) return [];
  const parts = [];
  let current = "";
  let inQuotes = false;
  let angleDepth = 0;
  for (const ch of String(value)) {
    if (ch === '"') inQuotes = !inQuotes;
    if (!inQuotes && ch === "<") angleDepth += 1;
    if (!inQuotes && ch === ">") angleDepth = Math.max(0, angleDepth - 1);
    if (ch === "," && !inQuotes && angleDepth === 0) {
      parts.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  if (current.trim()) parts.push(current);
  return parts.map(bareAddress).filter(Boolean);
}

function decodeBytes(bytes, charset) {
  try {
    return new TextDecoder(charset || "utf-8").decode(bytes);
  } catch {
    return new TextDecoder("utf-8").decode(bytes);
  }
}

/** RFC 2047 encoded-words (=?utf-8?B?...?= / =?utf-8?Q?...?=). */
export function decodeHeader(value) {
  if (!value) return "";
  return String(value)
    .replace(/=\?([^?]+)\?([bqBQ])\?([^?]*)\?=/g, (_m, charset, encoding, text) => {
      try {
        const bytes =
          encoding.toLowerCase() === "b"
            ? Buffer.from(text, "base64")
            : Buffer.from(text.replace(/_/g, " ").replace(/=([0-9A-Fa-f]{2})/g, (_h, hex) =>
                String.fromCharCode(parseInt(hex, 16)),
              ), "latin1");
        return decodeBytes(bytes, charset);
      } catch {
        return text;
      }
    })
    .replace(/\s+/g, " ")
    .trim();
}

function splitHeadBody(raw) {
  const text = Buffer.isBuffer(raw) ? raw.toString("latin1") : String(raw);
  const match = /\r\n\r\n|\n\n|\r\r/.exec(text);
  if (!match) return { head: text, body: "" };
  return { head: text.slice(0, match.index), body: text.slice(match.index + match[0].length) };
}

function parseHeaders(head) {
  const headers = new Map();
  let lastName = null;
  for (const line of head.split(/\r\n|\n|\r/)) {
    if (/^[ \t]/.test(line) && lastName) {
      const list = headers.get(lastName);
      list[list.length - 1] += ` ${line.trim()}`;
      continue;
    }
    const colon = line.indexOf(":");
    if (colon <= 0) continue;
    lastName = line.slice(0, colon).trim().toLowerCase();
    const value = line.slice(colon + 1).trim();
    if (!headers.has(lastName)) headers.set(lastName, []);
    headers.get(lastName).push(value);
  }
  return headers;
}

function headerParams(value) {
  const params = {};
  if (!value) return params;
  for (const part of String(value).split(";").slice(1)) {
    const eq = part.indexOf("=");
    if (eq <= 0) continue;
    const name = part.slice(0, eq).trim().toLowerCase();
    let val = part.slice(eq + 1).trim();
    if (val.startsWith('"') && val.endsWith('"')) val = val.slice(1, -1);
    params[name] = val;
  }
  return params;
}

function decodeBody(body, encoding, charset) {
  const enc = (encoding || "7bit").trim().toLowerCase();
  if (enc === "base64") {
    return decodeBytes(Buffer.from(body.replace(/\s+/g, ""), "base64"), charset);
  }
  if (enc === "quoted-printable") {
    const bytes = [];
    const clean = body.replace(/=\r?\n/g, "");
    for (let i = 0; i < clean.length; i += 1) {
      if (clean[i] === "=" && /^[0-9A-Fa-f]{2}$/.test(clean.slice(i + 1, i + 3))) {
        bytes.push(parseInt(clean.slice(i + 1, i + 3), 16));
        i += 2;
      } else {
        bytes.push(clean.charCodeAt(i) & 0xff);
      }
    }
    return decodeBytes(Buffer.from(bytes), charset);
  }
  // 7bit / 8bit / binary: body was read as latin1 so bytes round-trip.
  return decodeBytes(Buffer.from(body, "latin1"), charset);
}

function collectParts(headers, body, out) {
  const contentType = (headers.get("content-type")?.[0] ?? "text/plain").split(";")[0].trim().toLowerCase();
  const params = headerParams(headers.get("content-type")?.[0]);
  const disposition = (headers.get("content-disposition")?.[0] ?? "").split(";")[0].trim().toLowerCase();

  if (disposition === "attachment") {
    throw new SmtpDataError(552, "Attachments are not supported by Replay SMTP yet; send text or HTML only");
  }
  if (contentType.startsWith("multipart/")) {
    const boundary = params.boundary;
    if (!boundary) throw new SmtpDataError(554, "Malformed multipart message: missing boundary");
    const segments = body.split(`--${boundary}`);
    for (const segment of segments.slice(1)) {
      if (segment.startsWith("--")) break;
      const part = segment.replace(/^\r\n|^\n/, "").replace(/\r\n$|\n$/, "");
      const { head, body: partBody } = splitHeadBody(part);
      collectParts(parseHeaders(head), partBody, out);
    }
    return;
  }
  if (contentType !== "text/plain" && contentType !== "text/html") {
    throw new SmtpDataError(
      552,
      `Unsupported content type ${contentType}; Replay SMTP accepts text/plain and text/html only`,
    );
  }
  const decoded = decodeBody(body, headers.get("content-transfer-encoding")?.[0], params.charset);
  if (contentType === "text/plain" && out.text === undefined) out.text = decoded;
  if (contentType === "text/html" && out.html === undefined) out.html = decoded;
}

/**
 * Parse a raw DATA payload into the Replay send-API shape (minus envelope
 * recipients, which the SMTP layer owns).
 */
export function parseMessage(raw) {
  const { head, body } = splitHeadBody(raw);
  const headers = parseHeaders(head);

  const fromRaw = decodeHeader(headers.get("from")?.[0] ?? "");
  const from = bareAddress(fromRaw);
  const subject = decodeHeader(headers.get("subject")?.[0] ?? "") || "(no subject)";
  const replyTo = bareAddress(decodeHeader(headers.get("reply-to")?.[0] ?? ""));
  const messageId = (headers.get("message-id")?.[0] ?? "").trim().replace(/^<|>$/g, "") || null;
  const toHeader = addressList(decodeHeader(headers.get("to")?.[0] ?? ""));
  const ccHeader = addressList(decodeHeader(headers.get("cc")?.[0] ?? ""));

  const out = {};
  collectParts(headers, body, out);
  const text = out.text?.replace(/\r\n/g, "\n").trimEnd();
  const html = out.html?.trim();
  if (!text && !html) {
    throw new SmtpDataError(554, "Message has no text or HTML body");
  }
  return {
    // Keep the display name when present; the API accepts "Name <a@b>".
    from: fromRaw && from ? fromRaw : from,
    fromAddress: from,
    subject: subject.slice(0, 998),
    ...(text ? { text } : {}),
    ...(html ? { html } : {}),
    ...(replyTo ? { reply_to: replyTo } : {}),
    messageId,
    toHeader,
    ccHeader,
  };
}
