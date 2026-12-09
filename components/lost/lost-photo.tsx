import Image, { type ImageProps } from "next/image";
import { isLocalAsset, lostPhotoUrl } from "@/lib/storage";

/**
 * Kayıp ilanı fotoğrafı. Örnek ilanların site içi SVG görselleri next/image ile
 * optimize edilmez (SVG için gerekmez ve varsayılan olarak kapalıdır).
 */
export function LostPhoto({ path, alt, ...props }: Omit<ImageProps, "src"> & { path: string }) {
  return <Image src={lostPhotoUrl(path)} alt={alt} unoptimized={isLocalAsset(path)} {...props} />;
}
