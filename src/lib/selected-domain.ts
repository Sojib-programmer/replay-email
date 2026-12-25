import { useCallback, useEffect, useState } from "react";

/** One selected sending domain shared by Mailbox + Email activity.
 * Stored by domain id in localStorage; validated against the
 * account's verified domains on every render, so a deleted or
 * unverified domain silently falls back to the newest verified one. */
export const SELECTED_DOMAIN_KEY = "replay:selected-domain-id";

export function resolveSelectedDomainId(
  storedId: string | null,
  verifiedDomains: readonly { id: string }[],
): string {
  if (storedId && verifiedDomains.some((d) => d.id === storedId)) return storedId;
  return verifiedDomains[0]?.id ?? "";
}

export function useSelectedDomain(verifiedDomains: readonly { id: string }[]) {
  const [storedId, setStoredId] = useState<string | null>(null);
  useEffect(() => {
    try {
      setStoredId(window.localStorage.getItem(SELECTED_DOMAIN_KEY));
    } catch {
      setStoredId(null);
    }
    const onStorage = (e: StorageEvent) => {
      if (e.key === SELECTED_DOMAIN_KEY) setStoredId(e.newValue);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  const setDomainId = useCallback((id: string) => {
    setStoredId(id);
    try {
      window.localStorage.setItem(SELECTED_DOMAIN_KEY, id);
    } catch {
      /* private mode: selection still applies this session */
    }
  }, []);
  return [resolveSelectedDomainId(storedId, verifiedDomains), setDomainId] as const;
}
