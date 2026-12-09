import Link from "next/link";
import { PawOutlineIcon } from "@/components/icons/paw";

/**
 * Marka işareti: kutusuz ince çizgili pati + iki satır yazı ("SAKARYA" / "Pati Rehberi").
 * `dark`: açık zemin (menü); `light`: koyu zemin (alt bilgi).
 */
export function LogoMark({ tone = "dark" }: { tone?: "dark" | "light" }) {
  const light = tone === "light";
  return (
    <span className="flex items-center gap-2 sm:gap-2.5">
      <PawOutlineIcon className={`size-6 shrink-0 sm:size-7 ${light ? "text-green-300" : "text-forest"}`} />
      <span className="flex flex-col items-start">
        <span
          className={`text-[10px] font-medium uppercase leading-none tracking-[0.2em] sm:text-[11px] ${light ? "text-green-300" : "text-green"}`}
        >
          Sakarya
        </span>
        <span
          className={`mt-1 font-display text-lg font-bold leading-none tracking-tight sm:text-xl ${light ? "text-white" : "text-forest"}`}
        >
          Pati Rehberi
        </span>
      </span>
    </span>
  );
}

export function Logo() {
  return (
    <Link href="/" aria-label="Sakarya Pati Rehberi, ana sayfa" className="flex min-h-11 shrink-0 items-center rounded-lg pr-2">
      <LogoMark />
    </Link>
  );
}
