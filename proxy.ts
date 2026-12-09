import { NextResponse, type NextRequest } from "next/server";
import {
  isListingVisibleToPublic,
  isLostPostVisibleToPublic,
  isServicePostVisibleToPublic,
} from "@/lib/supabase/listing-visibility";
import { updateSession } from "@/lib/supabase/proxy";

const LISTING_PATH = /^\/ilan\/([^/]+)\/?$/;
const LOST_PATH = /^\/kayip-ilanlari\/([^/]+)\/?$/;
const SERVICE_PATH = /^\/is-ilanlari\/([^/]+)\/?$/;

/** Giriş gerektiren klinik yolları (→ /giris/klinik). */
const PROTECTED_PREFIXES = ["/klinik/panel", "/klinik/ilan", "/klinik/kayip-ilani", "/klinik/is-ilani", "/klinik/yeni-sifre"];
/** Giriş gerektiren bireysel yollar (kayıp ve iş ilanları → /giris/bireysel). */
const USER_PROTECTED_PREFIXES = ["/hesabim"];
/**
 * Giriş yapmış kullanıcının görmesine gerek olmayan yollar (iki portal da). /hesabim'a gider;
 * klinik hesabı oradan klinik paneline yönlendirilir.
 */
const GUEST_ONLY = ["/giris", "/kayit"];

const matches = (path: string, prefix: string) => path === prefix || path.startsWith(`${prefix}/`);

/** Oturum çerezlerini yönlendirme yanıtına taşır (yenilenen oturum kaybolmasın). */
function redirectWithCookies(url: URL, from: NextResponse) {
  const redirect = NextResponse.redirect(url);
  from.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  from.headers.forEach((value, key) => {
    if (key.toLowerCase() === "cache-control" || key.toLowerCase() === "expires" || key.toLowerCase() === "pragma") {
      redirect.headers.set(key, value);
    }
  });
  return redirect;
}

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;

  // Görünmeyen ilan: akış başlamadan 404 dönmek için kontrol burada yapılır
  // (Cache Components'te sayfa içindeki notFound() 200 ile döner).
  const match = path.match(LISTING_PATH);
  const isPrefetch = request.headers.has("next-router-prefetch");
  if (match && !isPrefetch && !(await isListingVisibleToPublic(decodeURIComponent(match[1])))) {
    return NextResponse.rewrite(new URL("/ilan-yayinda-degil", request.url), { status: 404 });
  }
  const lostMatch = path.match(LOST_PATH);
  if (lostMatch && !isPrefetch && !(await isLostPostVisibleToPublic(decodeURIComponent(lostMatch[1])))) {
    return NextResponse.rewrite(new URL("/kayip-ilani-yayinda-degil", request.url), { status: 404 });
  }
  const serviceMatch = path.match(SERVICE_PATH);
  if (serviceMatch && !isPrefetch && !(await isServicePostVisibleToPublic(decodeURIComponent(serviceMatch[1])))) {
    return NextResponse.rewrite(new URL("/is-ilani-yayinda-degil", request.url), { status: 404 });
  }

  const { response, userId, supabase } = await updateSession(request);

  if (!userId && PROTECTED_PREFIXES.some((p) => matches(path, p))) {
    const login = new URL("/giris/klinik", request.url);
    login.searchParams.set("next", path + request.nextUrl.search);
    return redirectWithCookies(login, response);
  }
  if (!userId && USER_PROTECTED_PREFIXES.some((p) => matches(path, p))) {
    const login = new URL("/giris/bireysel", request.url);
    login.searchParams.set("next", path + request.nextUrl.search);
    return redirectWithCookies(login, response);
  }
  // Yönetim: sadece is_admin(). Değilse ana sayfaya (kontrol sayfada ve server action'larda tekrar yapılır).
  if (matches(path, "/yonetim")) {
    const isAdmin = userId && supabase ? (await supabase.rpc("is_admin")).data === true : false;
    if (!isAdmin) return redirectWithCookies(new URL("/", request.url), response);
  }
  if (userId && GUEST_ONLY.some((p) => matches(path, p))) {
    return redirectWithCookies(new URL("/hesabim", request.url), response);
  }

  return response;
}

export const config = {
  matcher: [
    // Statik dosyalar ve görseller hariç tüm yollar
    "/((?!_next/static|_next/image|favicon.ico|.*\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
