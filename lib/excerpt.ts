/**
 * Metnin başından ~`max` karakterlik özet. Önce tam cümleler alınır; devamı varsa son noktalama
 * atılıp "…" eklenir. İlk cümle tek başına uzunsa kelime sınırında kesilir (kelime ortasında asla).
 */
export function excerpt(text: string, max = 160): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;

  const sentences = clean.match(/[^.!?…]+[.!?…]+["”’)]*\s*/g) ?? [];
  let out = "";
  for (const s of sentences) {
    if ((out + s).trim().length > max) break;
    out += s;
  }
  out = out.trim();
  if (out) return out.replace(/[.!?…]+$/, "") + "…";

  const cut = clean.slice(0, max + 1);
  const atWord = cut.slice(0, Math.max(cut.lastIndexOf(" "), Math.floor(max * 0.6)));
  return atWord.replace(/[\s,;:–—-]+$/, "") + "…";
}
