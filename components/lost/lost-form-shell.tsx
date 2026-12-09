import type { ReactNode } from "react";

import { PORTAL_HOME, PORTAL_HOME_LABEL, type Portal } from "@/lib/portal";
import { PageHeader } from "@/components/layout/page-header";

/** Kayıp/bulundu ve iş ilanı formlarının çerçevesi; geri bağlantısı hesabın paneline gider. */
export function LostFormShell({ title, portal = "bireysel", children }: { title: string; portal?: Portal; children: ReactNode }) {
  return (
    <>
      <PageHeader title={title} back={{ href: PORTAL_HOME[portal], label: PORTAL_HOME_LABEL[portal] }} width="3xl" compact />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:py-10">
      <div className="flex flex-col gap-6 rounded-3xl bg-card p-5 shadow-soft sm:p-8">
        {children}
      </div>
    </main>
    </>
  );
}
