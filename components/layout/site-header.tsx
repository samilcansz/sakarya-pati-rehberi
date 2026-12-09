import { Suspense } from "react";
import { countPendingWork } from "@/lib/data/admin";
import { createClient } from "@/lib/supabase/server";
import { ActiveSiteNav, GUEST_CTA, SiteNav, type NavCta } from "./site-nav";

/**
 * Oturuma göre sağdaki ana düğme: ziyaretçi "Giriş" açılır menüsü (null), klinik hesabı "Panelim",
 * yönetici "Yönetim", bireysel hesap "Hesabım" (CLAUDE.md 5C).
 */
async function resolveCta(): Promise<NavCta> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return GUEST_CTA;

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) return GUEST_CTA;

  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (isAdmin === true) {
    const pending = await countPendingWork();
    return { href: "/yonetim", label: "Yönetim", badge: pending.total, badgeLabel: "bekleyen iş" };
  }
  // RLS: kullanıcı sadece kendi başvuru satırını görür.
  const { count } = await supabase
    .from("clinic_accounts")
    .select("id", { count: "exact", head: true })
    .eq("user_id", data.claims.sub);
  return count ? { href: "/klinik/panel", label: "Panelim" } : { href: "/hesabim", label: "Hesabım" };
}

async function AuthAwareNav() {
  return <ActiveSiteNav cta={await resolveCta()} />;
}

/**
 * Oturum bilgisi gelene kadar aynı menü, ziyaretçi düğmesiyle ve aktif sayfa işareti olmadan gösterilir
 * (usePathname yok; böylece dinamik rotaların statik iskeletinde de kullanılabilir).
 */
export function SiteHeader() {
  return (
    <Suspense fallback={<SiteNav cta={GUEST_CTA} pathname={null} />}>
      <AuthAwareNav />
    </Suspense>
  );
}
