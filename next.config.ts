import type { NextConfig } from "next";

const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
  : undefined;

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // İlan formu en fazla 6 fotoğrafı (tarayıcıda küçültülmüş, her biri ≤ 1.5 MB) server action ile gönderir.
  experimental: {
    serverActions: { bodySizeLimit: "12mb" },
    proxyClientMaxBodySize: "12mb",
  },
  // Giriş iki portala ayrıldı (CLAUDE.md 5C). Sorgu parametreleri (ör. ?next=) korunur.
  async redirects() {
    return [
      { source: "/giris", destination: "/giris/bireysel", permanent: false },
      { source: "/kayit", destination: "/kayit/bireysel", permanent: false },
      { source: "/klinik/giris", destination: "/giris/klinik", permanent: true },
      { source: "/klinik/kayit", destination: "/kayit/klinik", permanent: true },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    // Yerel görseller; sorgu parametresine izin var (HERO_IMAGE'daki ?v=… sürümü önbelleği kırar).
    localPatterns: [{ pathname: "/images/**" }],
    // İlan fotoğrafları Supabase Storage'dan (public bucket) gelir.
    remotePatterns: supabaseHost
      ? [{ protocol: "https", hostname: supabaseHost, pathname: "/storage/v1/object/public/**" }]
      : [],
  },
};

export default nextConfig;
