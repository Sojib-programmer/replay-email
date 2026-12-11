import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import {
  addDomainFor,
  createApiKeyFor,
  createWebhookFor,
  sendTestEmailFor,
  verifyDomainFor,
} from "./dashboard.server";
import { domainNameSchema, webhookUrlSchema } from "./email-api";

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

/** Whether the Postal delivery engine is configured (env names only, never values). */
export const deliveryStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    const { isPostalConfigured } = await import("./postal.server");
    return { configured: isPostalConfigured(), engine: "postal" as const };
  });

/** Send one test email to the signed-in user's own address. */
export const sendTestEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) =>
    sendTestEmailFor(context.userId, context.claims.email as string | undefined),
  );

export const createWebhook = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ url: webhookUrlSchema }).parse(d))
  .handler(async ({ data, context }) => createWebhookFor(context.userId, data.url));
