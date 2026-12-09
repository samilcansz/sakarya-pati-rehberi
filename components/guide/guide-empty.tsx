import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { districtName } from "@/lib/constants";
import { guideHref, type GuideFilters } from "@/lib/guide";

const BUTTON =
  "inline-flex min-h-11 items-center rounded-full bg-forest px-5 font-bold text-white transition hover:bg-forest-hover active:scale-95";
const SECONDARY =
  "inline-flex min-h-11 items-center rounded-full border-2 border-forest px-5 font-semibold text-forest transition hover:bg-mint active:scale-95";

/** Bölüm 5'teki boş sonuç mesajları. */
export function GuideEmpty({ filters }: { filters: GuideFilters }) {
  const { district, type, q } = filters;
  const ilce = districtName(district);

  if (q) {
    return (
      <EmptyState message={`"${q}" ile eşleşen kurum bulunamadı.`}>
        <Link href={guideHref({ district, type })} className={SECONDARY}>
          Aramayı temizle
        </Link>
      </EmptyState>
    );
  }

  if (district && type === "barinak") {
    return (
      <EmptyState message={`${ilce} için rehberimizde doğrulanmış barınak veya bakımevi kaydı bulunamadı.`}>
        <Link href={guideHref({ type: "barinak" })} className={BUTTON}>
          Tüm ilçelerdeki barınakları göster
        </Link>
      </EmptyState>
    );
  }

  if (district && type === "veteriner") {
    return (
      <EmptyState message={`${ilce} için rehberimizde doğrulanmış veteriner kliniği kaydı bulunamadı.`}>
        <Link href={guideHref({ type: "veteriner" })} className={BUTTON}>
          Tüm ilçelerdeki veteriner kliniklerini göster
        </Link>
      </EmptyState>
    );
  }

  if (district) {
    return (
      <EmptyState message={`${ilce} için rehberimizde doğrulanmış kurum kaydı bulunamadı.`}>
        <Link href="/rehber" className={BUTTON}>
          Tüm ilçelerdeki kurumları göster
        </Link>
      </EmptyState>
    );
  }

  return (
    <EmptyState message="Bu filtreye uygun doğrulanmış kurum kaydı bulunamadı.">
      <Link href="/rehber" className={SECONDARY}>
        Filtreleri temizle
      </Link>
    </EmptyState>
  );
}
