import { readFileSync, existsSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (p: string) => readFileSync(p, "utf8");

describe("self-host Docker pack", () => {
  it("ships Dockerfile, compose, schema script and guide", () => {
    for (const p of [
      "Dockerfile",
      ".dockerignore",
      "docker-compose.yml",
      "self-host/apply-schema.sh",
      "self-host/README.md",
    ])
      expect(existsSync(p), p).toBe(true);
  });

  it("builds node-server, runs non-root with healthcheck, no secrets baked", () => {
    const d = read("Dockerfile");
    expect(d).toContain("NITRO_PRESET=node-server");
    expect(d).toContain("USER node");
    expect(d).toContain("HEALTHCHECK");
    expect(d).not.toMatch(/SERVICE_ROLE|SECRET_ACCESS|CRON_SECRET/);
    expect(read(".dockerignore")).toContain(".env");
  });

  it("compose runs app + retry cron from env file only", () => {
    const c = read("docker-compose.yml");
    expect(c).toContain("env_file: .env");
    expect(c).toContain("/api/public/retry-worker");
    expect(c).not.toMatch(/sb_publishable_|AKIA[0-9A-Z]{16}/);
  });

  it("schema script applies files in dependency order", () => {
    const s = read("self-host/apply-schema.sh");
    const order = [
      "0000_create_api_keys_and_emails",
      "plan-coupon-migration",
      "webhook-deliveries-migration",
      "hardening-migration",
      "mailbox-migration",
      "mcp-oauth-migration",
      "payment-requests-migration",
      "credit-packs-migration",
      "db-perf-migration",
    ];
    const idx = order.map((f) => s.indexOf(f));
    expect(idx.every((i) => i >= 0)).toBe(true);
    expect([...idx].sort((a, b) => a - b)).toEqual(idx);
  });
});
