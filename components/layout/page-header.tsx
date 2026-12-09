import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { PawIcon } from "@/components/icons/paw";

/**
 * Her sayfanın üst bölümü. Üst menü sabit konumlu ve yüzen bir kart olduğu için sayfa içeriği sayfanın en üstünden
 * başlar (app/layout.tsx'te üst boşluk yok); bu bölüm sayfanın en üstüne oturur, menü onun üstünde yüzer.
 * İçerik menünün altında kalsın diye üst boşluk `--nav-offset` + ek boşluktur.
 *
 * - Varsayılan: açık yeşil → beyaz → açık turuncu geçişli zemin, isteğe bağlı eyebrow, büyük başlık, kısa giriş.
 * - `compact`: form, giriş ve panel sayfaları için daha küçük başlık ve daha az boşluk.
 * - `image`: tam genişlik fotoğraflı üst bölüm (sol tarafta koyu geçiş, beyaz yazı; ana sayfa hero'su gibi).
 * - `back`: başlığın üstünde geri bağlantısı. Başlık vermeden yalnızca geri bağlantısı da kullanılabilir (detay sayfaları).
 * - `overlap`: alt boşluk büyür; altındaki içerik negatif margin ile bu bölümün üstüne biner (Veterinerler).
 */
type Width = "6xl" | "4xl" | "3xl" | "2xl" | "md";
const WIDTH: Record<Width, string> = {
  "6xl": "max-w-6xl",
  "4xl": "max-w-4xl",
  "3xl": "max-w-3xl",
  "2xl": "max-w-2xl",
  md: "max-w-md",
};

export function PageHeader({
  title,
  eyebrow,
  children,
  back,
  actions,
  width = "6xl",
  compact = false,
  overlap = false,
  image,
}: {
  title?: string;
  eyebrow?: string;
  children?: ReactNode;
  back?: { href: string; label: string };
  actions?: ReactNode;
  width?: Width;
  compact?: boolean;
  overlap?: boolean;
  image?: { src: string; alt: string; position?: string };
}) {
  if (image) {
    return (
      <header className="relative isolate flex min-h-[60vh] items-end overflow-hidden bg-forest">
        <Image
          src={image.src}
          alt={image.alt}
          fill
          priority
          sizes="100vw"
          className="-z-10 object-cover"
          style={{ objectPosition: image.position ?? "center" }}
        />
        {/* Okunurluk: mobilde alttan, geniş ekranda soldan koyu geçiş (yeşil katman yok). */}
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-linear-to-t from-black/70 via-black/40 to-transparent md:bg-linear-to-r md:from-black/65 md:via-black/35 md:to-transparent"
        />
        <div
          className={`mx-auto w-full ${WIDTH[width]} px-4 pb-12 pt-[calc(var(--nav-offset)+3rem)] text-white [text-shadow:0_1px_12px_rgba(0,0,0,0.35)] sm:pb-16`}
        >
          {title && (
            <h1 className="max-w-2xl text-4xl leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">{title}</h1>
          )}
          {children && <div className="mt-4 max-w-xl text-lg leading-relaxed text-white/90">{children}</div>}
        </div>
      </header>
    );
  }

  const space = !title
    ? "pb-2 pt-[calc(var(--nav-offset)+1rem)]"
    : compact
      ? "pb-8 pt-[calc(var(--nav-offset)+1.5rem)] sm:pb-10"
      : overlap
        ? "pb-24 pt-[calc(var(--nav-offset)+2.5rem)] sm:pb-28 sm:pt-[calc(var(--nav-offset)+3.5rem)]"
        : "pb-12 pt-[calc(var(--nav-offset)+2.5rem)] sm:pb-16 sm:pt-[calc(var(--nav-offset)+3.5rem)]";

  return (
    <header className={`relative overflow-hidden ${title ? "bg-linear-to-br from-mint-soft via-white to-peach-light" : ""}`}>
      {title && !compact && (
        <PawIcon className="pointer-events-none absolute -right-6 top-[calc(var(--nav-offset)+1rem)] size-36 rotate-12 text-mint" />
      )}
      <div className={`relative mx-auto flex w-full ${WIDTH[width]} flex-col gap-3 px-4 ${space}`}>
        {back && (
          <Link
            href={back.href}
            className="inline-flex min-h-11 items-center gap-1.5 self-start rounded-full pr-3 font-semibold text-forest hover:underline"
          >
            <ArrowLeft className="size-5" strokeWidth={2} aria-hidden="true" />
            {back.label}
          </Link>
        )}
        {eyebrow && (
          <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-white px-4 py-1 text-sm font-semibold text-forest shadow-soft">
            <PawIcon className="size-4 text-peach" />
            {eyebrow}
          </span>
        )}
        {title && (
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h1
              className={
                compact
                  ? "text-3xl leading-tight tracking-tight sm:text-4xl"
                  : "max-w-3xl text-4xl leading-tight tracking-tight sm:text-5xl"
              }
            >
              {title}
            </h1>
            {actions}
          </div>
        )}
        {children && <div className={`max-w-2xl text-ink-muted ${compact ? "" : "text-lg"}`}>{children}</div>}
      </div>
    </header>
  );
}
