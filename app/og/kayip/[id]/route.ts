import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { getVisibleLostPost } from "@/lib/data/lost-pets";
import { isLocalAsset, lostPhotoUrl } from "@/lib/storage";
import { isUuid } from "@/lib/uuid";

/**
 * Kayıp/bulundu ilanının paylaşım görseli: kapak fotoğrafı 1200×630 JPEG.
 * WhatsApp önizlemesi WebP/SVG göstermediği için JPEG'e çevrilir.
 * Sadece herkese açık (yayında / kapanmış) ilanlar için çalışır.
 */
export async function GET(_request: Request, ctx: RouteContext<"/og/kayip/[id]">) {
  const { id } = await ctx.params;
  if (!isUuid(id)) return new Response("Bulunamadı", { status: 404 });

  const post = await getVisibleLostPost(id);
  const cover = post?.photos[0];
  if (!cover) return new Response("Bulunamadı", { status: 404 });

  let input: Buffer;
  if (isLocalAsset(cover.storage_path)) {
    // Örnek ilan görseli (public/images/demo). Yol public klasörünün dışına çıkamaz.
    const publicDir = path.join(process.cwd(), "public");
    const file = path.join(publicDir, path.normalize(cover.storage_path));
    if (!file.startsWith(publicDir + path.sep)) return new Response("Bulunamadı", { status: 404 });
    input = await readFile(file).catch(() => Buffer.alloc(0));
    if (input.length === 0) return new Response("Bulunamadı", { status: 404 });
  } else {
    const res = await fetch(lostPhotoUrl(cover.storage_path));
    if (!res.ok) return new Response("Görsel alınamadı", { status: 502 });
    input = Buffer.from(await res.arrayBuffer());
  }

  const jpeg = await sharp(input)
    .resize(1200, 630, { fit: "cover", position: "attention" })
    .flatten({ background: "#FFFFFF" })
    .jpeg({ quality: 82, mozjpeg: true })
    .toBuffer();

  return new Response(new Uint8Array(jpeg), {
    headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=3600, s-maxage=3600" },
  });
}
