import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Button } from "@/components/ui/button";

// Regression: Button asChild rendered a null spinner placeholder beside its
// child, so Radix Slot threw during SSR and the stream shipped an empty
// body (Google soft 404) on every public page.
describe("Button SSR", () => {
  it("renders asChild link content server-side", () => {
    const html = renderToString(
      <Button asChild size="lg">
        <a href="/docs">Explore documentation</a>
      </Button>,
    );
    expect(html).toContain("Explore documentation");
    expect(html).toContain('href="/docs"');
  });

  it("renders plain button content server-side", () => {
    const html = renderToString(<Button>Save</Button>);
    expect(html).toContain("Save");
  });
});
