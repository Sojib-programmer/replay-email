import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const page = readFileSync("src/routes/use-cases_.auth-and-otp.tsx", "utf8");
const useCases = readFileSync("src/routes/use-cases.tsx", "utf8");
const sitemap = readFileSync("public/sitemap.xml", "utf8");
const llms = readFileSync("public/llms.txt", "utf8");
const lower = page.toLowerCase();

describe("auth-and-otp use case honesty", () => {
  it("keeps token ownership with the auth backend", () => {
    expect(page).toContain("Your backend creates the secret");
    expect(page).toContain("Replay sends the rendered email");
    expect(page).toContain("does not claim a native Supabase or Auth.js connector");
  });

  it("uses the correct endpoint, key prefix and exact-domain rule", () => {
    expect(page).toContain("POST https://replay.email/api/public/emails");
    expect(page).toContain("Bearer rp_your_api_key");
    expect(page).toContain("auth@tx.example.com");
    expect(page).toContain("From domain must exactly match a verified domain");
    expect(lower).not.toContain("/api/public/emails/send");
    expect(lower).not.toContain("rp_live_");
  });

  it("makes no latency, dedicated-pool or inbox guarantee", () => {
    expect(page).toContain("no delivery-time or inbox-placement guarantee");
    expect(page).toContain("No dedicated IP, dedicated pool or reputation isolation is offered");
    expect(page).toContain("No delivery-time target, percentile or SLA is published");
    expect(lower).not.toContain("sub-2-second");
    expect(lower).not.toContain("p95 <");
    expect(lower).not.toContain("guaranteed delivery");
    expect(lower).not.toContain("zero-shared-pool");
    expect(lower).not.toContain("shared pool poisoning");
    expect(lower).not.toContain("preventing spam-box placement");
  });

  it("defines Delivered and states proof limits", () => {
    expect(page).toContain("Delivered</strong> means the receiving mail server");
    expect(page).toContain("does not prove inbox placement");
    expect(page).toContain("External auth-email volume");
    expect(page).toContain("Not measured yet");
    expect(page).toContain("saved template IDs are roadmap");
    expect(page).toContain("SMTP submission for auth providers");
  });

  it("is linked and discoverable without powered-by branding", () => {
    expect(useCases).toContain('to="/use-cases/auth-and-otp"');
    expect(sitemap).toContain("https://replay.email/use-cases/auth-and-otp");
    expect(llms).toContain("https://replay.email/use-cases/auth-and-otp");
    expect(lower).not.toContain("powered by");
    expect(lower).not.toContain("sponsored");
  });
});
