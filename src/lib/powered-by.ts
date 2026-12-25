/**
 * Powered-by rule (Sojib, 26 Dec 2026 — supersedes the 20 Dec no-footer
 * rule and the 21 Dec free-template-only exception): EVERY email sent
 * through Replay carries a small "Powered by Replay" footer, on every
 * plan, from every surface (API, MCP, Compose, Mailbox, test sends).
 * Replay sites carry the same footer. There is no paid removal.
 *
 * Applied centrally in acceptEmail so no caller can forget it, and
 * idempotently so retries and already-branded templates never double it.
 */

export const POWERED_BY_URL = "https://replay.email";

export const POWERED_BY_HTML = `<p style="text-align:center;color:#888;font-size:12px;margin-top:24px;font-family:Arial,sans-serif"><a href="${POWERED_BY_URL}" style="color:#888;text-decoration:none">Powered by Replay</a></p>`;

export const POWERED_BY_TEXT = `Powered by Replay\n${POWERED_BY_URL}`;

const hasFooter = (body: string) => /powered by\s*(<[^>]+>\s*)?replay/i.test(body);

/** Append the footer to an HTML body, inside </body> when present. */
export function poweredByHtml(html: string): string {
  if (!html || hasFooter(html)) return html;
  const close = /<\/body\s*>/i.exec(html);
  if (close) return html.slice(0, close.index) + POWERED_BY_HTML + html.slice(close.index);
  return `${html}\n${POWERED_BY_HTML}`;
}

/** Append the footer to a plain-text body. */
export function poweredByText(text: string): string {
  if (!text || hasFooter(text)) return text;
  return `${text.replace(/\s+$/, "")}\n\n—\n${POWERED_BY_TEXT}`;
}

/**
 * Return a copy of the send input with the footer on whichever body
 * parts exist. A missing part stays missing — an HTML-only send does
 * not gain a footer-only text part, and vice versa.
 */
export function withPoweredByFooter<T extends { html?: string | undefined; text?: string | undefined }>(
  input: T,
): T {
  return {
    ...input,
    ...(input.html ? { html: poweredByHtml(input.html) } : {}),
    ...(input.text ? { text: poweredByText(input.text) } : {}),
  };
}
