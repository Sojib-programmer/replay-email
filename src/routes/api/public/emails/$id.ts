import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const json = (status: number, body: unknown) =>
  Response.json(body, { status, headers: { "cache-control": "no-store" } });

// Returns one email, only to the API key of the account that sent it.
export const Route = createFileRoute("/api/public/emails/$id")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const { authenticateApiKey } = await import("@/lib/email-api.server");
        const caller = await authenticateApiKey(request);
        if (!caller)
          return json(401, { name: "unauthorized", message: "Missing or invalid API key" });

        const id = z.string().uuid().safeParse(params.id);
        if (!id.success) return json(404, { name: "not_found", message: "Email not found" });

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data } = await supabaseAdmin
          .from("emails")
          .select("id, from_address, to_addresses, subject, status, created_at")
          .eq("id", id.data)
          .eq("user_id", caller.userId)
          .maybeSingle();
        if (!data) return json(404, { name: "not_found", message: "Email not found" });

        return json(200, {
          id: data.id,
          from: data.from_address,
          to: data.to_addresses,
          subject: data.subject,
          status: data.status,
          created_at: data.created_at,
        });
      },
    },
  },
});
