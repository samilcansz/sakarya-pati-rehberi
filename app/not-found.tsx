import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";

export default function NotFound() {
  return (
    <main className="flex-1">
      <PageHeader title="Sayfa bulunamadı" compact>
        <p>Aradığın sayfa taşınmış ya da kaldırılmış olabilir.</p>
      </PageHeader>
      <div className="mx-auto w-full max-w-6xl px-4 py-10">
        <Link
          href="/"
          className="inline-flex min-h-12 items-center rounded-full bg-forest px-6 font-bold text-white transition hover:bg-forest-hover active:scale-95"
        >
          Ana sayfaya dön
        </Link>
      </div>
    </main>
  );
}
