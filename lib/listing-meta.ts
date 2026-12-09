import { ANIMAL_SEX_LABELS, districtName, SPECIES_LABELS, type AnimalSex, type Species } from "@/lib/constants";

/** "Köpek · Erkek · Yaklaşık 3 yaş · Adapazarı" — bilinmeyen alanlar atlanır. */
export function listingMeta(l: { species: Species; sex: AnimalSex; age_text: string | null; district: string }): string {
  return [
    SPECIES_LABELS[l.species],
    l.sex !== "bilinmiyor" ? ANIMAL_SEX_LABELS[l.sex] : null,
    l.age_text?.trim() || null,
    districtName(l.district),
  ]
    .filter(Boolean)
    .join(" · ");
}
