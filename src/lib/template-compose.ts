import { EMAIL_TEMPLATES, type EmailTemplate } from "./email-templates";

/** Bridge from the free template library (/tools/email-templates) into
 * the in-app Compose sheets (/emails and /mailbox).
 *
 * Compose is plain-text only today and mailbox drafts have no HTML
 * column, so loading a template fills subject + text and leaves the
 * {{placeholders}} for the sender to replace. The designed HTML
 * variants stay copy-paste in Tools / sendable via the API — this
 * bridge never silently drops them or claims HTML was loaded.
 * Powered by Replay everywhere (26 Dec 2026): template text already
 * carries the footer; acceptEmail adds it centrally to every send and
 * is idempotent, so a loaded template never gets it twice. */

export interface LoadedTemplate {
  templateId: string;
  name: string;
  subject: string;
  text: string;
  placeholders: string[];
}

/** Unique {{placeholder}} names in order of first appearance. */
export function templatePlaceholders(...parts: string[]): string[] {
  const seen: string[] = [];
  for (const part of parts) {
    for (const match of part.matchAll(/\{\{\s*([A-Za-z0-9_]+)\s*\}\}/g)) {
      const name = match[1]!;
      if (!seen.includes(name)) seen.push(name);
    }
  }
  return seen;
}

export function loadTemplateForCompose(template: EmailTemplate): LoadedTemplate {
  return {
    templateId: template.id,
    name: template.name,
    subject: template.subject,
    text: template.text,
    placeholders: templatePlaceholders(template.subject, template.text),
  };
}

export function findTemplate(id: string): EmailTemplate | undefined {
  return EMAIL_TEMPLATES.find((t) => t.id === id);
}

/** Placeholders still present in a compose subject/body. Sending with
 * these left in would mail literal {{code}} to a real person, so both
 * Compose sheets block send until they are replaced. Saving a mailbox
 * draft with placeholders is allowed — it is still being written. */
export function unreplacedPlaceholders(subject: string, body: string): string[] {
  return templatePlaceholders(subject, body);
}

export function placeholderBlockMessage(placeholders: string[]): string {
  return `Replace the template placeholders before sending: ${placeholders
    .map((p) => `{{${p}}}`)
    .join(", ")}.`;
}
