import { ArrowRight, ChevronDown } from "lucide-react";
import { Logo } from "@/components/logo";

const WORKFLOWS = ["Identity & access", "Marketplaces", "Commerce", "Customer support"] as const;
const MAIL_TYPES = ["Sign-in codes", "Welcome emails", "Invoices", "Order updates", "Account alerts", "Support replies"] as const;

function FlowArrow() {
  return (
    <div aria-hidden="true" className="flex items-center justify-center text-primary">
      <ChevronDown className="size-5 lg:hidden" />
      <ArrowRight className="hidden size-5 lg:block" />
    </div>
  );
}

/** Workflow illustration, not customer logos or a claim of delivered messages. */
export function ProofWall() {
  return (
    <section aria-label="Transactional email workflows" className="border-t border-border/60 py-8 sm:py-14">
      <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">Built for your product</p>
      <h2 className="mt-2 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">One email layer. Everyday workflows.</h2>
      <p className="mt-3 max-w-2xl leading-relaxed text-muted-foreground">From sign-in codes to order updates, send from your verified domain and follow each message in your activity log.</p>
      <div className="mt-5 grid items-stretch gap-2 sm:mt-7 sm:gap-3 lg:grid-cols-[1fr_auto_0.9fr_auto_1fr]">
        <div className="rounded-2xl border bg-card p-4 sm:p-5">
          <h3 className="text-sm font-semibold">Your product</h3>
          <ul className="mt-3 grid grid-cols-2 gap-1.5 sm:mt-4 sm:gap-2">
            {WORKFLOWS.map((name) => <li key={name} className="flex min-h-9 items-center rounded-xl border bg-background px-2.5 py-1.5 text-[13px] text-muted-foreground sm:min-h-11 sm:px-3 sm:py-2 sm:text-sm">{name}</li>)}
          </ul>
        </div>
        <FlowArrow />
        <div className="flex flex-col items-center justify-center rounded-2xl border border-primary/30 bg-card p-4 text-center sm:p-6">
          <Logo className="text-2xl" />
          <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground sm:mt-3 sm:text-sm">Verified domains · Message history · Signed webhooks</p>
        </div>
        <FlowArrow />
        <div className="rounded-2xl border bg-card p-4 sm:p-5">
          <h3 className="text-sm font-semibold">Your messages</h3>
          <ul className="mt-3 grid grid-cols-2 gap-1.5 sm:mt-4 sm:gap-2">
            {MAIL_TYPES.map((mail) => <li key={mail} className="flex min-h-9 items-center rounded-xl border bg-background px-2.5 py-1.5 text-[13px] text-muted-foreground sm:min-h-11 sm:px-3 sm:py-2 sm:text-sm">{mail}</li>)}
          </ul>
        </div>
      </div>
      <p className="mt-4 max-w-3xl text-xs leading-relaxed text-muted-foreground">A delivered event means the receiving mail server accepted the message. It does not confirm inbox placement or that someone read it.</p>
    </section>
  );
}
