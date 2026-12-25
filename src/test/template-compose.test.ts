import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { EMAIL_TEMPLATES } from "@/lib/email-templates";
import {
  findTemplate,
  loadTemplateForCompose,
  placeholderBlockMessage,
  templatePlaceholders,
  unreplacedPlaceholders,
} from "@/lib/template-compose";

describe("template bridge into Compose", () => {
  it("all seven library templates load subject + text with placeholders", () => {
    expect(EMAIL_TEMPLATES).toHaveLength(7);
    for (const t of EMAIL_TEMPLATES) {
      const loaded = loadTemplateForCompose(t);
      expect(loaded.templateId).toBe(t.id);
      expect(loaded.subject).toBe(t.subject);
      expect(loaded.text).toBe(t.text);
      expect(loaded.placeholders.length).toBeGreaterThan(0);
      // Powered by everywhere: loaded text carries the footer once;
      // acceptEmail is idempotent so sending never doubles it.
      expect(loaded.text).toContain("Powered by Replay");
      expect(loaded.text.match(/Powered by Replay/g)).toHaveLength(1);
      expect(loaded.subject.toLowerCase()).not.toContain("powered by replay");
    }
  });

  it("placeholders are unique, in first-appearance order", () => {
    expect(templatePlaceholders("{{code}} for {{product}}", "{{code}} again {{minutes}}")).toEqual([
      "code",
      "product",
      "minutes",
    ]);
    expect(loadTemplateForCompose(findTemplate("otp")!).placeholders).toEqual([
      "code",
      "product",
      "minutes",
    ]);
  });

  it("send guard finds unreplaced placeholders and clears when replaced", () => {
    const loaded = loadTemplateForCompose(findTemplate("welcome")!);
    expect(unreplacedPlaceholders(loaded.subject, loaded.text)).toContain("name");
    expect(placeholderBlockMessage(["name", "product"])).toContain("{{name}}");
    expect(
      unreplacedPlaceholders("Welcome to Acme, Sam", "Hi Sam, start here: https://acme.test"),
    ).toEqual([]);
  });

  it("both Compose sheets mount the picker and block placeholder sends", () => {
    const emails = readFileSync(
      path.join(process.cwd(), "src/routes/_authenticated/emails.index.tsx"),
      "utf8",
    );
    const mailbox = readFileSync(
      path.join(process.cwd(), "src/routes/_authenticated/mailbox.tsx"),
      "utf8",
    );
    for (const src of [emails, mailbox]) {
      expect(src).toContain("TemplatePicker");
      expect(src).toContain("unreplacedPlaceholders");
      expect(src).toContain("placeholderBlockMessage");
    }
  });

  it("dashboard Templates page is honest: library live in Compose, saved templates roadmap", () => {
    const page = readFileSync(
      path.join(process.cwd(), "src/routes/_authenticated/templates.tsx"),
      "utf8",
    );
    expect(page).toContain("Load template");
    expect(page.toLowerCase()).toContain("roadmap");
    expect(page).not.toContain("/api/public/emails/send");
  });
});
