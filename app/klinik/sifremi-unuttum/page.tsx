import type { Metadata } from "next";
import { Suspense } from "react";
import { ForgotPasswordForm } from "@/components/clinic/password-forms";
import { AuthCard } from "@/components/forms/auth-card";
import { FormSkeleton } from "@/components/forms/form-skeleton";

export const metadata: Metadata = { title: "Şifremi unuttum", robots: { index: false } };

async function Content({ searchParams }: { searchParams: PageProps<"/klinik/sifremi-unuttum">["searchParams"] }) {
  const sp = await searchParams;
  const notice =
    sp.hata === "baglanti"
      ? "Bağlantı geçersiz ya da süresi dolmuş. Yeni bir bağlantı iste ve onu bu tarayıcıda aç."
      : undefined;
  return <ForgotPasswordForm notice={notice} />;
}

export default function ForgotPasswordPage({ searchParams }: PageProps<"/klinik/sifremi-unuttum">) {
  return (
    <AuthCard title="Şifremi unuttum" intro={<p>Hesabının e-posta adresini yaz; şifre yenileme bağlantısı gönderelim.</p>}>
      <Suspense fallback={<FormSkeleton fields={1} />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}
