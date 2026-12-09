import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Service role client'ı: RLS'yi atlar. SADECE sunucuda kullan,
 * istemciye asla gönderme. Mümkünse yönetici işlemlerini normal
 * (oturumlu) client + RLS ile yap; bunu yalnızca gerçekten gerektiğinde kullan.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL ve SUPABASE_SERVICE_ROLE_KEY tanımlı olmalı.");
  }
  return createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
