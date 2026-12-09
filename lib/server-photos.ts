import "server-only";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import type { SupabaseClient } from "@supabase/supabase-js";
import { PHOTO_MAX_EDGE_PX } from "@/lib/constants";

/** Gelen dosyanın gerçekten görsel olduğunu doğrular ve meta verisiz WebP'ye çevirir. */
export async function toCleanWebp(file: File): Promise<Buffer> {
  const input = Buffer.from(await file.arrayBuffer());
  return sharp(input, { limitInputPixels: 40_000_000, failOn: "error" })
    .rotate() // olası EXIF yönünü piksellere uygula (meta veri yine de yazılmaz)
    .resize(PHOTO_MAX_EDGE_PX, PHOTO_MAX_EDGE_PX, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 80 })
    .toBuffer(); // sharp, withMetadata() çağrılmadıkça EXIF/GPS yazmaz
}

/**
 * Dosyaları Storage'a `{folder}/{uuid}.webp` olarak yükler; hata olursa yüklenenleri geri siler.
 * folder: ilanlar için `{clinic_id}/{listing_id}`, kayıp ilanları için `{user_id}/{post_id}`.
 */
export async function uploadPhotos(supabase: SupabaseClient, bucket: string, folder: string, files: File[]) {
  const paths: string[] = [];
  try {
    for (const file of files) {
      const body = await toCleanWebp(file);
      const path = `${folder}/${randomUUID()}.webp`;
      const { error } = await supabase.storage
        .from(bucket)
        .upload(path, body, { contentType: "image/webp", cacheControl: "31536000", upsert: false });
      if (error) throw error;
      paths.push(path);
    }
    return paths;
  } catch (e) {
    if (paths.length) await supabase.storage.from(bucket).remove(paths);
    throw e;
  }
}

/** Formdan gelen fotoğraf sırası + yeni dosyalar için ortak doğrulama. Hata yoksa null. */
export function photoOrderError(order: string[], files: File[]): string | null {
  const newRefs = order.filter((t) => t.startsWith("n:")).map((t) => Number(t.slice(2)));
  const unique = new Set(order).size === order.length;
  if (!unique || newRefs.some((i) => i >= files.length) || newRefs.length !== files.length) {
    return "Fotoğraflar gönderilemedi. Sayfayı yenileyip tekrar dene.";
  }
  return null;
}
