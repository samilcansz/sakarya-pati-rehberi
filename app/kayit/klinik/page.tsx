import type { Metadata } from "next";
import Link from "next/link";
import { SignUpForm } from "@/components/clinic/sign-up-form";
import { AuthCard } from "@/components/forms/auth-card";

export const metadata: Metadata = { title: "Klinik başvurusu", robots: { index: false } };

export default function SignUpPage() {
  return (
    <AuthCard
      wide
      title="Klinik başvurusu"
      intro={
        <p>
          Klinik hesapları yalnızca veteriner klinikleri içindir; ilanlara bakmak için hesap gerekmez. Başvurunu, bilgilerini
          kurumsal kaynaklardan kontrol ettikten sonra yönetici onaylar. Bireysel hesap için{" "}
          <Link href="/kayit/bireysel" className="font-semibold text-forest underline underline-offset-4">
            bireysel kayıt
          </Link>
          .
        </p>
      }
    >
      <SignUpForm />
    </AuthCard>
  );
}
