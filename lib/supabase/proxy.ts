import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Her istekte Supabase oturumunu yeniler ve çerezleri yanıta yazar.
 * Giriş yapmış kullanıcının id'sini ve (yetki kontrolleri için) oturumlu client'ı da döndürür.
 */
export async function updateSession(
  request: NextRequest,
): Promise<{ response: NextResponse; userId: string | null; supabase: SupabaseClient | null }> {
  let response = NextResponse.next({ request });

  // .env.local henüz doldurulmadıysa oturum yenilemeyi atla (site yine açılır).
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return { response, userId: null, supabase: null };
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
          Object.entries(headers ?? {}).forEach(([key, value]) =>
            response.headers.set(key, value),
          );
        },
      },
    },
  );

  // createServerClient ile bu çağrı arasına kod koyma: oturum yenilemesi burada olur.
  const { data } = await supabase.auth.getClaims();

  return { response, userId: (data?.claims?.sub as string | undefined) ?? null, supabase };
}
