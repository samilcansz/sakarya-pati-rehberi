import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";

/**
 * Server Components, Server Actions ve Route Handler'lar için Supabase client'ı.
 * Her istekte yeniden oluşturulmalı (oturum çerezlerine bağlıdır).
 */
export async function createClient() {
  // Oturumlu sorgular her zaman istek anında çalışır. auth.getClaims() token süresini
  // Date.now() ile kontrol eder; connection() olmadan önceden getirme (prefetch) sırasında
  // Next.js "unstable value Date.now()" uyarısı verir.
  await connection();
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Server Component içinden çağrıldığında çerez yazılamaz;
            // oturum yenilemeyi proxy.ts üstlenir.
          }
        },
      },
    },
  );
}
