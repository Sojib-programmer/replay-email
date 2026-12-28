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
export declare class ReplayError extends Error {
    status: number;
    code: string;
    constructor(status: number, code: string, message: string);
}
/** TypeScript client for the Replay email API. */
export declare class Replay {
    private readonly apiKey;
    private readonly baseUrl;
    private readonly fetchFn;
    readonly emails: {
        send: (input: SendEmailInput, options?: SendOptions) => Promise<SendEmailResult>;
        list: (limit?: number) => Promise<EmailSummary[]>;
        get: (id: string) => Promise<EmailSummary>;
    };
    constructor(options: ReplayOptions);
    private request;
    sendEmail(input: SendEmailInput, options?: SendOptions): Promise<SendEmailResult>;
    listEmails(limit?: number): Promise<EmailSummary[]>;
    getEmail(id: string): Promise<EmailSummary>;
}
export default Replay;
