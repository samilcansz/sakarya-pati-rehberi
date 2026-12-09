import type { Metadata } from "next";
import Link from "next/link";
import { UserSignUpForm } from "@/components/account/user-sign-up-form";
import { AuthCard } from "@/components/forms/auth-card";

export const metadata: Metadata = { title: "Bireysel kayıt", robots: { index: false } };

export default function IndividualSignUpPage() {
  return (
    <AuthCard
      title="Bireysel kayıt"
      intro={
        <>
          <p>Hesap yalnızca kayıp, bulundu veya iş ilanı vermek için gerekir; ilanlara bakmak için hesap gerekmez.</p>
          <p className="mt-2">
            Veteriner kliniği misiniz?{" "}
            <Link href="/kayit/klinik" className="font-semibold text-forest underline underline-offset-4">
              Klinik kaydı
            </Link>
          </p>
        </>
      }
    >
      <UserSignUpForm />
    </AuthCard>
  );
}
