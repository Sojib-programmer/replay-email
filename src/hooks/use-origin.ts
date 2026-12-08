import { useEffect, useState } from "react";

// The API base shown in snippets: the origin the visitor is on, once known.
export function useOrigin(fallback = "https://replay.email") {
  const [origin, setOrigin] = useState(fallback);
  useEffect(() => setOrigin(window.location.origin), []);
  return origin;
}
