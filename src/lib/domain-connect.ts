/** Guided domain-connection rules. Pure; UI in routes/_authenticated/domains.tsx.
 * One DNS set, formatted the way each global registrar/DNS host expects it:
 * some want the full host name, most want it relative to the DNS zone.
 * Never Cloudflare-only, never US-only. */
import type { DnsRecord } from "./ses-identity";

export type HostStyle = "full" | "relative";
export type Registrar = {
  id: string;
  name: string;
  /** Where in the world this host is most common — guidance, not a limit. */
  region: string;
  dnsUrl: string;
  hostStyle: HostStyle;
  /** Navigation to the DNS editor, in plain words. */
  steps: string[];
  /** Host-specific traps (proxy, TTL, @, priority field…). */
  notes: string[];
};

const addAll = "Add every record in the table below, exactly as shown, then come back and press Check all DNS.";

export const REGISTRARS: Registrar[] = [
  {
    id: "cloudflare",
    name: "Cloudflare",
    region: "Global",
    dnsUrl: "https://dash.cloudflare.com/",
    hostStyle: "full",
    steps: ["Open the Cloudflare dashboard and select your root domain (the zone).", "Go to DNS → Records → Add record.", addAll],
    notes: [
      "Set Proxy status to DNS only (grey cloud) on every Replay record — proxied DKIM CNAMEs do not verify.",
      "TTL: leave Auto. Cloudflare accepts the full host name shown here.",
    ],
  },
  {
    id: "godaddy",
    name: "GoDaddy",
    region: "Global / US",
    dnsUrl: "https://dcc.godaddy.com/control/portfolio",
    hostStyle: "relative",
    steps: ["Open My Products, find your root domain, choose DNS (or Manage DNS).", "Use Add New Record for each row below.", addAll],
    notes: [
      "Host is relative to your root domain — paste it exactly as shown, do not add the domain again.",
      "MX: priority 10 goes in the Priority field, the value is the mail server only.",
      "TTL: 1 hour (3600) is fine.",
    ],
  },
  {
    id: "namecheap",
    name: "Namecheap",
    region: "Global",
    dnsUrl: "https://ap.www.namecheap.com/domains/list/",
    hostStyle: "relative",
    steps: ["Domain List → Manage next to your root domain → Advanced DNS tab.", "Add New Record for each row below, then Save All Changes.", addAll],
    notes: [
      "Host is relative — paste exactly as shown (@ means the root domain itself).",
      "If a default parking/CNAME record conflicts with a host below, remove the default first.",
      "TTL: Automatic is fine.",
    ],
  },
  {
    id: "route53",
    name: "Amazon Route 53",
    region: "Global / AWS",
    dnsUrl: "https://console.aws.amazon.com/route53/v2/hostedzones",
    hostStyle: "full",
    steps: ["Open Route 53 → Hosted zones → your root domain zone.", "Create record for each row below (Simple routing).", addAll],
    notes: [
      "Record name is the full host shown here. TXT values: Route 53 adds the quotes for you — paste without quotes.",
      "MX value must include the priority: 10 followed by the mail server.",
      "TTL: 3600.",
    ],
  },
  {
    id: "squarespace",
    name: "Squarespace Domains (ex-Google Domains)",
    region: "Global",
    dnsUrl: "https://account.squarespace.com/domains",
    hostStyle: "relative",
    steps: ["Open Squarespace Domains, select your root domain → DNS → DNS Settings.", "Add each record under Custom records.", addAll],
    notes: [
      "Host is relative to the root domain (@ = root). Paste exactly as shown.",
      "Domains moved from Google Domains keep the same records — edit them here, not in Google.",
    ],
  },
  {
    id: "hostinger",
    name: "Hostinger",
    region: "Global / South Asia / EU",
    dnsUrl: "https://hpanel.hostinger.com/domains",
    hostStyle: "relative",
    steps: ["hPanel → Domains → your root domain → DNS / Nameservers → DNS records.", "Add record for each row below.", addAll],
    notes: ["Name is relative to the root domain (@ = root).", "TTL: leave the default (14400 or 3600)."],
  },
  {
    id: "porkbun",
    name: "Porkbun",
    region: "Global",
    dnsUrl: "https://porkbun.com/account/domainsSpeedy",
    hostStyle: "relative",
    steps: ["Domain Management → Details next to your root domain → DNS Records → Edit.", "Add each record below and save.", addAll],
    notes: ["Host is relative (@ = root).", "Delete Porkbun's default parking records if they clash with a host below."],
  },
  {
    id: "namecom",
    name: "Name.com",
    region: "Global / US",
    dnsUrl: "https://www.name.com/account/domains",
    hostStyle: "relative",
    steps: ["My Domains → your root domain → DNS Records (Manage DNS Records).", "Add each record below.", addAll],
    notes: ["Host is relative to the root domain (@ = root).", "MX priority goes in its own field: 10."],
  },
  {
    id: "ionos",
    name: "IONOS",
    region: "EU / Global",
    dnsUrl: "https://my.ionos.com/domains",
    hostStyle: "relative",
    steps: ["Domains & SSL → your root domain → DNS.", "Add record for each row below.", addAll],
    notes: ["Host name is relative (@ = root).", "Do not edit IONOS mail records on the root — Replay records sit on your sending subdomain."],
  },
  {
    id: "ovhcloud",
    name: "OVHcloud",
    region: "EU / Global",
    dnsUrl: "https://www.ovh.com/manager/",
    hostStyle: "relative",
    steps: ["Web Cloud → Domain names → your root domain → DNS zone tab.", "Add an entry for each row below, then confirm the zone update.", addAll],
    notes: ["Sub-domain field is relative (empty/@ = root).", "OVH may ask to confirm overwriting — only overwrite a record with the same host and type."],
  },
  {
    id: "gandi",
    name: "Gandi",
    region: "EU / Global",
    dnsUrl: "https://admin.gandi.net/domain",
    hostStyle: "relative",
    steps: ["Domain → your root domain → DNS Records tab.", "Add each record below (or paste the zone file via Zone file records).", addAll],
    notes: ["Name is relative (@ = root).", "Gandi accepts the downloadable zone file from this page."],
  },
  {
    id: "spaceship",
    name: "Spaceship",
    region: "Global",
    dnsUrl: "https://www.spaceship.com/application/domain-list-application/",
    hostStyle: "relative",
    steps: ["Domain List → your root domain → Advanced DNS.", "Add each record below.", addAll],
    notes: ["Host is relative (@ = root)."],
  },
  {
    id: "dynadot",
    name: "Dynadot",
    region: "Global",
    dnsUrl: "https://www.dynadot.com/account/domain/setting/dns.html",
    hostStyle: "relative",
    steps: ["My Domains → your root domain → DNS Settings → Dynadot DNS.", "Add each record below and save.", addAll],
    notes: ["Subdomain/host is relative (@ = root).", "Switch DNS type to Dynadot DNS first if it is parked/forwarding."],
  },
  {
    id: "hover",
    name: "Hover",
    region: "US / CA",
    dnsUrl: "https://www.hover.com/control_panel",
    hostStyle: "relative",
    steps: ["Select your root domain → DNS tab → Add A Record (choose the type).", addAll],
    notes: ["Hostname is relative (@ = root)."],
  },
  {
    id: "cpanel",
    name: "cPanel hosting (Bluehost, HostGator, local hosts…)",
    region: "Global / local hosting",
    dnsUrl: "https://www.cpanel.net/",
    hostStyle: "full",
    steps: ["Open cPanel for your root domain → Zone Editor.", "Manage → Add Record for each row below. Use your own host's cPanel link, not cpanel.net.", addAll],
    notes: [
      "Zone Editor wants the full host name shown here (it may add the trailing dot itself).",
      "If DNS is managed at your registrar instead, add the records there — only one place controls DNS.",
    ],
  },
  {
    id: "other",
    name: "Other registrar / DNS host",
    region: "Anywhere",
    dnsUrl: "",
    hostStyle: "relative",
    steps: [
      "Sign in where your domain's DNS is managed — that is the registrar, or the host your nameservers point to.",
      "Find DNS / Zone / Advanced DNS for your root domain and add each record below.",
      addAll,
    ],
    notes: [
      "Hosts below are relative to your root domain (@ = root). If your host rejects a relative name, use the full host from Copy all.",
      "Only the nameserver owner controls DNS — records added anywhere else never verify.",
    ],
  },
];

export const registrarById = (id: string): Registrar =>
  REGISTRARS.find((r) => r.id === id) ?? REGISTRARS[REGISTRARS.length - 1]!;

const SECOND_LEVEL = new Set(["co", "com", "org", "net", "ac", "gov", "edu", "or", "ne", "go"]);

/** Best-guess DNS zone (root domain) for a sending domain.
 * tx.example.com → example.com · tx.cyber.bd → cyber.bd ·
 * mail.example.co.uk → example.co.uk. Editable in the UI — delegated
 * sub-zones are real, so the guess is never forced. */
export function guessZone(domain: string): string {
  const labels = domain.trim().toLowerCase().replace(/\.$/, "").split(".").filter(Boolean);
  if (labels.length <= 2) return labels.join(".");
  const tld = labels[labels.length - 1]!;
  const sld = labels[labels.length - 2]!;
  if (tld.length === 2 && SECOND_LEVEL.has(sld) && labels.length >= 3)
    return labels.slice(-3).join(".");
  return labels.slice(-2).join(".");
}

export const isZoneOf = (zone: string, domain: string) =>
  domain === zone || domain.endsWith(`.${zone}`);

/** Host as the registrar wants it: relative to the zone (@ = zone root)
 * or full. A name outside the zone always stays full. */
export function hostForRegistrar(name: string, zone: string, style: HostStyle): string {
  if (style === "full") return name;
  if (name === zone) return "@";
  if (name.endsWith(`.${zone}`)) return name.slice(0, -(zone.length + 1));
  return name;
}

export type RecordRow = DnsRecord & {
  host: string;
  fullHost: string;
  ttl: string;
  label: string;
};

const PURPOSE_LABEL: Record<string, string> = {
  ownership: "Ownership — proves you control the domain",
  spf: "SPF — who may send for this domain",
  dmarc: "DMARC — spoofing policy (monitor-only to start)",
  "mail-from": "MAIL FROM — bounce handling",
  "mail-from-spf": "MAIL FROM SPF",
  dkim: "DKIM — signs every message",
};

export function recordRows(
  records: DnsRecord[],
  zone: string,
  registrar: Registrar,
): RecordRow[] {
  return records.map((r) => ({
    ...r,
    host: hostForRegistrar(r.name, zone, registrar.hostStyle),
    fullHost: r.name,
    ttl: registrar.id === "cloudflare" ? "Auto" : "3600",
    label: PURPOSE_LABEL[r.purpose] ?? r.purpose,
  }));
}

/** Plain-text copy of the whole set (full hosts — works anywhere). */
export function copyAllText(domain: string, rows: RecordRow[]): string {
  const lines = rows.map(
    (r) =>
      `${r.type}\t${r.fullHost}\t${r.priority ? `${r.priority} ` : ""}${r.value}\tTTL ${r.ttl}\t${r.label}`,
  );
  return [`Replay DNS records for ${domain}`, "Type\tHost\tValue\tTTL\tPurpose", ...lines].join("\n");
}

/** BIND zone-file fragment for hosts that import one (Gandi, OVH, cPanel…). */
export function zoneFileText(domain: string, rows: RecordRow[]): string {
  const lines = rows.map((r) => {
    const value = r.type === "TXT" ? `"${r.value}"` : `${r.value}.`;
    const prio = r.type === "MX" ? `${r.priority ?? 10} ` : "";
    return `${r.fullHost}. 3600 IN ${r.type} ${prio}${value}`;
  });
  return [`; Replay DNS records for ${domain}`, ...lines, ""].join("\n");
}

export type ConnectionState = {
  ownership: boolean;
  dkim: boolean;
  mailFrom: boolean;
  unlocked: boolean;
  checked: boolean;
};

/** Guided progress: 1 add → 2 publish → 3 ownership → 4 DKIM/MAIL FROM → 5 send. */
export function connectionProgress(s: ConnectionState) {
  const steps = [
    { id: "add", label: "Add domain", done: true },
    { id: "publish", label: "Publish DNS records", done: s.ownership || s.dkim || s.mailFrom },
    { id: "ownership", label: "Ownership verified", done: s.ownership },
    { id: "dkim", label: "DKIM + MAIL FROM verified", done: s.dkim && s.mailFrom },
    { id: "send", label: "Sending unlocked — send a test", done: s.unlocked },
  ];
  const done = steps.filter((x) => x.done).length;
  const next = steps.find((x) => !x.done) ?? null;
  return { steps, percent: Math.round((done / steps.length) * 100), next };
}

export function troubleshooting(s: ConnectionState): string[] {
  if (s.unlocked) return ["Sending is unlocked. Send a test email, then create an API key."];
  const tips: string[] = [];
  if (!s.checked)
    tips.push("Press Check all DNS after publishing — Replay reads live DNS and SES status, nothing is guessed.");
  if (!s.ownership)
    tips.push(
      "Ownership TXT not seen yet: check the host is _replay plus your sending subdomain (not _replay at the root), the value starts replay-verify=, and there are no extra quotes or spaces. DNS can take minutes to a few hours.",
    );
  if (s.ownership && !s.dkim)
    tips.push(
      "DKIM pending: all three CNAMEs must exist and be DNS-only (no proxy/orange cloud on Cloudflare). A CNAME cannot sit next to another record with the same host.",
    );
  if (s.ownership && !s.mailFrom)
    tips.push(
      "MAIL FROM pending: the MX record goes on mail.<your sending domain> with priority 10, plus its SPF TXT on the same host. Do not touch your root domain's MX — receiving mail stays untouched.",
    );
  tips.push(
    "One SPF record per host only. If that host already has an SPF TXT, merge include:amazonses.com into it instead of adding a second SPF record.",
    "Records must live where your nameservers point. If you moved DNS to Cloudflare/Route 53, adding them at the registrar does nothing.",
  );
  return tips;
}
