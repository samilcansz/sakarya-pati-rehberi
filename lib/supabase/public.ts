import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Oturumsuz (anon) okuma client'ı: herkese açık sayfalar için.
 * Çerez okumaz; ziyaretçi ne görürse sayfa da onu gösterir (RLS anon kuralları).
 */
export function createPublicClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
