import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import {
  addDomainFor,
  createApiKeyFor,
  createWebhookFor,
  domainSetupFor,
  rotateWebhookSecretFor,
  sendComposeEmailFor,
  sendTestEmailFor,
  verifyDomainFor,
} from "./dashboard.server";
import {
  composeEmailSchema,
  domainNameSchema,
  webhookEventsSchema,
  webhookUrlSchema,
} from "./email-api";
import { draftSchema, mailboxSendSchema } from "./mailbox";
import { paymentRequestSchema } from "./payment";
import { couponCodeSchema } from "./plan";

export const createApiKey = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ name: z.string().trim().min(1).max(60) }).parse(d))
  .handler(async ({ data, context }) => createApiKeyFor(context.userId, data.name));

export const addDomain = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ name: domainNameSchema }).parse(d))
  .handler(async ({ data, context }) => addDomainFor(context.userId, data.name));

export const verifyDomain = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => verifyDomainFor(context.userId, data.id));

/** SES auto-setup check/poll: provisions idempotently when automation is
 *  on and returns exact DNS records + ownership/DKIM/MAIL FROM state. */
export const domainSetup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => domainSetupFor(context.userId, data.id));

/** Which delivery engine is configured: SES first, then Postal (env names only). */
export const deliveryStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    const [{ isSesConfigured }, { isPostalConfigured }] = await Promise.all([
      import("./ses.server"),
      import("./postal.server"),
    ]);
    if (isSesConfigured()) return { configured: true, engine: "ses" as const };
    if (isPostalConfigured()) return { configured: true, engine: "postal" as const };
    return { configured: false, engine: "none" as const };
  });

/** Send one test email to the signed-in user's own address. */
export const sendTestEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ domainId: z.string().uuid().optional() }).parse(d ?? {}))
  .handler(async ({ data, context }) =>
    sendTestEmailFor(context.userId, context.claims.email as string | undefined, data.domainId),
  );

/** Compose and send from the dashboard (verified domain, to/subject/text). */
export const sendComposeEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => composeEmailSchema.parse(d))
  .handler(async ({ data, context }) => sendComposeEmailFor(context.userId, data));

export const createWebhook = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ url: webhookUrlSchema, events: webhookEventsSchema.optional() }).parse(d),
  )
  .handler(async ({ data, context }) => createWebhookFor(context.userId, data.url, data.events));

/** Rotate a webhook signing secret; new secret shown once, old dies now. */
export const rotateWebhookSecret = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => rotateWebhookSecretFor(context.userId, data.id));

/** Current plan state for the signed-in account (trial when no paid row). */
export const getPlanStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { getAccountPlan } = await import("./plan.server");
    const { isPaidActive, PLANS } = await import("./plan");
    const plan = await getAccountPlan(context.userId);
    return {
      plan: plan?.plan ?? ("trial" as const),
      label: PLANS[plan?.plan ?? "trial"].label,
      paidActive: isPaidActive(plan),
      currentPeriodEnd: plan?.currentPeriodEnd ?? null,
    };
  });

/** Redeem a coupon (e.g. 100% free activation). One per account/domain. */
export const redeemCoupon = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ code: couponCodeSchema }).parse(d))
  .handler(async ({ data, context }) => {
    const { redeemCouponFor } = await import("./plan.server");
    return redeemCouponFor(context.userId, data.code);
  });

/** Start a Whop/Contra/EPS upgrade. Returns hosted link if configured,
 *  else honest invoice-request state. Never charges on Replay. */
export const createPaymentRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => paymentRequestSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { createPaymentRequestFor } = await import("./payment.server");
    return createPaymentRequestFor(context.userId, data.plan, data.rail);
  });

export const recordPaymentProof = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ requestId: z.string().uuid(), note: z.string().trim().min(1).max(500) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { recordPaymentProofFor } = await import("./payment.server");
    return recordPaymentProofFor(context.userId, data.requestId, data.note);
  });

/** Replay Mailbox drafts/messages/send (owner-scoped server writes). */

export const saveMailboxDraft = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => draftSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { saveDraftFor } = await import("./mailbox.server");
    return saveDraftFor(context.userId, data);
  });

export const deleteMailboxDraft = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { deleteDraftFor } = await import("./mailbox.server");
    return deleteDraftFor(context.userId, data.id);
  });

export const updateMailboxMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        id: z.string().uuid(),
        isRead: z.boolean().optional(),
        isStarred: z.boolean().optional(),
        folder: z.enum(["inbox", "trash", "spam"]).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { updateMessageFor } = await import("./mailbox.server");
    return updateMessageFor(context.userId, data.id, data);
  });

export const sendMailboxEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => mailboxSendSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { sendMailboxFor } = await import("./mailbox.server");
    return sendMailboxFor(context.userId, data);
  });
