import { supabaseAdmin } from "@/integrations/supabase/client.server";

import { sendingPauseReason, type PauseReason } from "./sending-health";

/** Throws when the counts cannot be read, so callers fail closed. */
export async function sendingPauseFor(userId: string): Promise<PauseReason | null> {
  const { data, error } = await (
    supabaseAdmin as unknown as {
      rpc: (
        fn: string,
        args: Record<string, unknown>,
      ) => Promise<{
        data: { handed_off: number; hard_bounces: number; complaints: number } | null;
        error: { message: string } | null;
      }>;
    }
  ).rpc("replay_sending_health", { p_user: userId });
  if (error || !data) throw new Error(`sending health: ${error?.message ?? "no data"}`);
  return sendingPauseReason({
    handedOff: data.handed_off,
    hardBounces: data.hard_bounces,
    complaints: data.complaints,
  });
}
