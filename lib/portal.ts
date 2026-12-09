/**
 * Hesap portalları ve adresleri (CLAUDE.md 5C). Bireysel ve klinik hesaplar aynı Supabase Auth'u kullanır;
 * hesap türü clinic_accounts satırına göre belirlenir.
 */
export type Portal = "bireysel" | "klinik";

export const PORTAL_HOME: Record<Portal, string> = { bireysel: "/hesabim", klinik: "/klinik/panel" };
export const PORTAL_HOME_LABEL: Record<Portal, string> = { bireysel: "Hesabıma dön", klinik: "Panelime dön" };
export const LOGIN_PATH: Record<Portal, string> = { bireysel: "/giris/bireysel", klinik: "/giris/klinik" };
export const SIGNUP_PATH: Record<Portal, string> = { bireysel: "/kayit/bireysel", klinik: "/kayit/klinik" };

/** Kayıp/bulundu ve iş ilanı formlarının kök adresleri: {kök}/yeni, {kök}/{id}/duzenle. */
export const POST_FORM_ROOT = {
  lost: { bireysel: "/hesabim/ilan", klinik: "/klinik/kayip-ilani" },
  service: { bireysel: "/hesabim/is-ilani", klinik: "/klinik/is-ilani" },
} as const satisfies Record<string, Record<Portal, string>>;

export type PostFormKind = keyof typeof POST_FORM_ROOT;

export function postFormPath(kind: PostFormKind, portal: Portal, id?: string): string {
  const root = POST_FORM_ROOT[kind][portal];
  return id ? `${root}/${encodeURIComponent(id)}/duzenle` : `${root}/yeni`;
}

export function loginRedirect(portal: Portal, next: string): string {
  return `${LOGIN_PATH[portal]}?next=${encodeURIComponent(next)}`;
}

/** Klinik panelindeki sekmeler (URL: ?sekme=). */
export const CLINIC_TABS = ["sahiplendirme", "bulunan", "hizmet"] as const;
export type ClinicTab = (typeof CLINIC_TABS)[number];

/**
 * Girişten sonra gidilecek adres: hesap türüne göre; `next` hesap türüne uygunsa ona gidilir
 * (klinik için /hesabim..., bireysel için /klinik... uygun değildir).
 */
export function destinationAfterSignIn(account: { portal: Portal; isAdmin: boolean }, next: string | null): string {
  const fits = (path: string) =>
    account.portal === "klinik"
      ? !path.startsWith("/hesabim")
      : !path.startsWith("/klinik") && (account.isAdmin || !path.startsWith("/yonetim"));
  if (next && fits(next)) return next;
  if (account.isAdmin && account.portal === "bireysel") return "/yonetim";
  return PORTAL_HOME[account.portal];
}
