import "server-only";
import Link from "next/link";
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getMyAccount, type MyClinic } from "@/lib/data/clinic";
import { loginRedirect, PORTAL_HOME, PORTAL_HOME_LABEL, postFormPath, type Portal, type PostFormKind } from "@/lib/portal";

export function Blocked({ message, portal }: { message: string; portal: Portal }) {
  return (
    <div className="flex flex-col items-start gap-4">
      <p className="text-lg">{message}</p>
      <Link
        href={PORTAL_HOME[portal]}
        className="inline-flex min-h-12 items-center justify-center rounded-full bg-forest px-6 font-bold text-white transition hover:bg-forest-hover active:scale-95"
      >
        {PORTAL_HOME_LABEL[portal]}
      </Link>
    </div>
  );
}

export type PostAccess =
  | { ok: true; userId: string; clinic: { name: string; phone: string | null } | null }
  | { ok: false; blocked: ReactNode };

/**
 * Kayıp/bulundu ve iş ilanı formu sayfaları için erişim (CLAUDE.md 5C):
 * giriş yoksa portalın giriş sayfasına; hesap türü portala uymuyorsa doğru adrese yönlendirir;
 * onaylı olmayan klinik form göremez.
 */
export async function requirePostAccess(kind: PostFormKind, portal: Portal, id?: string): Promise<PostAccess> {
  const { userId, clinic } = await getMyAccount();
  if (!userId) redirect(loginRedirect(portal, postFormPath(kind, portal, id)));

  const actual: Portal = clinic ? "klinik" : "bireysel";
  if (actual !== portal) redirect(postFormPath(kind, actual, id));

  if (!clinic) return { ok: true, userId, clinic: null };
  if (clinic.status !== "approved") {
    return { ok: false, blocked: <Blocked portal="klinik" message={notApprovedMessage(clinic)} /> };
  }
  const institution = clinic.institution;
  return {
    ok: true,
    userId,
    clinic: { name: institution?.name ?? clinic.applied_name, phone: institution?.phone ?? null },
  };
}

function notApprovedMessage(clinic: MyClinic): string {
  if (clinic.status === "pending") return "Klinik başvurun onaylandıktan sonra ilan verebilirsin.";
  if (clinic.status === "suspended") return "Hesabın askıya alındığı için ilan veremezsin.";
  return "Başvurun onaylanmadığı için ilan veremezsin.";
}
