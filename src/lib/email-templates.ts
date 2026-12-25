/** Free copy-paste email templates. Placeholders use {{name}} form.
 * No tracking pixels, no fake claims — replace placeholders, send.
 * Footer rule (Sojib 26 Dec 2026, supersedes 20/21 Dec): Powered by
 * Replay everywhere — every template variant, text and HTML, every
 * plan. There is no paid removal. Sends through Replay get the same
 * footer centrally in acceptEmail (idempotent, never doubled). */
import { POWERED_BY_HTML, poweredByText } from "./powered-by";
export interface EmailTemplate {
  id: string;
  name: string;
  use: string;
  subject: string;
  text: string;
  /** Minimal design (footer included). */
  html: string;
  /** Enterprise design (footer included). */
  htmlEnterprise: string;
  /** Minimal design, legacy paid field — footer included like every
   * variant since 26 Dec 2026; kept for existing importers. */
  htmlPaid: string;
}

/** Back-compat alias; the one footer for all sends and templates. */
export const FREE_TEMPLATE_FOOTER = POWERED_BY_HTML;
// Second arg is the retired paid-removal flag: accepted, ignored —
// the footer is unconditional since 26 Dec 2026.
const shell = (inner: string, _legacyFooterFlag?: boolean) =>
  `<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:32px 24px;color:#111">\n${inner}\n<p style="color:#666;font-size:13px;margin-top:32px">Sent by {{product}} · {{company_address}}</p>${FREE_TEMPLATE_FOOTER}\n</div>`;
const shellEnterprise = (inner: string) =>
  `<div style="font-family:Georgia,serif;max-width:600px;margin:0 auto;background:#0b0b12;color:#f4f4f5;padding:40px 36px;border-radius:16px">\n<p style="letter-spacing:2px;font-size:12px;color:#a5b4fc">{{PRODUCT}}</p>\n${inner}\n<hr style="border:0;border-top:1px solid #27272a;margin:32px 0 16px"><p style="color:#a1a1aa;font-size:13px">{{company_address}}</p>${FREE_TEMPLATE_FOOTER}\n</div>`;
const btn = (label: string) =>
  `<p><a href="{{action_url}}" style="display:inline-block;background:#4f46e5;color:#fff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:bold">${label}</a></p>`;

const RAW_TEMPLATES: EmailTemplate[] = [
  {
    id: "otp",
    name: "OTP / verification code",
    use: "Sign-in and sign-up codes. Keep it short — speed and clarity beat design.",
    subject: "{{code}} is your {{product}} code",
    text: "Your {{product}} verification code is {{code}}.\nIt expires in {{minutes}} minutes. If you did not request it, ignore this email.",
    html: shell(`<h1 style="font-size:22px">Your code: {{code}}</h1><p>It expires in {{minutes}} minutes. If you did not request it, ignore this email.</p>`),
    htmlEnterprise: shellEnterprise(`<h1 style="font-size:22px">Your code: {{code}}</h1><p>It expires in {{minutes}} minutes. If you did not request it, ignore this email.</p>`),
    htmlPaid: shell(`<h1 style="font-size:22px">Your code: {{code}}</h1><p>It expires in {{minutes}} minutes. If you did not request it, ignore this email.</p>`, false),
  },
  {
    id: "welcome",
    name: "Welcome email",
    use: "First email after sign-up. One next step, not five.",
    subject: "Welcome to {{product}}, {{name}}",
    text: "Hi {{name}}, welcome to {{product}}.\nStart here: {{action_url}}\nQuestions? Just reply to this email.",
    html: shell(`<h1 style="font-size:22px">Welcome, {{name}}</h1><p>Your {{product}} account is ready. Here is the one step that matters first:</p>${btn("Get started")}<p>Questions? Just reply.</p>`),
    htmlEnterprise: shellEnterprise(`<h1 style="font-size:22px">Welcome, {{name}}</h1><p>Your {{product}} account is ready. Here is the one step that matters first:</p>${btn("Get started")}<p>Questions? Just reply.</p>`),
    htmlPaid: shell(`<h1 style="font-size:22px">Welcome, {{name}}</h1><p>Your {{product}} account is ready. Here is the one step that matters first:</p>${btn("Get started")}<p>Questions? Just reply.</p>`, false),
  },
  {
    id: "password-reset",
    name: "Password reset",
    use: "Reset links. Always state expiry and the ignore-if-not-you line.",
    subject: "Reset your {{product}} password",
    text: "Reset your {{product}} password: {{action_url}}\nLink expires in {{minutes}} minutes. If you did not request this, ignore it — your password stays unchanged.",
    html: shell(`<h1 style="font-size:22px">Reset your password</h1>${btn("Reset password")}<p>Link expires in {{minutes}} minutes. Did not request this? Ignore it — nothing changes.</p>`),
    htmlEnterprise: shellEnterprise(`<h1 style="font-size:22px">Reset your password</h1>${btn("Reset password")}<p>Link expires in {{minutes}} minutes. Did not request this? Ignore it — nothing changes.</p>`),
    htmlPaid: shell(`<h1 style="font-size:22px">Reset your password</h1>${btn("Reset password")}<p>Link expires in {{minutes}} minutes. Did not request this? Ignore it — nothing changes.</p>`, false),
  },
  {
    id: "invoice",
    name: "Invoice / payment receipt",
    use: "Billing mail people search for later. Amount and number in the subject.",
    subject: "Invoice {{invoice_number}} from {{product}} — {{amount}}",
    text: "Hi {{name}}, invoice {{invoice_number}} for {{amount}} is ready.\nView or download: {{action_url}}\nDue: {{due_date}}.",
    html: shell(`<h1 style="font-size:22px">Invoice {{invoice_number}}</h1><p>Amount: <strong>{{amount}}</strong> · Due {{due_date}}</p>${btn("View invoice")}`),
    htmlEnterprise: shellEnterprise(`<h1 style="font-size:22px">Invoice {{invoice_number}}</h1><p>Amount: <strong>{{amount}}</strong> · Due {{due_date}}</p>${btn("View invoice")}`),
    htmlPaid: shell(`<h1 style="font-size:22px">Invoice {{invoice_number}}</h1><p>Amount: <strong>{{amount}}</strong> · Due {{due_date}}</p>${btn("View invoice")}`, false),
  },
  {
    id: "order",
    name: "Order confirmation",
    use: "Commerce confirmation with the details buyers check twice.",
    subject: "Order {{order_number}} confirmed — {{product}}",
    text: "Thanks {{name}}, order {{order_number}} is confirmed.\nTotal: {{amount}}\nTrack it: {{action_url}}",
    html: shell(`<h1 style="font-size:22px">Order {{order_number}} confirmed</h1><p>Total: <strong>{{amount}}</strong></p>${btn("Track your order")}`),
    htmlEnterprise: shellEnterprise(`<h1 style="font-size:22px">Order {{order_number}} confirmed</h1><p>Total: <strong>{{amount}}</strong></p>${btn("Track your order")}`),
    htmlPaid: shell(`<h1 style="font-size:22px">Order {{order_number}} confirmed</h1><p>Total: <strong>{{amount}}</strong></p>${btn("Track your order")}`, false),
  },
  {
    id: "alert",
    name: "Alert / notification",
    use: "Something needs attention. Say what, since when, and the fix link.",
    subject: "Action needed: {{alert_title}}",
    text: "{{alert_title}}\n{{alert_detail}}\nFix it here: {{action_url}}",
    html: shell(`<h1 style="font-size:22px">{{alert_title}}</h1><p>{{alert_detail}}</p>${btn("Review now")}`),
    htmlEnterprise: shellEnterprise(`<h1 style="font-size:22px">{{alert_title}}</h1><p>{{alert_detail}}</p>${btn("Review now")}`),
    htmlPaid: shell(`<h1 style="font-size:22px">{{alert_title}}</h1><p>{{alert_detail}}</p>${btn("Review now")}`, false),
  },
  {
    id: "newsletter",
    name: "Newsletter",
    use: "One idea per send, honest subject, working unsubscribe.",
    subject: "{{headline}}",
    text: "{{headline}}\n\n{{body}}\n\nRead more: {{action_url}}\nUnsubscribe: {{unsubscribe_url}}",
    html: shell(`<h1 style="font-size:24px">{{headline}}</h1><p>{{body}}</p>${btn("Read more")}<p style="color:#666;font-size:13px"><a href="{{unsubscribe_url}}">Unsubscribe</a></p>`),
    htmlEnterprise: shellEnterprise(`<h1 style="font-size:24px">{{headline}}</h1><p>{{body}}</p>${btn("Read more")}<p style="color:#666;font-size:13px"><a href="{{unsubscribe_url}}">Unsubscribe</a></p>`),
    htmlPaid: shell(`<h1 style="font-size:24px">{{headline}}</h1><p>{{body}}</p>${btn("Read more")}<p style="color:#666;font-size:13px"><a href="{{unsubscribe_url}}">Unsubscribe</a></p>`, false),
  },
];

/** Every copy carries the footer: text too, htmlPaid identical to html. */
export const EMAIL_TEMPLATES: EmailTemplate[] = RAW_TEMPLATES.map((t) => ({
  ...t,
  text: poweredByText(t.text),
  htmlPaid: t.html,
}));
