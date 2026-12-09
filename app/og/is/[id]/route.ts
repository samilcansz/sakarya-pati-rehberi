import sharp from "sharp";
import { getVisibleServicePost } from "@/lib/data/service-posts";
import { isLocalAsset, servicePhotoUrl } from "@/lib/storage";
import { isUuid } from "@/lib/uuid";

/**
 * İş ilanının paylaşım görseli: kapak fotoğrafı 1200×630 JPEG (WhatsApp WebP göstermez).
 * Sadece fotoğraflı ve herkese açık (yayında / kapanmış) ilanlar için çalışır.
 */
export async function GET(_request: Request, ctx: RouteContext<"/og/is/[id]">) {
  const { id } = await ctx.params;
  if (!isUuid(id)) return new Response("Bulunamadı", { status: 404 });

  const post = await getVisibleServicePost(id);
  const cover = post?.photos[0];
  if (!cover || isLocalAsset(cover.storage_path)) return new Response("Bulunamadı", { status: 404 });

  const res = await fetch(servicePhotoUrl(cover.storage_path));
  if (!res.ok) return new Response("Görsel alınamadı", { status: 502 });

  const jpeg = await sharp(Buffer.from(await res.arrayBuffer()))
    .resize(1200, 630, { fit: "cover", position: "attention" })
    .flatten({ background: "#FFFFFF" })
    .jpeg({ quality: 82, mozjpeg: true })
    .toBuffer();

  return new Response(new Uint8Array(jpeg), {
    headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=3600, s-maxage=3600" },
  });
}
