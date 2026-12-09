"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "motion/react";
import { Briefcase, ChevronDown, ChevronRight, Heart, Info, Menu, Search, Stethoscope, User, X, type LucideIcon } from "lucide-react";
import { MENU_IMAGE } from "@/lib/constants";
import { Logo } from "./logo";

/**
 * Sağdaki ana düğme. Giriş yapılmışsa tek bağlantı: bireysel "Hesabım", klinik "Panelim", yönetici "Yönetim".
 * Ziyaretçide (null) "Giriş" açılır menüsü: bireysel ve klinik portalı (CLAUDE.md 5C).
 */
export type NavCta = { href: string; label: string; badge?: number; badgeLabel?: string } | null;

export const GUEST_CTA: NavCta = null;

const LOGIN_OPTIONS: { href: string; label: string; text: string; icon: LucideIcon }[] = [
  { href: "/giris/bireysel", label: "Bireysel giriş", text: "Kayıp ve iş ilanı vermek için", icon: User },
  { href: "/giris/klinik", label: "Klinik girişi", text: "Sahiplendirme ilanı vermek için", icon: Stethoscope },
];

const MAIN_LINKS: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/hakkimizda", label: "Hakkımızda", icon: Info },
  { href: "/rehber", label: "Veterinerler", icon: Stethoscope },
  { href: "/sahiplendirme", label: "Sahiplendirme", icon: Heart },
  { href: "/kayip-ilanlari", label: "Kayıp İlanları", icon: Search },
  { href: "/is-ilanlari", label: "İş İlanları", icon: Briefcase },
];

type MegaLink = { href: string; label: string; badge?: string };

const MORE_COLUMNS: { eyebrow: string; links: MegaLink[] }[] = [
  {
    eyebrow: "Keşfet",
    links: [
      { href: "/blog", label: "Blog" },
      { href: "/haberler", label: "Haberler", badge: "Yeni" },
    ],
  },
  {
    eyebrow: "Proje",
    links: [
      { href: "/hakkimizda#kaynaklar", label: "Kaynaklarımız" },
      { href: "/kvkk", label: "KVKK Aydınlatma Metni" },
    ],
  },
];

const MOBILE_MORE: MegaLink[] = [
  { href: "/blog", label: "Blog" },
  { href: "/haberler", label: "Haberler", badge: "Yeni" },
  { href: "/kvkk", label: "KVKK Aydınlatma Metni" },
];

const EASE = [0.22, 1, 0.36, 1] as const;
const PANEL_MOTION = {
  initial: { height: 0, opacity: 0 },
  animate: { height: "auto", opacity: 1 },
  exit: { height: 0, opacity: 0 },
  transition: { duration: 0.35, ease: EASE },
} as const;

function isActive(pathname: string | null, href: string) {
  if (!pathname) return false;
  const path = href.split("#")[0];
  return pathname === path || pathname.startsWith(`${path}/`);
}

function CtaBadge({ cta }: { cta: NonNullable<NavCta> }) {
  if (!cta.badge) return null;
  return (
    <span className="inline-grid min-w-6 place-items-center rounded-full bg-sun px-1.5 text-sm font-bold text-ink">
      {cta.badge}
      <span className="sr-only"> {cta.badgeLabel ?? "bekleyen"}</span>
    </span>
  );
}

function NewBadge({ children }: { children: string }) {
  return (
    <span className="rounded-full bg-peach px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-ink">{children}</span>
  );
}

/** URL'yi okuyan sürüm. cacheComponents açıkken usePathname bir Suspense sınırı içinde çağrılmalı (site-header.tsx). */
/**
 * "Giriş" seçenekleri (masaüstü açılır menü ve mobil menü aynı sade stili kullanır):
 * küçük "Giriş yap" başlığı, kutusuz ikonlu iki satır, ince çizgi, altında iki küçük bağlantı.
 * Ok tuşları (↑/↓, Home/End) menüdeki bağlantılar arasında gezdirir.
 */
function LoginOptions({ pathname, onNavigate, touch = false }: { pathname: string | null; onNavigate: () => void; touch?: boolean }) {
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
    const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>("a"));
    if (!items.length) return;
    e.preventDefault();
    const i = items.indexOf(document.activeElement as HTMLElement);
    const next =
      e.key === "Home" ? 0
      : e.key === "End" ? items.length - 1
      : e.key === "ArrowDown" ? (i + 1) % items.length
      : (i - 1 + items.length) % items.length;
    items[next]?.focus();
  };
  const smallLink =
    "rounded-md text-[13px] font-medium text-forest underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-green";

  return (
    <div onKeyDown={onKeyDown}>
      <p className="px-3 py-2 text-xs text-ink-muted">Giriş yap</p>
      <ul className="flex flex-col gap-0.5">
        {LOGIN_OPTIONS.map((o) => (
          <li key={o.href}>
            <Link
              href={o.href}
              onClick={onNavigate}
              aria-current={isActive(pathname, o.href) ? "page" : undefined}
              className="group flex min-h-11 items-center gap-3 rounded-[10px] px-3 py-2.5 outline-none transition-colors hover:bg-mint-soft focus-visible:bg-mint-soft focus-visible:ring-2 focus-visible:ring-green/40"
            >
              <o.icon className="size-[18px] shrink-0 text-forest" strokeWidth={1.75} aria-hidden="true" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-[15px] font-medium leading-snug text-forest">{o.label}</span>
                <span className="text-[13px] leading-snug text-ink-muted">{o.text}</span>
              </span>
              <ChevronRight
                className={`size-4 shrink-0 text-forest/70 transition-opacity ${
                  touch ? "opacity-100" : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
                }`}
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </Link>
          </li>
        ))}
      </ul>
      <div className="mx-3 mt-1 border-t border-forest/10" />
      <p className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-3 pb-1.5 pt-2.5 text-[13px] text-ink-muted">
        <span>
          Hesabın yok mu?{" "}
          <Link href="/kayit/bireysel" onClick={onNavigate} className={smallLink}>
            Kayıt ol
          </Link>
        </span>
        <Link href="/kayit/klinik" onClick={onNavigate} className={smallLink}>
          Klinik başvurusu
        </Link>
      </p>
    </div>
  );
}

export function ActiveSiteNav({ cta }: { cta: NavCta }) {
  return <SiteNav cta={cta} pathname={usePathname()} />;
}

/**
 * Yüzen kart görünümlü üst menü. Masaüstünde (xl+) "Diğer" kartı aşağı doğru genişleten mega menü açar;
 * daha dar ekranlarda hamburger aynı kartı genişletir.
 */
export function SiteNav({ cta, pathname }: { cta: NavCta; pathname: string | null }) {
  const [moreOpen, setMoreOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);
  const cardRef = useRef<HTMLDivElement>(null);
  const moreButtonRef = useRef<HTMLButtonElement>(null);
  const loginButtonRef = useRef<HTMLButtonElement>(null);
  const focusFirstOnOpen = useRef(false);
  const focusFirstLoginOnOpen = useRef(false);
  const ids = { more: useId(), login: useId(), mobile: useId() };
  const reduceMotion = useReducedMotion() ?? false;

  // Sayfa değişince menüleri kapat.
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setMoreOpen(false);
    setLoginOpen(false);
    setMobileOpen(false);
  }

  const anyOpen = moreOpen || loginOpen || mobileOpen;
  const closeAll = () => {
    setMoreOpen(false);
    setLoginOpen(false);
    setMobileOpen(false);
  };

  // Sayfanın en üstünde yarı saydam; kaydırılınca (veya menü açıkken okunurluk için) tam beyaz ve daha belirgin gölge.
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const solid = scrolled || anyOpen;

  // Dışarı tıklayınca ve Esc'ye basınca kapat.
  useEffect(() => {
    if (!anyOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (cardRef.current && !cardRef.current.contains(e.target as Node)) closeAll();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (moreOpen) moreButtonRef.current?.focus();
      if (loginOpen) loginButtonRef.current?.focus();
      closeAll();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [anyOpen, moreOpen, loginOpen]);

  // Klavyeyle açıldıysa panel DOM'a girdikten sonra ilk linke odaklan.
  useEffect(() => {
    if (!moreOpen || !focusFirstOnOpen.current) return;
    focusFirstOnOpen.current = false;
    const frame = requestAnimationFrame(() => document.getElementById(ids.more)?.querySelector<HTMLElement>("a")?.focus());
    return () => cancelAnimationFrame(frame);
  }, [moreOpen, ids.more]);

  useEffect(() => {
    if (!loginOpen || !focusFirstLoginOnOpen.current) return;
    focusFirstLoginOnOpen.current = false;
    const frame = requestAnimationFrame(() => document.getElementById(ids.login)?.querySelector<HTMLElement>("a")?.focus());
    return () => cancelAnimationFrame(frame);
  }, [loginOpen, ids.login]);

  const pillClass = (active: boolean) =>
    `flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full px-3 text-[15px] font-semibold 2xl:px-3.5 transition-colors active:scale-95 ${
      active ? "bg-mint text-forest" : "text-ink hover:bg-mint-soft hover:text-forest"
    }`;
  const iconClass = (active: boolean) => `size-[18px] shrink-0 ${active ? "text-green" : "text-ink-muted"}`;

  const moreActive = MORE_COLUMNS.some((c) => c.links.some((l) => !l.href.includes("#") && isActive(pathname, l.href)));

  return (
    <MotionConfig reducedMotion="user">
      {/* Sabit konumlu: sayfa akışında yer kaplamaz, içerik --nav-offset kadar boşlukla başlar (app/layout.tsx).
          Kenar boşluklarında alttaki sayfa tıklanabilsin diye kap pointer-events-none. */}
      <header className="pointer-events-none fixed inset-x-0 top-4 z-40">
        {/* Kart + "Giriş" açılır menüsü. Açılır menü kartın overflow-hidden'ına takılmasın diye kartın dışında. */}
        <div
          ref={cardRef}
          // Odak menünün dışına çıkınca (Tab ile) açık menüyü kapat.
          onBlur={(e) => {
            if (anyOpen && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget as Node)) closeAll();
          }}
          className="relative mx-4 lg:mx-6"
        >
          <div
            className={`pointer-events-auto overflow-hidden rounded-3xl border transition-[background-color,box-shadow,border-color] duration-300 ${
              solid
                ? "border-forest/10 bg-white shadow-[0_2px_4px_rgba(20,83,45,0.06),0_18px_40px_-10px_rgba(20,83,45,0.28)]"
                : "border-white/60 bg-white/85 shadow-[0_1px_2px_rgba(20,83,45,0.05),0_12px_32px_-8px_rgba(20,83,45,0.16)] backdrop-blur-md"
            }`}
          >
            {/* Üst satır */}
            <div className="flex h-16 items-center justify-between gap-3 px-3 sm:pl-4 xl:pr-4">
              <Logo />

              <nav aria-label="Ana menü" className="hidden xl:block">
                <ul className="flex items-center gap-1">
                  {MAIN_LINKS.map((l) => {
                    const active = isActive(pathname, l.href);
                    return (
                      <li key={l.href}>
                        <Link href={l.href} className={pillClass(active)} aria-current={active ? "page" : undefined}>
                          <l.icon className={iconClass(active)} strokeWidth={2} aria-hidden="true" />
                          {l.label}
                        </Link>
                      </li>
                    );
                  })}
                  <li>
                    <button
                      ref={moreButtonRef}
                      type="button"
                      aria-expanded={moreOpen}
                      aria-controls={ids.more}
                      onClick={(e) => {
                        // Klavyeyle (Enter/Boşluk) açılınca odak ilk linke geçer; fareyle açılınca düğmede kalır.
                        focusFirstOnOpen.current = !moreOpen && e.detail === 0;
                        setLoginOpen(false);
                        setMoreOpen((v) => !v);
                      }}
                      className={`${pillClass(moreActive)} ${moreOpen ? "bg-mint-soft text-forest" : ""}`}
                    >
                      Diğer
                      <ChevronDown
                        className={`size-4 transition-transform duration-300 ${moreOpen ? "rotate-180" : ""}`}
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                    </button>
                  </li>
                </ul>
              </nav>

              {cta ? (
                <Link
                  href={cta.href}
                  aria-current={isActive(pathname, cta.href) ? "page" : undefined}
                  className="hidden min-h-11 shrink-0 items-center gap-2 rounded-full bg-green px-5 font-display text-[19px] font-bold text-white shadow-soft transition hover:bg-green-hover active:scale-95 xl:inline-flex"
                >
                  {cta.label}
                  <CtaBadge cta={cta} />
                </Link>
              ) : (
                <button
                  ref={loginButtonRef}
                  type="button"
                  aria-expanded={loginOpen}
                  aria-controls={ids.login}
                  onClick={(e) => {
                    focusFirstLoginOnOpen.current = !loginOpen && e.detail === 0;
                    setMoreOpen(false);
                    setLoginOpen((v) => !v);
                  }}
                  onKeyDown={(e) => {
                    // ↓ menüyü açar (açıksa) ilk satıra geçer.
                    if (e.key !== "ArrowDown") return;
                    e.preventDefault();
                    if (loginOpen) document.getElementById(ids.login)?.querySelector<HTMLElement>("a")?.focus();
                    else {
                      focusFirstLoginOnOpen.current = true;
                      setMoreOpen(false);
                      setLoginOpen(true);
                    }
                  }}
                  className="hidden min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-green pl-5 pr-4 font-display text-[19px] font-bold text-white shadow-soft transition hover:bg-green-hover active:scale-95 xl:inline-flex"
                >
                  Giriş
                  <ChevronDown
                    className={`size-5 transition-transform duration-300 ${loginOpen ? "rotate-180" : ""}`}
                    strokeWidth={2.5}
                    aria-hidden="true"
                  />
                </button>
              )}

              <button
                type="button"
                aria-expanded={mobileOpen}
                aria-controls={ids.mobile}
                onClick={() => setMobileOpen((v) => !v)}
                className="grid size-11 shrink-0 place-items-center rounded-full text-forest transition hover:bg-mint-soft active:scale-95 xl:hidden"
              >
                {mobileOpen ? (
                  <X className="size-6" strokeWidth={2} aria-hidden="true" />
                ) : (
                  <Menu className="size-6" strokeWidth={2} aria-hidden="true" />
                )}
                <span className="sr-only">{mobileOpen ? "Menüyü kapat" : "Menüyü aç"}</span>
              </button>
            </div>

            {/* Masaüstü: "Diğer" mega menü */}
            <AnimatePresence initial={false}>
              {moreOpen && (
                <motion.div key="more" id={ids.more} {...PANEL_MOTION} className="hidden overflow-hidden xl:block">
                  <div className="grid grid-cols-[1fr_1fr_auto] gap-10 border-t border-forest/10 px-8 pb-8 pt-6">
                    {MORE_COLUMNS.map((col) => (
                      <div key={col.eyebrow} className="flex flex-col gap-5">
                        <span className="w-fit rounded-full border border-forest/15 px-4 py-1.5 text-xs font-semibold text-ink-muted">
                          {col.eyebrow}
                        </span>
                        <ul className="flex flex-col gap-3">
                          {col.links.map((link) => {
                            const active = !link.href.includes("#") && isActive(pathname, link.href);
                            return (
                              <li key={link.href}>
                                <Link
                                  href={link.href}
                                  onClick={() => setMoreOpen(false)}
                                  aria-current={active ? "page" : undefined}
                                  className={`inline-flex min-h-11 items-center gap-2 rounded-xl font-display text-2xl font-bold tracking-tight transition-colors hover:text-green ${
                                    active ? "text-green underline decoration-2 underline-offset-[6px]" : "text-forest"
                                  }`}
                                >
                                  {link.label}
                                  {link.badge && <NewBadge>{link.badge}</NewBadge>}
                                </Link>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    ))}

                    <Link
                      href="/blog"
                      onClick={() => setMoreOpen(false)}
                      className="group relative flex h-60 w-80 flex-col justify-end overflow-hidden rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-green focus-visible:ring-offset-2"
                    >
                      <Image
                        src={MENU_IMAGE}
                        alt="Pencere kenarında defter ve çay fincanının yanında uyuyan tekir kedi"
                        fill
                        sizes="320px"
                        className="object-cover object-[40%_center] transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                      />
                      <div className="relative bg-linear-to-t from-forest/90 via-forest/55 to-transparent p-5 pt-14">
                        <p className="font-display text-lg font-bold leading-snug text-white">Blog ve haberler</p>
                        <p className="mt-0.5 text-sm leading-snug text-white/85">
                          Sakarya&apos;daki patili dostlar hakkında yazılar
                        </p>
                      </div>
                    </Link>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Mobil panel */}
            <AnimatePresence initial={false}>
              {mobileOpen && (
                <motion.div key="mobile" id={ids.mobile} {...PANEL_MOTION} className="overflow-hidden xl:hidden">
                  {/* Kısa ekranlarda panel ekrandan taşmasın: kendi içinde kaysın. */}
                  <nav
                    aria-label="Mobil menü"
                    className="flex max-h-[calc(100dvh-7rem)] flex-col gap-1 overflow-y-auto overscroll-contain border-t border-forest/10 px-3 pb-4 pt-3 sm:px-4"
                  >
                    <ul className="flex flex-col gap-1">
                      {MAIN_LINKS.map((l) => {
                        const active = isActive(pathname, l.href);
                        return (
                          <li key={l.href}>
                            <Link
                              href={l.href}
                              onClick={() => setMobileOpen(false)}
                              aria-current={active ? "page" : undefined}
                              className={`${pillClass(active)} min-h-12 text-base`}
                            >
                              <l.icon className={iconClass(active)} strokeWidth={2} aria-hidden="true" />
                              {l.label}
                            </Link>
                          </li>
                        );
                      })}
                    </ul>

                    <p className="mt-3 px-3.5 text-xs font-semibold uppercase tracking-wide text-ink-muted">Diğer</p>
                    <ul className="flex flex-col gap-1">
                      {MOBILE_MORE.map((l) => {
                        const active = isActive(pathname, l.href);
                        return (
                          <li key={l.href}>
                            <Link
                              href={l.href}
                              onClick={() => setMobileOpen(false)}
                              aria-current={active ? "page" : undefined}
                              className={`${pillClass(active)} min-h-12 text-base`}
                            >
                              {l.label}
                              {l.badge && <NewBadge>{l.badge}</NewBadge>}
                            </Link>
                          </li>
                        );
                      })}
                    </ul>

                    {cta ? (
                      <Link
                        href={cta.href}
                        onClick={() => setMobileOpen(false)}
                        className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-green px-5 font-display text-[19px] font-bold text-white transition hover:bg-green-hover active:scale-95"
                      >
                        {cta.label}
                        <CtaBadge cta={cta} />
                      </Link>
                    ) : (
                      <div className="mt-3 border-t border-forest/10 pt-2">
                        <LoginOptions pathname={pathname} onNavigate={() => setMobileOpen(false)} touch />
                      </div>
                    )}
                  </nav>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Masaüstü: "Giriş" açılır menüsü */}
          <AnimatePresence>
            {loginOpen && !cta && (
              <motion.div
                key="login"
                id={ids.login}
                // Kısa ve sade: 150 ms opaklık + 4 px aşağıdan; azaltılmış harekette animasyon yok.
                initial={reduceMotion ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduceMotion ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: 4 }}
                transition={{ duration: 0.15, ease: "easeOut" }}
                className="pointer-events-auto absolute right-0 top-full z-10 mt-2 hidden w-[300px] rounded-[14px] border border-[#E5E7EB] bg-white p-2 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_-6px_rgba(16,24,40,0.10)] xl:block"
              >
                <LoginOptions pathname={pathname} onNavigate={() => setLoginOpen(false)} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>
    </MotionConfig>
  );
}
