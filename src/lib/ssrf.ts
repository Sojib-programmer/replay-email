/**
 * Webhook SSRF guard (P0, 21 Dec 2026 audit).
 *
 * Hostname shape checks (webhookUrlSchema) are not enough: a public name
 * can resolve to a private/link-local address. Before every webhook POST
 * we resolve A/AAAA over DNS-over-HTTPS and refuse if ANY answer is not a
 * public unicast address (mixed public+private answers are a rebinding
 * signal, so one bad answer blocks the send). Redirects stay manual in
 * the dispatcher, so a 3xx cannot bounce us to an internal target.
 *
 * Residual risk, stated plainly: check-then-fetch is still TOCTOU — DNS
 * could change between our lookup and the platform's own resolution.
 * Closing that fully needs connect-to-validated-IP with SNI/Host pinning,
 * which the Workers fetch API does not expose (and TCP connect() cannot
 * reach Cloudflare-fronted receivers). This guard removes the practical
 * attack (register name -> private IP) and fails closed.
 *
 * The race itself is closed below us, at the connection: the hosting edge
 * refuses fetch() to IP literals and to hostnames that resolve to private,
 * loopback, link-local, broadcast or internal ranges at request time
 * (Cloudflare docs, "Outbound fetch() IP protections"). Keep this guard
 * anyway: it is what protects any non-edge runtime (dev, self-hosted).
 */

function ipv4Parts(ip: string): number[] | null {
  const parts = ip.split(".");
  if (parts.length !== 4) return null;
  const nums = parts.map((p) => (/^\d{1,3}$/.test(p) ? Number(p) : NaN));
  return nums.every((n) => Number.isInteger(n) && n >= 0 && n <= 255) ? nums : null;
}

export function isPublicIpv4(ip: string): boolean {
  const p = ipv4Parts(ip);
  if (!p) return false;
  const [a, b, c] = p as [number, number, number, number];
  if (a === 0 || a === 10 || a === 127) return false; // this-net, private, loopback
  if (a === 100 && b >= 64 && b <= 127) return false; // CGNAT 100.64/10
  if (a === 169 && b === 254) return false; // link-local (cloud metadata)
  if (a === 172 && b >= 16 && b <= 31) return false; // private 172.16/12
  if (a === 192 && b === 168) return false; // private
  if (a === 192 && b === 0 && (c === 0 || c === 2)) return false; // 192.0.0/24, TEST-NET-1
  if (a === 192 && b === 88 && c === 99) return false; // 6to4 relay (deprecated)
  if (a === 198 && (b === 18 || b === 19)) return false; // benchmarking 198.18/15
  if (a === 198 && b === 51 && c === 100) return false; // TEST-NET-2
  if (a === 203 && b === 0 && c === 113) return false; // TEST-NET-3
  if (a >= 224) return false; // multicast + reserved + broadcast
  return true;
}

export function isPublicIpv6(ip: string): boolean {
  const addr = ip.toLowerCase().replace(/^\[|\]$/g, "").split("%")[0]!;
  // IPv4-mapped/compatible: judge the embedded IPv4.
  const mapped = /^(?:::ffff:|::)(\d+\.\d+\.\d+\.\d+)$/.exec(addr);
  if (mapped) return isPublicIpv4(mapped[1]!);
  if (addr === "::" || addr === "::1") return false; // unspecified, loopback
  const head = addr.split(":").filter(Boolean);
  if (!head.length) return false;
  const first = parseInt(head[0]!, 16);
  if (Number.isNaN(first)) return false;
  if ((first & 0xfe00) === 0xfc00) return false; // fc00::/7 unique-local
  if ((first & 0xffc0) === 0xfe80) return false; // fe80::/10 link-local
  if ((first & 0xff00) === 0xff00) return false; // ff00::/8 multicast
  if (first === 0x0100) return false; // 100::/64 discard-only (first hextet 0100)
  if (first === 0x2001 && parseInt(head[1] ?? "0", 16) === 0x0db8) return false; // documentation
  if (first === 0x0064 && parseInt(head[1] ?? "0", 16) === 0xff9b) return false; // NAT64 well-known
  // Only global unicast 2000::/3 is public; everything else is special.
  return (first & 0xe000) === 0x2000;
}

export function isPublicIp(ip: string): boolean {
  return ip.includes(":") ? isPublicIpv6(ip) : isPublicIpv4(ip);
}

export type HostResolver = (hostname: string) => Promise<string[]>;

type DohAnswer = { type?: number; data?: string };

async function dohQuery(
  fetchFn: typeof fetch,
  name: string,
  type: "A" | "AAAA",
): Promise<DohAnswer[]> {
  const res = await fetchFn(
    `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(name)}&type=${type}`,
    { headers: { accept: "application/dns-json" }, signal: AbortSignal.timeout(5000) },
  );
  if (!res.ok) throw new Error(`DNS lookup failed [${res.status}]`);
  const payload = (await res.json()) as { Answer?: DohAnswer[] };
  return payload.Answer ?? [];
}

/** Resolves A+AAAA via DoH, following CNAMEs (depth-capped). Never cached:
 *  a cached "public" answer would let a host switch to a private address
 *  and skip the check on later attempts. */
export function createDohResolver(fetchFn: typeof fetch = fetch): HostResolver {
  const resolve = async (hostname: string, depth: number): Promise<string[]> => {
    if (depth > 3) throw new Error("CNAME chain too deep");
    const [a, aaaa] = await Promise.all([
      dohQuery(fetchFn, hostname, "A"),
      dohQuery(fetchFn, hostname, "AAAA"),
    ]);
    const ips = [...a, ...aaaa]
      .filter((r) => r.type === 1 || r.type === 28)
      .map((r) => (r.data ?? "").trim())
      .filter(Boolean);
    if (ips.length) return ips;
    const cname = [...a, ...aaaa].find((r) => r.type === 5)?.data?.replace(/\.$/, "");
    if (cname) return resolve(cname, depth + 1);
    return [];
  };
  return (hostname) => resolve(hostname, 0);
}

/**
 * Throws unless the URL is https, has no credentials, and every resolved
 * address is public. Fail closed: resolver errors and empty answers block.
 */
export async function assertPublicWebhookUrl(
  rawUrl: string,
  resolveHost: HostResolver,
): Promise<void> {
  const url = new URL(rawUrl);
  if (url.protocol !== "https:") throw new Error("webhook URL must be https");
  if (url.username || url.password) throw new Error("webhook URL must not carry credentials");
  const host = url.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host.endsWith(".home.arpa")
  )
    throw new Error("webhook host is not public");
  // Literal IPs never reach DNS; judge them directly (schema also blocks).
  if (/^[\d.]+$/.test(host) || host.includes(":")) {
    if (!isPublicIp(host)) throw new Error("webhook IP is not public");
    return;
  }
  const ips = await resolveHost(host);
  if (!ips.length) throw new Error("webhook host did not resolve");
  if (ips.some((ip) => !isPublicIp(ip)))
    throw new Error("webhook host resolves to a non-public address");
}
