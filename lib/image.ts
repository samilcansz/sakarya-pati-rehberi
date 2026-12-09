/**
 * Tarayıcıda fotoğraf hazırlama: canvas ile yeniden kodlanır →
 * en uzun kenar 1600 px, WebP kalite 0.8. Yeniden kodlama EXIF/GPS dahil
 * tüm meta veriyi siler (canvas sadece pikselleri taşır).
 * Sunucu ayrıca sharp ile doğrulayıp tekrar WebP'ye çevirir (lib/actions/listings.ts).
 */
import {
  ACCEPTED_PHOTO_TYPES,
  MAX_PHOTO_BYTES,
  MAX_PROCESSED_PHOTO_BYTES,
  PHOTO_MAX_EDGE_PX,
  PHOTO_WEBP_QUALITY,
} from "@/lib/constants";

export class PhotoError extends Error {}

const HEIC = /\.(heic|heif)$/i;
const isHeic = (file: File) => file.type === "image/heic" || file.type === "image/heif" || HEIC.test(file.name);

async function decode(file: File): Promise<ImageBitmap | HTMLImageElement> {
  try {
    // imageOrientation: telefonun EXIF yönünü piksellere uygular (yan dönmüş fotoğraf olmaz).
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    // Bazı tarayıcılar (ör. Safari'de HEIC) createImageBitmap ile değil <img> ile açabiliyor.
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.decoding = "async";
      img.src = url;
      await img.decode();
      return img;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
}

/** Dosyayı doğrular, küçültür ve meta verisiz WebP (desteklenmiyorsa JPEG) döndürür. */
export async function processPhoto(file: File): Promise<Blob> {
  if (!ACCEPTED_PHOTO_TYPES.includes(file.type) && !HEIC.test(file.name)) {
    throw new PhotoError("Bu dosya türü desteklenmiyor. JPEG, PNG, WebP veya HEIC yükle.");
  }
  if (file.size > MAX_PHOTO_BYTES) {
    throw new PhotoError("Fotoğraf 10 MB'den büyük olamaz.");
  }

  let source: ImageBitmap | HTMLImageElement;
  try {
    source = await decode(file);
  } catch {
    throw new PhotoError(
      isHeic(file)
        ? "Tarayıcın HEIC fotoğrafları açamıyor. Fotoğrafı JPEG olarak kaydedip yükle (iPhone: Ayarlar → Kamera → Formatlar → En Uyumlu)."
        : "Fotoğraf açılamadı. Dosya bozuk olabilir; başka bir fotoğraf dene.",
    );
  }

  const width = source instanceof ImageBitmap ? source.width : source.naturalWidth;
  const height = source instanceof ImageBitmap ? source.height : source.naturalHeight;
  if (!width || !height) throw new PhotoError("Fotoğraf açılamadı.");
  const scale = Math.min(1, PHOTO_MAX_EDGE_PX / Math.max(width, height));

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new PhotoError("Fotoğraf işlenemedi.");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  if (source instanceof ImageBitmap) source.close();

  // Önce WebP 0.8; tarayıcı WebP üretemiyorsa (toBlob PNG'ye düşer) JPEG kullan, sunucu WebP'ye çevirir.
  let blob = await toBlob(canvas, "image/webp", PHOTO_WEBP_QUALITY);
  if (!blob || blob.type !== "image/webp") blob = await toBlob(canvas, "image/jpeg", 0.85);
  for (const q of [0.7, 0.6]) {
    if (blob && blob.size > MAX_PROCESSED_PHOTO_BYTES) blob = await toBlob(canvas, blob.type, q);
  }
  canvas.width = canvas.height = 0; // belleği bırak
  if (!blob || blob.size > MAX_PROCESSED_PHOTO_BYTES) throw new PhotoError("Fotoğraf işlenemedi. Başka bir fotoğraf dene.");
  return blob;
}
