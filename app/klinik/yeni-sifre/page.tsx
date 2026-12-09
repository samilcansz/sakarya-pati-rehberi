import type { Metadata } from "next";
import { NewPasswordForm } from "@/components/clinic/password-forms";
import { AuthCard } from "@/components/forms/auth-card";

export const metadata: Metadata = { title: "Yeni şifre", robots: { index: false } };

// Giriş gerektirir (proxy.ts). Şifre sıfırlama bağlantısı /auth/confirm üzerinden oturum açıp buraya getirir.
export default function NewPasswordPage() {
  return (
    <AuthCard title="Yeni şifre belirle">
      <NewPasswordForm />
    </AuthCard>
  );
}
