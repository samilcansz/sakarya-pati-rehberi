import "server-only";
import { getMyAccount } from "@/lib/data/clinic";
import type { ClinicTab, Portal } from "@/lib/portal";

export type { Portal } from "@/lib/portal";

/**
 * Kayıp/bulundu ve iş ilanı veren hesap (CLAUDE.md 5C). Kurallar veritabanında da zorunludur
 * (0006_account_roles.sql); burada formu doğru şemayla doğrulamak, anlaşılır mesaj vermek ve
 * gönderimden sonra doğru panele dönmek için kullanılır.
 */
export type Poster = { userId: string; portal: Portal };

export async function resolvePoster(): Promise<{ ok: true; poster: Poster } | { ok: false; message: string }> {
  const { userId, clinic } = await getMyAccount();
  if (!userId) return { ok: false, message: "İlan vermek için giriş yapmalısın." };
  if (!clinic) return { ok: true, poster: { userId, portal: "bireysel" } };
  if (clinic.status !== "approved") {
    return { ok: false, message: "Klinik hesabın onaylı olmadığı için ilan veremezsin." };
  }
  return { ok: true, poster: { userId, portal: "klinik" } };
}

/** Gönderimden sonra dönülecek sayfa (mesaj parametresiyle). */
export function posterHome(portal: Portal, tab: Exclude<ClinicTab, "sahiplendirme">, mesaj: string): string {
  return portal === "klinik" ? `/klinik/panel?sekme=${tab}&mesaj=${mesaj}` : `/hesabim?mesaj=${mesaj}`;
}
