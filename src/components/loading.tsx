import { useRouter } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

/**
 * Top gradient progress bar for route changes.
 * Starts on navigation, trickles while the route loads, completes and
 * fades on resolve. Purely visual (aria-hidden); never delays navigation.
 */
export function RouteProgress() {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "loading" | "done">("idle");
  const [width, setWidth] = useState(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const clear = () => {
      timers.current.forEach((t) => window.clearTimeout(t));
      timers.current = [];
    };
    const offStart = router.subscribe("onBeforeNavigate", (event) => {
      if (!event.pathChanged) return;
      clear();
      setState("loading");
      setWidth(18);
      // Trickle toward 90% while loading; completion jumps to 100%.
      [42, 63, 78, 88].forEach((w, i) => {
        timers.current.push(window.setTimeout(() => setWidth(w), 180 * (i + 1)));
      });
    });
    const offDone = router.subscribe("onResolved", () => {
      setState((prev) => {
        if (prev !== "loading") return prev;
        clear();
        setWidth(100);
        timers.current.push(
          window.setTimeout(() => {
            setState("idle");
            setWidth(0);
          }, 260),
        );
        return "done";
      });
    });
    return () => {
      clear();
      offStart();
      offDone();
    };
  }, [router]);

  if (state === "idle") return null;
  return (
    <div aria-hidden="true" className="route-progress-track">
      <div
        className="route-progress-bar"
        style={{ width: `${width}%`, opacity: state === "done" ? 0 : 1 }}
      />
    </div>
  );
}

/**
 * Branded splash for the initial page load only (root mounts once).
 * CSS-driven: fades out by ~300ms, pointer-events none so it never blocks
 * interaction, content stays in the DOM for SEO, hidden entirely under
 * prefers-reduced-motion.
 */
export function SplashLoader() {
  return (
    <div aria-hidden="true" className="splash-loader">
      <span className="splash-mark" style={{ display: "inline-flex", alignItems: "center", gap: "0.9rem" }}>
        <img src="/logo-icon.svg" alt="" width={64} height={64} decoding="async" className="h-12 w-12 object-contain" />
        <img
          src="/logo-wordmark-black.svg"
          alt=""
          width={856}
          height={176}
          decoding="async"
          className="h-10 w-auto object-contain"
        />
      </span>
      <span className="splash-bar">
        <span className="splash-bar-fill" />
      </span>
    </div>
  );
}
