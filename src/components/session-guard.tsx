import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import {
  SESSION_CHANNEL,
  SESSION_START_KEY,
  decodeJwtClaims,
  evaluateSession,
  sessionStartMs,
} from "@/lib/session-guard";

type SessionMessage =
  | { type: "activity"; at: number }
  | { type: "logout"; reason: "timeout" | "absolute" | "manual" };

/** Tell other dashboard tabs this tab signed out (manual sign-out path). */
export function broadcastSessionLogout(reason: "timeout" | "absolute" | "manual") {
  try {
    const channel = new BroadcastChannel(SESSION_CHANNEL);
    channel.postMessage({ type: "logout", reason } satisfies SessionMessage);
    channel.close();
  } catch {
    // BroadcastChannel unsupported: other tabs expire on their own timers.
  }
}

/**
 * Idle + absolute session lifetime guard for the dashboard.
 * 30 minutes idle (2-minute countdown warning), 12 hours absolute.
 * Activity and logout sync across tabs via BroadcastChannel.
 */
export function SessionGuard({
  onExpire,
}: {
  onExpire: (reason: "timeout" | "absolute" | "manual") => void;
}) {
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const lastActivityRef = useRef(Date.now());
  const sessionStartRef = useRef(Date.now());
  const expiredRef = useRef(false);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;

  useEffect(() => {
    let cancelled = false;

    void supabase.auth
      .getSession()
      .then(({ data }) => {
        if (cancelled || !data.session) return;
        const userId = data.session.user.id;
        let stored: { userId: string; start: number } | null = null;
        try {
          const raw = localStorage.getItem(SESSION_START_KEY);
          if (raw) stored = JSON.parse(raw) as { userId: string; start: number };
        } catch {
          stored = null;
        }
        const start = sessionStartMs(
          decodeJwtClaims(data.session.access_token),
          stored,
          userId,
          Date.now(),
        );
        sessionStartRef.current = start;
        try {
          localStorage.setItem(SESSION_START_KEY, JSON.stringify({ userId, start }));
        } catch {
          // Storage unavailable: absolute cap counts from this tab load.
        }
      })
      .catch(() => {});

    const expire = (reason: "timeout" | "absolute" | "manual") => {
      if (expiredRef.current) return;
      expiredRef.current = true;
      if (reason !== "manual") broadcastSessionLogout(reason);
      try {
        localStorage.removeItem(SESSION_START_KEY);
      } catch {
        // ignore
      }
      onExpireRef.current(reason);
    };

    let channel: BroadcastChannel | null = null;
    try {
      channel = new BroadcastChannel(SESSION_CHANNEL);
      channelRef.current = channel;
      channel.onmessage = (event: MessageEvent<SessionMessage>) => {
        const msg = event.data;
        if (msg.type === "activity") {
          lastActivityRef.current = Math.max(lastActivityRef.current, msg.at);
        } else if (msg.type === "logout") {
          expire(msg.reason);
        }
      };
    } catch {
      channel = null;
    }

    let lastBroadcast = 0;
    const onActivity = () => {
      const now = Date.now();
      lastActivityRef.current = now;
      if (now - lastBroadcast > 5000) {
        lastBroadcast = now;
        try {
          channelRef.current?.postMessage({ type: "activity", at: now } satisfies SessionMessage);
        } catch {
          // ignore
        }
      }
    };
    const events = ["pointerdown", "keydown", "scroll", "touchstart"] as const;
    for (const name of events) window.addEventListener(name, onActivity, { passive: true });

    const timer = window.setInterval(() => {
      const verdict = evaluateSession({
        now: Date.now(),
        lastActivity: lastActivityRef.current,
        sessionStart: sessionStartRef.current,
      });
      if (verdict.state === "expired") expire(verdict.reason);
      else setSecondsLeft(verdict.state === "warn" ? verdict.secondsLeft : null);
    }, 1000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      for (const name of events) window.removeEventListener(name, onActivity);
      channel?.close();
      channelRef.current = null;
    };
  }, []);

  if (secondsLeft === null) return null;

  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 px-4 backdrop-blur-sm"
      role="presentation"
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="session-warning-title"
        aria-describedby="session-warning-body"
        className="glass-card w-full max-w-md rounded-3xl border px-7 py-6 shadow-2xl"
      >
        <h2 id="session-warning-title" className="text-xl font-extrabold tracking-tight">
          Still there?
        </h2>
        <p id="session-warning-body" className="mt-2 text-sm leading-relaxed text-muted-foreground">
          For your security, Replay signs you out after 30 minutes without activity. You will be
          signed out in{" "}
          <strong aria-live="polite">
            {minutes}:{String(seconds).padStart(2, "0")}
          </strong>
          .
        </p>
        <Button
          size="lg"
          className="mt-5 w-full"
          autoFocus
          onClick={() => {
            lastActivityRef.current = Date.now();
            setSecondsLeft(null);
            try {
              channelRef.current?.postMessage({
                type: "activity",
                at: lastActivityRef.current,
              } satisfies SessionMessage);
            } catch {
              // ignore
            }
          }}
        >
          Stay signed in
        </Button>
      </div>
    </div>
  );
}
