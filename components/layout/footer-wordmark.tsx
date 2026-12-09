"use client";

/**
 * Alt bilgideki dev "pati rehberi" yazısı (21st.dev "Wordmark Reveal Footer" fikrinden, sadeleştirilmiş).
 * - Tek satır; yazı kabın (footer'ın tam genişliği, kenarlardan ~24 px) genişliğini soldan sağa neredeyse tam doldurur, leading-none.
 * - Footer'ın en altına oturur; yalnızca üst ~%70'i görünür, gerisi footer'ın alt kenarında kesilir. Üst kısım ve i noktası kesilmez:
 *   yazının gerçek mürekkep sınırları (canvas measureText) ölçülür, kap tam o üst sınırdan başlar.
 * - Kaydırınca hafifçe aşağıdan yukarı + opaklıkla belirir; prefers-reduced-motion açıksa animasyon yok.
 * JS yokken veya ölçüm öncesinde em tabanlı tahmini değerler kullanılır.
 */
import { useLayoutEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";

const COLOR = "#FFFFFF";
const TRACKING = -0.04; // em
const FILL = 0.995; // kabın genişliğinin bu kadarını kapla
const VISIBLE = 0.7; // yazının görünen kısmı (üst ~%70; p kuyruğu ve yuvarlakların altı kesilir)

/** Ölçüm öncesi tahmin (JS yokken). */
// Outfit 800'de "pati rehberi" (-0.04em): mürekkep genişliği ~5.01em, yüksekliği ~0.94em, leading-none satırda
// mürekkebin üstü ~0.14em. Kenarlardan 24 px boşlukla genişliğe sığan boyut.
const FALLBACK = { fontSize: "calc((100vw - 48px) / 5.04)", top: 0.14, visible: 0.66 };

type Metrics = { fontPx: number; top: number; visible: number };

export function FooterWordmark({ text }: { text: string }) {
  const reduce = useReducedMotion() ?? false;
  const boxRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const [m, setM] = useState<Metrics | null>(null);

  useLayoutEffect(() => {
    const box = boxRef.current;
    const el = textRef.current;
    if (!box || !el) return;
    const ctx = document.createElement("canvas").getContext("2d");
    if (!ctx) return;

    const measure = () => {
      const style = getComputedStyle(el);
      const ref = 100;
      ctx.font = `${style.fontWeight} ${ref}px ${style.fontFamily}`;
      // Harf aralığı genişliğe dahil olsun.
      if ("letterSpacing" in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${TRACKING * ref}px`;
      const t = ctx.measureText(text);
      const inkWidth = t.actualBoundingBoxLeft + t.actualBoundingBoxRight || t.width;
      if (!inkWidth) return;
      const fontPx = (box.clientWidth * FILL * ref) / inkWidth;
      const k = fontPx / ref;
      // leading-none satırında taban çizgisinin satır üstüne uzaklığı: yarı boşluk + font yükselimi.
      const fontAscent = t.fontBoundingBoxAscent ?? t.actualBoundingBoxAscent;
      const fontDescent = t.fontBoundingBoxDescent ?? t.actualBoundingBoxDescent;
      const baseline = (ref - (fontAscent + fontDescent)) / 2 + fontAscent;
      const inkTop = baseline - t.actualBoundingBoxAscent; // i noktasının üstü
      const inkHeight = t.actualBoundingBoxAscent + t.actualBoundingBoxDescent;
      const next = { fontPx, top: inkTop * k, visible: inkHeight * VISIBLE * k };
      setM((prev) =>
        prev && Math.abs(prev.fontPx - next.fontPx) < 0.5 && Math.abs(prev.visible - next.visible) < 0.5 ? prev : next,
      );
    };

    measure();
    document.fonts?.ready.then(measure).catch(() => undefined);
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    return () => observer.disconnect();
  }, [text]);

  const fontSize = m ? `${m.fontPx}px` : FALLBACK.fontSize;
  const height = m ? `${m.visible}px` : `${FALLBACK.visible}em`;
  const marginTop = m ? `${-m.top}px` : `${-FALLBACK.top}em`;

  return (
    <div
      ref={boxRef}
      role="img"
      aria-label={text}
      // Kesim burada: kap yazının görünen kısmı kadar yüksek, fazlası footer'ın alt kenarında gizlenir.
      className="w-full select-none overflow-hidden"
      style={{ fontSize, height }}
    >
      <motion.span
        ref={textRef}
        aria-hidden="true"
        initial={reduce ? false : { opacity: 0, y: "0.12em" }}
        whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.8, ease: [0.2, 0.8, 0.2, 1] }}
        className="block whitespace-nowrap text-center font-display font-extrabold leading-none"
        style={{ color: COLOR, marginTop, letterSpacing: `${TRACKING}em` }}
      >
        {text}
      </motion.span>
    </div>
  );
}
