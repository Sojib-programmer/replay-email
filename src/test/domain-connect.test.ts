import { describe, expect, it } from "vitest";

import {
  REGISTRARS,
  connectionProgress,
  copyAllText,
  guessZone,
  hostForRegistrar,
  isZoneOf,
  recordRows,
  registrarById,
  troubleshooting,
  zoneFileText,
} from "../lib/domain-connect";
import { dnsRecordsFor } from "../lib/ses-identity";

describe("global registrar guides", () => {
  it("covers global + regional hosts, not Cloudflare/US only", () => {
    const ids = REGISTRARS.map((r) => r.id);
    for (const id of ["cloudflare", "godaddy", "namecheap", "route53", "squarespace", "hostinger", "porkbun", "ionos", "ovhcloud", "gandi", "cpanel", "other"])
      expect(ids).toContain(id);
    expect(REGISTRARS.length).toBeGreaterThanOrEqual(14);
    for (const r of REGISTRARS) {
      expect(r.steps.length).toBeGreaterThanOrEqual(2);
      expect(r.notes.length).toBeGreaterThanOrEqual(1);
    }
    expect(registrarById("nope").id).toBe("other");
  });

  it("guesses the DNS zone incl. ccTLD second levels", () => {
    expect(guessZone("tx.example.com")).toBe("example.com");
    expect(guessZone("example.com")).toBe("example.com");
    expect(guessZone("tx.cyber.bd")).toBe("cyber.bd");
    expect(guessZone("mail.example.co.uk")).toBe("example.co.uk");
    expect(guessZone("a.b.example.com")).toBe("example.com");
    expect(isZoneOf("example.com", "tx.example.com")).toBe(true);
    expect(isZoneOf("other.com", "tx.example.com")).toBe(false);
  });

  it("formats hosts relative vs full per registrar", () => {
    expect(hostForRegistrar("_replay.tx.example.com", "example.com", "relative")).toBe("_replay.tx");
    expect(hostForRegistrar("tx.example.com", "example.com", "relative")).toBe("tx");
    expect(hostForRegistrar("example.com", "example.com", "relative")).toBe("@");
    expect(hostForRegistrar("_replay.tx.example.com", "example.com", "full")).toBe("_replay.tx.example.com");
    expect(hostForRegistrar("x.other.com", "example.com", "relative")).toBe("x.other.com");
  });

  it("builds copyable rows, copy-all and zone file from the real DNS set", () => {
    const records = dnsRecordsFor("tx.example.com", "tok123", ["a", "b", "c"]);
    const rows = recordRows(records, "example.com", registrarById("namecheap"));
    expect(rows).toHaveLength(8);
    expect(rows[0]).toMatchObject({ type: "TXT", host: "_replay.tx", value: "replay-verify=tok123" });
    expect(rows.find((r) => r.type === "MX")).toMatchObject({ host: "mail.tx", priority: 10 });
    expect(rows.filter((r) => r.purpose === "dkim")).toHaveLength(3);
    const all = copyAllText("tx.example.com", rows);
    expect(all).toContain("_replay.tx.example.com");
    expect(all).toContain("10 feedback-smtp.eu-north-1.amazonses.com");
    const zone = zoneFileText("tx.example.com", rows);
    expect(zone).toContain('tx.example.com. 3600 IN TXT "v=spf1 include:amazonses.com -all"');
    expect(zone).toContain("mail.tx.example.com. 3600 IN MX 10 feedback-smtp.eu-north-1.amazonses.com.");
    expect(recordRows(records, "example.com", registrarById("cloudflare"))[0]?.ttl).toBe("Auto");
  });

  it("progress + troubleshooting follow real state", () => {
    const fresh = connectionProgress({ ownership: false, dkim: false, mailFrom: false, unlocked: false, checked: false });
    expect(fresh.percent).toBe(20);
    expect(fresh.next?.id).toBe("publish");
    const done = connectionProgress({ ownership: true, dkim: true, mailFrom: true, unlocked: true, checked: true });
    expect(done.percent).toBe(100);
    expect(done.next).toBeNull();
    expect(troubleshooting({ ownership: false, dkim: false, mailFrom: false, unlocked: false, checked: true }).join(" ")).toContain("replay-verify=");
    expect(troubleshooting({ ownership: true, dkim: false, mailFrom: true, unlocked: false, checked: true }).join(" ")).toContain("DNS-only");
  });
});
