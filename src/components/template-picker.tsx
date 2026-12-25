import { useId, useState } from "react";

import { NativeSelect } from "@/components/dashboard-ui";
import { Label } from "@/components/ui/label";
import { EMAIL_TEMPLATES } from "@/lib/email-templates";
import { findTemplate, loadTemplateForCompose, type LoadedTemplate } from "@/lib/template-compose";

/** "Load template" dropdown shared by the /emails and /mailbox Compose
 * sheets. Loads subject + plain text from the free template library;
 * placeholders stay visible for the sender to replace, and both
 * sheets block sending while any {{placeholder}} remains. */
export function TemplatePicker({
  onLoad,
  disabled = false,
}: {
  onLoad: (loaded: LoadedTemplate) => void;
  disabled?: boolean;
}) {
  const id = useId();
  const [selected, setSelected] = useState("");
  const [loaded, setLoaded] = useState<LoadedTemplate | null>(null);

  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>Load template</Label>
      <NativeSelect
        id={id}
        aria-label="Load a starter template into this message"
        value={selected}
        disabled={disabled}
        wrapperClassName="flex w-full"
        onChange={(e) => {
          const template = findTemplate(e.target.value);
          setSelected(e.target.value);
          if (!template) {
            setLoaded(null);
            return;
          }
          const next = loadTemplateForCompose(template);
          setLoaded(next);
          onLoad(next);
        }}
      >
        <option value="">Start blank — or load a template…</option>
        {EMAIL_TEMPLATES.map((t) => (
          <option key={t.id} value={t.id}>
            {t.name}
          </option>
        ))}
      </NativeSelect>
      {loaded ? (
        <p role="status" className="text-xs leading-relaxed text-muted-foreground">
          Loaded “{loaded.name}” subject and plain text. Replace{" "}
          {loaded.placeholders.map((p) => `{{${p}}}`).join(", ")} before sending — sending is
          blocked while placeholders remain. Designed HTML versions are in Tools → Email templates
          and send via the API.
        </p>
      ) : (
        <p className="text-xs leading-relaxed text-muted-foreground">
          Seven starter templates (OTP, welcome, reset, invoice, order, alert, newsletter) load
          into Subject and Message for you to edit.
        </p>
      )}
    </div>
  );
}
