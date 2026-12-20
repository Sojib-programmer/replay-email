import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

/** Subtle premium scroll reveal: fade + 14px rise, once.
 *  No-JS / reduced-motion / no IntersectionObserver = content simply visible.
 *  Arming happens in an effect, so SSR HTML is never hidden. */
export function Reveal({
  children,
  delay = 0,
  className = "",
  as: Tag = "div",
  id,
  "aria-label": ariaLabel,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  as?: "div" | "section" | "article" | "li";
  id?: string;
  "aria-label"?: string;
}) {
  const ref = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !("IntersectionObserver" in window)
    ) {
      el.classList.add("is-in");
      return;
    }
    el.classList.add("premium-reveal-armed");
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            el.classList.add("is-in");
            io.disconnect();
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const style = { "--reveal-delay": `${delay}ms` } as CSSProperties;
  return (
    // @ts-expect-error polymorphic tag with ref
    <Tag ref={ref} id={id} aria-label={ariaLabel} className={`premium-reveal ${className}`} style={style}>
      {children}
    </Tag>
  );
}
