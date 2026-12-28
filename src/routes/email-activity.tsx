import { createFileRoute, redirect } from "@tanstack/react-router";

// The dashboard label is "Email activity"; people type the label as a
// URL and used to land on a 404 (29 Dec 2026). Send them to the log.
export const Route = createFileRoute("/email-activity")({
  beforeLoad: () => {
    throw redirect({ to: "/emails" });
  },
});
