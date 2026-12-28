export type SendEmailInput = {
  from: string;
  to: string | string[];
  cc?: string[];
  bcc?: string[];
  reply_to?: string;
  subject: string;
  html?: string;
  text?: string;
};

export type SendEmailResult = {
  id: string;
  status: "queued" | "sent" | "failed";
  deduplicated?: boolean;
};

export type SendOptions = {
  /** Safe retries: a repeat with the same key within 24h returns the original. */
  idempotencyKey?: string;
};

export type EmailSummary = {
  id: string;
  from: string;
  to: string[];
  subject: string;
  status: string;
  created_at: string;
};

export type ReplayOptions = {
  apiKey: string;
  /** Defaults to https://replay.email — set this for a self-hosted Replay. */
  baseUrl?: string;
  fetch?: typeof fetch;
};

export class ReplayError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ReplayError";
    this.status = status;
    this.code = code;
  }
}

/** TypeScript client for the Replay email API. */
export class Replay {
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly fetchFn: typeof fetch;

  readonly emails: {
    send: (input: SendEmailInput, options?: SendOptions) => Promise<SendEmailResult>;
    list: (limit?: number) => Promise<EmailSummary[]>;
    get: (id: string) => Promise<EmailSummary>;
  };

  constructor(options: ReplayOptions) {
    if (!options.apiKey) throw new Error("Replay: apiKey is required");
    this.apiKey = options.apiKey;
    this.baseUrl = (options.baseUrl ?? "https://replay.email").replace(/\/$/, "");
    this.fetchFn = options.fetch ?? fetch;
    this.emails = {
      send: (input, options) => this.sendEmail(input, options),
      list: (limit) => this.listEmails(limit),
      get: (id) => this.getEmail(id),
    };
  }

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const response = await this.fetchFn(`${this.baseUrl}${path}`, {
      ...init,
      headers: {
        authorization: `Bearer ${this.apiKey}`,
        "content-type": "application/json",
        ...(init?.headers ?? {}),
      },
    });
    const body = (await response.json().catch(() => ({}))) as {
      name?: string;
      message?: string;
    };
    if (!response.ok) {
      throw new ReplayError(
        response.status,
        body.name ?? "error",
        body.message ?? `Replay API error (${response.status})`,
      );
    }
    return body as T;
  }

  sendEmail(input: SendEmailInput, options?: SendOptions): Promise<SendEmailResult> {
    return this.request<SendEmailResult>("/api/public/emails", {
      method: "POST",
      ...(options?.idempotencyKey
        ? { headers: { "idempotency-key": options.idempotencyKey } }
        : {}),
      body: JSON.stringify(input),
    });
  }

  async listEmails(limit = 20): Promise<EmailSummary[]> {
    const body = await this.request<{ emails: EmailSummary[] }>(
      `/api/public/emails?limit=${encodeURIComponent(String(limit))}`,
    );
    return body.emails;
  }

  getEmail(id: string): Promise<EmailSummary> {
    return this.request<EmailSummary>(`/api/public/emails/${encodeURIComponent(id)}`);
  }
}

export default Replay;
