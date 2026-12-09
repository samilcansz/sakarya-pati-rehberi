import sharp from "sharp";
import { getVisibleListing } from "@/lib/data/listings";
import { photoUrl } from "@/lib/storage";
import { isUuid } from "@/lib/uuid";

/**
 * İlanın paylaşım görseli: kapak fotoğrafı 1200×630 JPEG olarak.
 * Storage'daki fotoğraflar WebP; WhatsApp ve bazı sosyal ağlar önizlemede WebP göstermediği için JPEG'e çevrilir.
 * Sadece herkese açık (yayında / sahiplendirildi) ilanlar için çalışır.
 */
export async function GET(_request: Request, ctx: RouteContext<"/og/ilan/[id]">) {
  const { id } = await ctx.params;
  if (!isUuid(id)) return new Response("Bulunamadı", { status: 404 });

  const listing = await getVisibleListing(id);
  const cover = listing?.photos[0];
  if (!cover) return new Response("Bulunamadı", { status: 404 });

  const res = await fetch(photoUrl(cover.storage_path));
  if (!res.ok) return new Response("Görsel alınamadı", { status: 502 });

  const jpeg = await sharp(Buffer.from(await res.arrayBuffer()))
    .resize(1200, 630, { fit: "cover", position: "attention" })
    .flatten({ background: "#FFFFFF" })
    .jpeg({ quality: 82, mozjpeg: true })
    .toBuffer();

  return new Response(new Uint8Array(jpeg), {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
