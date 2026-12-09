import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SignInForm } from "@/components/clinic/sign-in-form";
import { AuthCard } from "@/components/forms/auth-card";
import { FormSkeleton } from "@/components/forms/form-skeleton";
import { safeNextPath } from "@/lib/validation";

export const metadata: Metadata = { title: "Bireysel giriş", robots: { index: false } };

const NOTICES: Record<string, string> = {
  dogrulama: "E-posta doğrulaman tamamlandıysa şimdi giriş yapabilirsin.",
  oturum: "İlan vermek için giriş yapman gerekiyor.",
};

async function SignInContent({ searchParams }: { searchParams: PageProps<"/giris/bireysel">["searchParams"] }) {
  const sp = await searchParams;
  const next = safeNextPath(Array.isArray(sp.next) ? sp.next[0] : sp.next, "");
  const mesaj = Array.isArray(sp.mesaj) ? sp.mesaj[0] : sp.mesaj;
  const notice = (mesaj && NOTICES[mesaj]) || (sp.next ? NOTICES.oturum : undefined);
  return <SignInForm portal="bireysel" next={next} notice={notice} />;
}

export default function IndividualSignInPage({ searchParams }: PageProps<"/giris/bireysel">) {
  return (
    <AuthCard
      title="Bireysel giriş"
      intro={
        <p>
          Kayıp, bulundu ve iş ilanı vermek için giriş yap. Veteriner kliniği misin?{" "}
          <Link href="/giris/klinik" className="font-semibold text-forest underline underline-offset-4">
            Klinik girişi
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
