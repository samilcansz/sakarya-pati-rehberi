import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = {
  title: { default: "Yönetim", template: "%s · Yönetim" },
  robots: { index: false, follow: false },
};

// Erişim: proxy.ts (is_admin değilse "/") + her sayfada requireAdmin() + her server action'da is_admin().
export default function AdminLayout({ children }: LayoutProps<"/yonetim">) {
  return (
    <>
      <PageHeader title="Yönetim" compact />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:py-10">{children}</main>
    </>
  );
}
