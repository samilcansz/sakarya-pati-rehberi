"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Kaydırınca hafifçe belirme. Sadece ekranın altında kalan içerik gizlenir ve görünür alana
 * girince belirir; JavaScript yoksa, IntersectionObserver desteklenmiyorsa veya
 * prefers-reduced-motion açıksa hiçbir şey gizlenmez.
 */
export function Reveal({ children, className = "", delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.92) return; // zaten görünüyor

    el.dataset.hidden = "true";
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.dataset.hidden = "false";
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      el.dataset.hidden = "false";
    };
  }, []);

  return (
    <div ref={ref} className={`reveal ${className}`} style={delay ? { transitionDelay: `${delay}ms` } : undefined}>
      {children}
    </div>
  );
}
