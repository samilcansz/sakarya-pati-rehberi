import { isUuid } from "@/lib/uuid";

/** anon + RLS ile tek satırlık varlık kontrolü. Supabase'e ulaşılamazsa true (karar sayfaya bırakılır). */
async function existsForAnon(table: string, id: string, statuses: string[]): Promise<boolean> {
  if (!isUuid(id)) return false;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return true;
  try {
    const res = await fetch(
      `${url}/rest/v1/${table}?select=id&id=eq.${id}&status=in.(${statuses.join(",")})&limit=1`,
      { headers: { apikey: key, Authorization: `Bearer ${key}` }, cache: "no-store" },
    );
    if (!res.ok) return true;
    const rows: unknown[] = await res.json();
    return rows.length > 0;
  } catch {
    return true;
  }
}

/**
 * Proxy için hızlı kontrol: sahiplendirme ilanı ziyaretçiye görünür mü?
 * (anon + RLS: status published/adopted ve kliniği onaylı)
 */
export function isListingVisibleToPublic(id: string): Promise<boolean> {
  return existsForAnon("listings", id, ["published", "adopted"]);
}

/** Kayıp/bulundu ilanı ziyaretçiye görünür mü? (yayında veya kapanmış) */
export function isLostPostVisibleToPublic(id: string): Promise<boolean> {
  return existsForAnon("lost_pet_posts", id, ["published", "resolved"]);
}

/** İş ilanı ziyaretçiye görünür mü? (yayında veya kapanmış) */
export function isServicePostVisibleToPublic(id: string): Promise<boolean> {
  return existsForAnon("service_posts", id, ["published", "closed"]);
}
