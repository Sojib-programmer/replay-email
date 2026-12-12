import {
  ArrowRight,
  AtSign,
  BellRing,
  Check,
  Clock3,
  Forward,
  Inbox,
  PackageCheck,
  ReceiptText,
  Siren,
  Truck,
} from "lucide-react";

/**
 * Distinct coded mini-scene per use case: a small inbox/product moment,
 * not a repeated diagram. Decorative; surrounding copy carries meaning.
 * Motion is CSS-only (uc-* classes in styles.css) and stops under
 * prefers-reduced-motion.
 */

function Shell({
  label,
  status,
  children,
}: {
  label: string;
  status: string;
  children: React.ReactNode;
}) {
  return (
    <div
      aria-hidden="true"
      className="uc-scene relative flex min-h-[15.25rem] flex-col overflow-hidden bg-[linear-gradient(150deg,#0D1734,#14204A_60%,#1E2A5E)] px-5 py-5 text-white"
    >
      <div className="pointer-events-none absolute -top-20 -right-14 size-40 rounded-full bg-[#635BFF]/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-12 size-36 rounded-full bg-[#28C9A8]/12 blur-3xl" />
      <div className="relative flex flex-1 flex-col">
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-[0.14em] text-white/55 uppercase">
            <Inbox className="size-3.5 text-[#5ED9BE]" /> {label}
          </span>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1 font-mono text-[10px] font-medium text-[#8FE8D2]">
            <span className="uc-dot size-1.5 rounded-full bg-[#28C9A8]" />
            {status}
          </span>
        </div>
        <div className="uc-card mt-4 flex-1 rounded-xl bg-white p-4 text-[#111827] shadow-[0_10px_28px_-12px_rgba(0,0,0,0.45)] ring-1 ring-black/5">
          {children}
        </div>
      </div>
    </div>
  );
}

function Sender({ from, subject, time }: { from: string; subject: string; time: string }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="truncate text-[13px] font-semibold tracking-[-0.01em]">{from}</p>
        <p className="mt-0.5 truncate text-[12.5px] text-[#5B6472]">{subject}</p>
      </div>
      <span className="shrink-0 font-mono text-[10px] text-[#9CA3AF]">{time}</span>
    </div>
  );
}

const SCENES: Record<string, React.ReactNode> = {
  authentication: (
    <Shell label="Sign-in email" status="logged">
      <Sender from="auth@yourapp.com" subject="Your sign-in code" time="now" />
      <div className="mt-3 flex gap-1.5" aria-hidden="true">
        {"482913".split("").map((d, i) => (
          <span
            key={i}
            className="uc-pop grid size-9 place-items-center rounded-lg bg-[#EEF0FF] font-mono text-base font-bold text-[#3730A3]"
            style={{ animationDelay: `${i * 0.35}s` }}
          >
            {d}
          </span>
        ))}
      </div>
      <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-[#6B7280]">
        <Clock3 className="size-3.5" /> Expires in 10 minutes · sent from your domain
      </p>
    </Shell>
  ),
  "saas-onboarding": (
    <Shell label="Welcome email" status="webhook sent">
      <Sender from="hello@yourapp.com" subject="Welcome — confirm your email" time="now" />
      <ul className="mt-3 space-y-2 text-[13px]">
        {["Confirm your email", "Create your workspace", "Invite your team"].map((s, i) => (
          <li
            key={s}
            className="uc-row flex items-center gap-2"
            style={{ animationDelay: `${i * 0.5}s` }}
          >
            <span
              className={`grid size-5 shrink-0 place-items-center rounded-full text-white ${i === 0 ? "bg-[#28C9A8]" : "bg-[#E5E7EB] !text-[#9CA3AF]"}`}
            >
              {i === 0 ? (
                <Check className="size-3" />
              ) : (
                <span className="text-[10px] font-bold">{i + 1}</span>
              )}
            </span>
            <span className={i === 0 ? "font-semibold" : "text-[#6B7280]"}>{s}</span>
          </li>
        ))}
      </ul>
    </Shell>
  ),
  ecommerce: (
    <Shell label="Order email" status="in message log">
      <Sender from="orders@yourstore.com" subject="Order #1042 confirmed" time="now" />
      <div className="mt-3 flex items-center gap-3 rounded-xl bg-[#F8FAFC] p-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#EEF0FF] text-[#635BFF]">
          <PackageCheck className="size-5" />
        </span>
        <div className="min-w-0 text-[13px]">
          <p className="truncate font-semibold">Your order is confirmed</p>
          <p className="text-[#6B7280]">Receipt + tracking in one thread</p>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-2 text-[11px] font-semibold">
        <span className="text-[#0F766E]">Placed</span>
        <span className="uc-track h-1 flex-1 overflow-hidden rounded-full bg-[#E5E7EB]">
          <span className="uc-fill block h-full w-2/3 rounded-full bg-[#28C9A8]" />
        </span>
        <span className="inline-flex items-center gap-1 text-[#6B7280]">
          <Truck className="size-3.5" /> Shipped
        </span>
      </div>
    </Shell>
  ),
  "invoices-payments": (
    <Shell label="Invoice email" status="signed webhook">
      <Sender from="billing@yourapp.com" subject="Invoice INV-2041" time="now" />
      <div className="mt-3 space-y-1.5 text-[13px]">
        <p className="flex justify-between">
          <span className="text-[#6B7280]">Plan</span>
          <span className="font-semibold">Growth</span>
        </p>
        <p className="flex justify-between">
          <span className="text-[#6B7280]">Period</span>
          <span className="font-semibold">Monthly</span>
        </p>
        <p className="flex justify-between border-t border-dashed pt-2">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <ReceiptText className="size-4 text-[#635BFF]" /> Due
          </span>
          <span className="font-mono font-bold">on invoice</span>
        </p>
      </div>
      <p className="mt-2 font-mono text-[10px] text-[#9CA3AF]">email.sent → your billing system</p>
    </Shell>
  ),
  "product-notifications": (
    <Shell label="Notification email" status="status tracked">
      <Sender from="notify@yourapp.com" subject="You were mentioned" time="now" />
      <div className="uc-row mt-3 flex gap-2.5 rounded-xl bg-[#F8FAFC] p-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#635BFF] text-white">
          <AtSign className="size-4" />
        </span>
        <p className="text-[13px] leading-snug">
          <span className="font-semibold">A teammate</span> mentioned you in a comment.
          <span className="mt-1 flex gap-1" aria-hidden="true">
            <span className="uc-typing-dot size-1.5 rounded-full bg-[#9CA3AF]" />
            <span
              className="uc-typing-dot size-1.5 rounded-full bg-[#9CA3AF]"
              style={{ animationDelay: "0.2s" }}
            />
            <span
              className="uc-typing-dot size-1.5 rounded-full bg-[#9CA3AF]"
              style={{ animationDelay: "0.4s" }}
            />
          </span>
        </p>
      </div>
      <p className="mt-2.5 inline-flex items-center gap-1.5 text-xs text-[#6B7280]">
        <BellRing className="size-3.5" /> One API call per product event
      </p>
    </Shell>
  ),
  "alerts-monitoring": (
    <Shell label="Alert email" status="kept for review">
      <Sender from="alerts@yourapp.com" subject="[Alert] Latency above threshold" time="now" />
      <svg viewBox="0 0 320 64" className="mt-3 w-full" aria-hidden="true">
        <polyline
          points="0,48 40,44 80,46 120,38 160,40 200,18 240,10 280,22 320,16"
          fill="none"
          stroke="#E5E7EB"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <polyline
          className="uc-line"
          points="0,48 40,44 80,46 120,38 160,40 200,18 240,10 280,22 320,16"
          fill="none"
          stroke="#635BFF"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="240" cy="10" r="5" fill="#F59E0B" />
      </svg>
      <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#92400E]">
        <Siren className="size-3.5" /> On-call notified · record stored
      </p>
    </Shell>
  ),
  "marketplace-messages": (
    <Shell label="Marketplace email" status="in message log">
      <Sender from="market@yourapp.com" subject="New offer on your listing" time="now" />
      <div className="mt-3 space-y-2 text-[13px]">
        <p className="uc-row max-w-[85%] rounded-2xl rounded-bl-md bg-[#F1F5F9] px-3 py-2">
          Hi — is this still available?
        </p>
        <p
          className="uc-row ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-[#635BFF] px-3 py-2 text-white"
          style={{ animationDelay: "0.6s" }}
        >
          Yes. I just sent you an offer.
        </p>
      </div>
      <p className="mt-2.5 text-xs text-[#6B7280]">Failed sends stay in the log, with status</p>
    </Shell>
  ),
  forwarding: (
    <Shell label="Inbound forwarding" status="paid pilot">
      <Sender from="support@yourapp.com" subject="Question about my invoice" time="now" />
      <div className="mt-3 space-y-2 text-[13px]">
        {["hello@yourapp.com", "support@yourapp.com", "billing@yourapp.com"].map((alias, i) => (
          <p
            key={alias}
            className="uc-row flex items-center gap-2 rounded-xl bg-[#F8FAFC] px-3 py-2"
            style={{ animationDelay: `${i * 0.4}s` }}
          >
            <Forward className="size-4 shrink-0 text-[#635BFF]" />
            <span className="truncate font-mono text-[12px] font-semibold">{alias}</span>
            <ArrowRight className="size-3.5 shrink-0 text-[#9CA3AF]" />
            <span className="truncate text-[#6B7280]">your Gmail</span>
          </p>
        ))}
      </div>
      <p className="mt-2.5 inline-flex items-center gap-1.5 text-xs text-[#6B7280]">
        <Check className="size-3.5 text-[#0F766E]" /> Destination verified · aliases, not mailboxes
      </p>
    </Shell>
  ),
};

export function UseCaseScene({ id }: { id: string; title?: string }) {
  return <>{SCENES[id] ?? SCENES["authentication"]}</>;
}
