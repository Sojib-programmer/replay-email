export class ReplayError extends Error {
    status;
    code;
    constructor(status, code, message) {
        super(message);
        this.name = "ReplayError";
        this.status = status;
        this.code = code;
    }
}
/** TypeScript client for the Replay email API. */
export class Replay {
    apiKey;
    baseUrl;
    fetchFn;
    emails;
    constructor(options) {
        if (!options.apiKey)
            throw new Error("Replay: apiKey is required");
        this.apiKey = options.apiKey;
        this.baseUrl = (options.baseUrl ?? "https://replay.email").replace(/\/$/, "");
        this.fetchFn = options.fetch ?? fetch;
        this.emails = {
            send: (input, options) => this.sendEmail(input, options),
            list: (limit) => this.listEmails(limit),
            get: (id) => this.getEmail(id),
        };
    }
    async request(path, init) {
        const response = await this.fetchFn(`${this.baseUrl}${path}`, {
            ...init,
            headers: {
                authorization: `Bearer ${this.apiKey}`,
                "content-type": "application/json",
                ...(init?.headers ?? {}),
            },
        });
        const body = (await response.json().catch(() => ({})));
        if (!response.ok) {
            throw new ReplayError(response.status, body.name ?? "error", body.message ?? `Replay API error (${response.status})`);
        }
        return body;
    }
    sendEmail(input, options) {
        return this.request("/api/public/emails", {
            method: "POST",
            ...(options?.idempotencyKey
                ? { headers: { "idempotency-key": options.idempotencyKey } }
                : {}),
            body: JSON.stringify(input),
        });
    }
    async listEmails(limit = 20) {
        const body = await this.request(`/api/public/emails?limit=${encodeURIComponent(String(limit))}`);
        return body.emails;
    }
    getEmail(id) {
        return this.request(`/api/public/emails/${encodeURIComponent(id)}`);
    }
}
export default Replay;
