import type { ReactNode } from "react";
import { PageHeader } from "@/components/layout/page-header";

/** Giriş / kayıt / şifre sayfaları için ortak kart düzeni. */
export function AuthCard({ title, intro, children, wide = false }: { title: string; intro?: ReactNode; children: ReactNode; wide?: boolean }) {
  return (
    <>
      <PageHeader title={title} width={wide ? "2xl" : "md"} compact>
        {intro}
      </PageHeader>
      <main className={`mx-auto w-full flex-1 px-4 py-8 sm:py-10 ${wide ? "max-w-2xl" : "max-w-md"}`}>
        <div className="flex flex-col gap-6 rounded-3xl bg-card p-6 shadow-soft sm:p-8">{children}</div>
      </main>
    </>
  );
}
