import { LISTING_PHOTOS_BUCKET, LOST_PET_PHOTOS_BUCKET, SERVICE_PHOTOS_BUCKET } from "@/lib/constants";

function publicObjectUrl(bucket: string, storagePath: string): string {
  const encoded = storagePath.split("/").map(encodeURIComponent).join("/");
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${bucket}/${encoded}`;
}

/** listing-photos bucket'ındaki bir dosyanın herkese açık URL'si. */
export function photoUrl(storagePath: string): string {
  return publicObjectUrl(LISTING_PHOTOS_BUCKET, storagePath);
}

/**
 * Kayıp/bulundu ilanı fotoğrafı. "/" ile başlayan yol sitenin kendi dosyasıdır
 * (örnek ilanların public/images/demo görselleri); diğerleri lost-pet-photos bucket'ındadır.
 */
export function lostPhotoUrl(storagePath: string): string {
  return isLocalAsset(storagePath) ? storagePath : publicObjectUrl(LOST_PET_PHOTOS_BUCKET, storagePath);
}

/** İş ilanı fotoğrafı (service-photos bucket'ı; "/" ile başlayan yol site içi dosyadır). */
export function servicePhotoUrl(storagePath: string): string {
  return isLocalAsset(storagePath) ? storagePath : publicObjectUrl(SERVICE_PHOTOS_BUCKET, storagePath);
}

export function isLocalAsset(storagePath: string): boolean {
  return storagePath.startsWith("/");
}
