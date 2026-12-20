import { readFileSync } from "node:fs";
import path from "node:path";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ArchitectureFlow } from "@/components/architecture-flow";
import { CopyButton } from "@/components/code-block";
import { SectionCard } from "@/components/dashboard-ui";
import { Showcase } from "@/components/showcase";

// jsdom rewrites import.meta.url to http:, so resolve from cwd instead.
const css = readFileSync(path.resolve(process.cwd(), "src/styles.css"), "utf8");

function token(name: string): [number, number, number] {
  const m = css.match(new RegExp(`--${name}: oklch\\(([\\d.]+) ([\\d.]+) ([\\d.]+)( / ([\\d.]+)%)?\\)`));
  if (!m) throw new Error(`token --${name} not found`);
  expect(m[5], `--${name} must be opaque for contrast`).toBeUndefined();
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

/** oklch -> linear sRGB -> WCAG relative luminance contrast ratio. */
function contrast(a: [number, number, number], b: [number, number, number]): number {
  const lum = ([L, C, hDeg]: [number, number, number]) => {
    const h = (hDeg * Math.PI) / 180;
    const x = C * Math.cos(h);
    const y = C * Math.sin(h);
    const l = (L + 0.3963377774 * x + 0.2158037573 * y) ** 3;
    const m = (L - 0.1055613458 * x - 0.0638541728 * y) ** 3;
    const s = (L - 0.0894841775 * x - 1.291485548 * y) ** 3;
    const r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
    const g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
    const bl = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (hi! + 0.05) / (lo! + 0.05);
}

describe("accessibility tokens", () => {
  it("status text meets AA on card, focus/input meet 3:1 non-text", () => {
    const card = token("card");
    const background = token("background");
    expect(contrast(token("success"), card)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token("warning"), card)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token("destructive"), card)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token("muted-foreground"), background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token("ring"), card)).toBeGreaterThanOrEqual(3);
    expect(contrast(token("ring"), background)).toBeGreaterThanOrEqual(3);
    expect(contrast(token("input"), card)).toBeGreaterThanOrEqual(3);
    expect(contrast(token("input"), background)).toBeGreaterThanOrEqual(3);
  });

  it("reduced motion is honoured globally", () => {
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\) \{\s*\*,\s*\*::before,\s*\*::after \{[^}]*animation-duration: 0\.01ms !important;[^}]*transition-duration: 0\.01ms !important;/s,
    );
  });
});

describe("accessibility components", () => {
  it("SectionCard names its section by the heading", () => {
    render(
      <SectionCard title="Domains">
        <p>body</p>
      </SectionCard>,
    );
    expect(screen.getByRole("region", { name: "Domains" })).toBeTruthy();
  });

  it("CopyButton announces the copied state", async () => {
    Object.assign(navigator, {
      clipboard: { writeText: vi.fn().mockResolvedValue(undefined) },
    });
    render(<CopyButton value="secret" label="Copy secret" />);
    fireEvent.click(screen.getByRole("button", { name: "Copy secret" }));
    await waitFor(() => expect(screen.getByText("Copied to clipboard")).toBeTruthy());
    expect(screen.getByRole("button", { name: "Copied" })).toBeTruthy();
  });

  it("Showcase tabs control a labelled panel and arrow keys move selection", () => {
    render(<Showcase snippet="POST /api/public/emails" />);
    const api = screen.getByRole("tab", { name: /API/ });
    const panel = screen.getByRole("tabpanel");
    expect(api.getAttribute("aria-controls")).toBe(panel.id);
    expect(panel.getAttribute("aria-labelledby")).toBe(api.id);
    api.focus();
    fireEvent.keyDown(api, { key: "ArrowRight" });
    expect(screen.getByRole("tab", { name: /SMTP/ }).getAttribute("aria-selected")).toBe("true");
    expect(screen.getByRole("tabpanel").getAttribute("aria-labelledby")).toContain("smtp");
  });

  it("Architecture flow can be paused and does not announce auto-rotation", () => {
    const { container } = render(<ArchitectureFlow />);
    const pause = screen.getByRole("button", { name: "Pause" });
    expect(pause.getAttribute("aria-pressed")).toBe("false");
    // Detail live region stays off while auto-rotating (WCAG 2.2.2).
    expect(container.querySelector('[aria-live="off"]')).toBeTruthy();
    fireEvent.click(pause);
    expect(screen.getByRole("button", { name: "Play" }).getAttribute("aria-pressed")).toBe("true");
    expect(container.querySelector('[aria-live="polite"]')).toBeTruthy();
    const tab = screen.getByRole("tab", { name: /HTTP API/ });
    expect(tab.getAttribute("aria-controls")).toBe(screen.getByRole("tabpanel").id);
  });
});
