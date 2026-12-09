import Link from "next/link";
import type { ReactNode } from "react";
import { PageHeader } from "@/components/layout/page-header";

export function ListingFormShell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <PageHeader title={title} back={{ href: "/klinik/panel", label: "Panele dön" }} width="3xl" compact />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:py-10">
      <div className="flex flex-col gap-6 rounded-3xl bg-card p-5 shadow-soft sm:p-8">
        {children}
      </div>
    </main>
    </>
  );
}

export function ListingFormSkeleton() {
  return (
    <div className="flex flex-col gap-4 motion-safe:animate-pulse" aria-hidden="true">
      {[0, 1, 2, 3].map((k) => (
        <div key={k} className="flex flex-col gap-2">
          <div className="h-5 w-32 rounded-full bg-cream" />
          <div className="h-12 w-full rounded-full bg-cream" />
        </div>
      ))}
      <div className="h-32 w-full rounded-3xl bg-cream" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="aspect-[4/3] rounded-2xl bg-cream" />
        <div className="aspect-[4/3] rounded-2xl bg-cream" />
      </div>
    </div>
  );
}

export function FormBlocked({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-start gap-4">
      <p className="text-lg">{message}</p>
      <Link
        href="/klinik/panel"
        className="inline-flex min-h-12 items-center justify-center rounded-full bg-forest px-6 font-bold text-white transition hover:bg-forest-hover active:scale-95"
      >
        Panele dön
      </Link>
    </div>
  );
}
