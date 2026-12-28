/** Sending pause: pure rule only. Counts come from replay_sending_health
 *  (last 7 days, per account); enforced in acceptEmail and the retry worker.
 *  Thresholds sit at the levels where Amazon SES pauses a whole provider
 *  account (10% hard bounces, 0.5% complaints), so one abusive customer is
 *  stopped before everyone's delivery suffers. The minimum counts keep a few
 *  typos in a small week from pausing an honest account. */
export type SendingHealth = { handedOff: number; hardBounces: number; complaints: number };

export const PAUSE_RULES = {
  hardBounces: { min: 10, rate: 0.1 },
  complaints: { min: 3, rate: 0.005 },
} as const;

export type PauseReason = "hard_bounces" | "complaints";

export function sendingPauseReason(health: SendingHealth): PauseReason | null {
  const over = (count: number, rule: { min: number; rate: number }) =>
    count >= rule.min && count >= health.handedOff * rule.rate;
  if (over(health.complaints, PAUSE_RULES.complaints)) return "complaints";
  if (over(health.hardBounces, PAUSE_RULES.hardBounces)) return "hard_bounces";
  return null;
}

export const PAUSE_MESSAGE: Record<PauseReason, string> = {
  complaints:
    "Sending is paused: too many recipients marked your email as spam in the last 7 days. Email only people who expect to hear from you. Sending resumes as those reports age out, or contact us.",
  hard_bounces:
    "Sending is paused: too many of your emails went to addresses that do not exist in the last 7 days. Clean your recipient list. Sending resumes as those bounces age out, or contact us.",
};
