import { describe, expect, it } from "vitest";
import { gradeDkim, gradeDmarc, gradeMx, gradeSpf, normalizeDomain } from "@/lib/dns-check";

describe("normalizeDomain", () => {
  it("accepts bare, url and email forms", () => {
    expect(normalizeDomain("Example.COM")).toBe("example.com");
    expect(normalizeDomain("https://example.com/path?x=1")).toBe("example.com");
    expect(normalizeDomain("user@tx.example.co.uk")).toBe("tx.example.co.uk");
  });
  it("rejects junk", () => {
    expect(normalizeDomain("")).toBeNull();
    expect(normalizeDomain("localhost")).toBeNull();
    expect(normalizeDomain("-bad.com")).toBeNull();
    expect(normalizeDomain("exa mple.com")).toBeNull();
  });
});

describe("gradeSpf", () => {
  it("passes strict single record, unquotes DoH form", () => {
    expect(gradeSpf(['"v=spf1 include:amazonses.com -all"']).status).toBe("pass");
  });
  it("fails missing, duplicate and +all", () => {
    expect(gradeSpf(['"google-site-verification=x"']).status).toBe("fail");
    expect(gradeSpf(["v=spf1 -all", "v=spf1 ~all"]).status).toBe("fail");
    expect(gradeSpf(["v=spf1 +all"]).status).toBe("fail");
  });
  it("warns on weak ending", () => {
    expect(gradeSpf(["v=spf1 include:x.com ?all"]).status).toBe("warn");
  });
});

describe("gradeDmarc", () => {
  it("fails missing, warns p=none, passes reject", () => {
    expect(gradeDmarc([]).status).toBe("fail");
    expect(gradeDmarc(["v=DMARC1; p=none; rua=mailto:a@b.com"]).status).toBe("warn");
    expect(gradeDmarc(["v=DMARC1; p=reject;"]).status).toBe("pass");
  });
});

describe("gradeDkim / gradeMx", () => {
  it("unknown when no selector hits, pass with key, fail revoked", () => {
    expect(gradeDkim([]).status).toBe("unknown");
    expect(gradeDkim([{ selector: "google", record: "v=DKIM1; k=rsa; p=MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQ" }]).status).toBe("pass");
    expect(gradeDkim([{ selector: "google", record: "v=DKIM1; p=" }]).status).toBe("fail");
  });
  it("mx warn/pass", () => {
    expect(gradeMx([]).status).toBe("warn");
    expect(gradeMx(["10 mail.example.com."]).status).toBe("pass");
  });
});
