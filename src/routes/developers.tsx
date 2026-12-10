import { createFileRoute, Link } from "@tanstack/react-router";
import { Bot, Package, Terminal } from "lucide-react";

import { CodeBlock } from "@/components/code-block";
import { IconChip } from "@/components/icon-chip";
import { CtaBand, PageHero, PublicPage } from "@/components/public-layout";
import { breadcrumbSchema, jsonLd, seo } from "@/lib/seo";

const d =
  "Connect to Replay with the TypeScript SDK, the CLI, or the MCP server for AI agents — one API key, verified domains, signed webhooks.";

export const Route = createFileRoute("/developers")({
  head: () => ({
    ...seo("/developers", "Developers — SDK, CLI and MCP — Replay", d),
    scripts: [
      jsonLd(
        breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Developers", path: "/developers" },
        ]),
      ),
    ],
  }),
  component: Page,
});

const SDK_CODE = `import { Replay } from "@replay-email/sdk";

const replay = new Replay({ apiKey: process.env.REPLAY_API_KEY });

const sent = await replay.emails.send({
  from: "hello@yourapp.com",
  to: "user@example.com",
  subject: "Welcome",
  text: "Your account is ready.",
});

const recent = await replay.emails.list(20);
const one = await replay.emails.get(sent.id);`;

const CLI_CODE = `export REPLAY_API_KEY=rp_…

replay send --from hello@yourapp.com --to user@example.com \\
  --subject "Welcome" --text "Your account is ready."

replay list --limit 20
replay get <email-id>`;

const MCP_CODE = `{
  "mcpServers": {
    "replay": {
      "url": "https://replay.email/api/public/mcp",
      "headers": { "Authorization": "Bearer rp_…" }
    }
  }
}`;

function Section({
  icon,
  title,
  body,
  code,
  codeTitle,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
  code: string;
  codeTitle: string;
}) {
  return (
    <article className="feature-card glass-card rounded-3xl border p-7">
      <IconChip className="icon-tile size-14 rounded-2xl [&_svg]:size-7 [&_svg]:stroke-[1.75]">
        {icon}
      </IconChip>
      <h2 className="mt-5 text-2xl font-semibold tracking-tight">{title}</h2>
      <p className="mt-2 leading-relaxed text-muted-foreground">{body}</p>
      <CodeBlock code={code} title={codeTitle} className="mt-5" />
    </article>
  );
}

function Page() {
  return (
    <PublicPage wide>
      <PageHero eyebrow="Developers" title="SDK, CLI and MCP" lead={d} />
      <div className="grid gap-5">
        <Section
          icon={<Package />}
          title="TypeScript SDK"
          body="Typed client for sending, listing and inspecting email. Install from the repository package (packages/sdk) — it is not on the npm registry yet. Create an API key in the dashboard, and point baseUrl at your own host when self-hosting."
          code={SDK_CODE}
          codeTitle="TypeScript"
        />
        <Section
          icon={<Terminal />}
          title="CLI"
          body="Send and inspect email from the terminal. Authenticate with REPLAY_API_KEY; set REPLAY_BASE_URL for a self-hosted Replay. The CLI ships in packages/cli in the repository — not on the npm registry yet."
          code={CLI_CODE}
          codeTitle="shell"
        />
        <Section
          icon={<Bot />}
          title="MCP server for AI agents"
          body="Replay speaks the Model Context Protocol at /api/public/mcp (JSON-RPC over HTTP). Tools: send_email, list_emails, get_email — authenticated with the same API key and the same verified-domain rule as the HTTP API, no extra powers."
          code={MCP_CODE}
          codeTitle="MCP client config"
        />
      </div>
      <p className="mt-8 text-muted-foreground">
        Full endpoint reference in the{" "}
        <Link to="/docs" className="font-semibold text-primary underline-offset-4 hover:underline">
          documentation
        </Link>
        . Sender domains must be verified before anything sends.
      </p>
      <CtaBand />
    </PublicPage>
  );
}
