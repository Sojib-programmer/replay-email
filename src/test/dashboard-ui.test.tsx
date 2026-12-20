import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { StatusBadge } from "@/components/dashboard-ui";
import { EmptyState } from "@/components/page-header";

describe("dashboard ui", () => {
  it("maps email states to semantic badges", () => {
    render(
      <>
        <StatusBadge status="delivered" />
        <StatusBadge status="bounced" />
        <StatusBadge status="queued" />
      </>,
    );
    expect(screen.getByText("delivered").className).toContain("text-success");
    expect(screen.getByText("bounced").className).toContain("text-destructive");
    expect(screen.getByText("queued").className).toContain("text-warning");
  });

  it("empty state is labelled and honest", () => {
    render(<EmptyState title="No domains yet">Add one to start sending.</EmptyState>);
    expect(screen.getByText("No domains yet")).toBeTruthy();
    expect(screen.getByText("Add one to start sending.")).toBeTruthy();
  });
});
