import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SignInForm } from "@/components/clinic/sign-in-form";
import { AuthCard } from "@/components/forms/auth-card";
import { FormSkeleton } from "@/components/forms/form-skeleton";
import { safeNextPath } from "@/lib/validation";

export const metadata: Metadata = { title: "Klinik girişi", robots: { index: false } };

const NOTICES: Record<string, string> = {
  dogrulama: "E-posta doğrulaman tamamlandıysa şimdi giriş yapabilirsin.",
  oturum: "Bu sayfayı görmek için giriş yapman gerekiyor.",
};

async function SignInContent({ searchParams }: { searchParams: PageProps<"/giris/klinik">["searchParams"] }) {
  const sp = await searchParams;
  const next = safeNextPath(Array.isArray(sp.next) ? sp.next[0] : sp.next, "");
  const mesaj = Array.isArray(sp.mesaj) ? sp.mesaj[0] : sp.mesaj;
  const notice = (mesaj && NOTICES[mesaj]) || (sp.next ? NOTICES.oturum : undefined);
  return <SignInForm portal="klinik" next={next} notice={notice} />;
}

export default function ClinicSignInPage({ searchParams }: PageProps<"/giris/klinik">) {
  return (
    <AuthCard
      title="Klinik girişi"
      intro={
        <p>
          Onaylı klinik hesabınla giriş yap; sahiplendirme, bulunan hayvan ve hizmet ilanlarını panelinden yönet. Bireysel
          hesabın mı var?{" "}
          <Link href="/giris/bireysel" className="font-semibold text-forest underline underline-offset-4">
            Bireysel giriş
          </Link>
        </p>
      }
    >
      <Suspense fallback={<FormSkeleton />}>
        <SignInContent searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}
