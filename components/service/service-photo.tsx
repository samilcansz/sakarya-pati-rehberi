import Image, { type ImageProps } from "next/image";
import { isLocalAsset, servicePhotoUrl } from "@/lib/storage";

/** İş ilanı fotoğrafı (service-photos bucket'ı). */
export function ServicePhoto({ path, alt, ...props }: Omit<ImageProps, "src"> & { path: string }) {
  return <Image src={servicePhotoUrl(path)} alt={alt} unoptimized={isLocalAsset(path)} {...props} />;
}
