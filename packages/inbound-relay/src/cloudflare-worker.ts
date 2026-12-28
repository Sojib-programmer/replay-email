import { deliverPayload, parseRawMail } from "./parse";

/** Cloudflare Email Worker relay. Attach to an Email Routing rule
 * (specific address or catch-all) on a zone we run. Parses the raw
 * message and POSTs it, Ed25519-signed, to the Replay ingest.
 * 5xx from ingest = reject with a temporary error so the sender
 * retries; 4xx (unknown domain / over limit) = accept-and-drop is
 * wrong for unknown domains, so reject permanently with the reason. */
type Env = { REPLAY_INBOUND_URL?: string; REPLAY_INBOUND_PRIVATE_KEY: string };
type EmailMessage = {
  from: string;
  to: string;
  headers: Headers;
  raw: ReadableStream;
  rawSize: number;
  setReject: (reason: string) => void;
};

export default {
  async email(message: EmailMessage, env: Env): Promise<void> {
    if (message.rawSize > 10_000_000) {
      message.setReject("Message too large");
      return;
    }
    const raw = await new Response(message.raw).arrayBuffer();
    const payload = await parseRawMail(raw, message.to, (n) => message.headers.get(n));
    // Cloudflare adds authentication-results; a DMARC fail with no
    // alignment is treated as spam-folder, never silently inbox.
    if (payload.authVerdicts?.dmarc === "fail" && payload.authVerdicts?.spf !== "pass")
      payload.spamVerdict = "FAIL";
    let result: { status: number; body: string };
    try {
      result = await deliverPayload(payload, env);
    } catch {
      message.setReject("Temporary failure, please retry");
      return;
    }
    if (result.status >= 500) message.setReject("Temporary failure, please retry");
    else if (result.status === 404) message.setReject("No mailbox for this address");
    else if (result.status === 403) message.setReject("Mailbox limit reached");
    else if (result.status >= 400) message.setReject("Message could not be accepted");
  },
};
