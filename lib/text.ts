const TR_MAP: Record<string, string> = {
  ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", â: "a", î: "i", û: "u",
};

/**
 * Arama için metni sadeleştirir: büyük/küçük harf ve Türkçe karakter duyarsız.
 * "İSKENDER", "iskender" ve "Iskender" → "iskender"; "Çağlar" → "caglar".
 */
export function normalizeForSearch(value: string): string {
  return value
    .toLocaleLowerCase("tr")
    .replace(/[çğıöşüâîû]/g, (ch) => TR_MAP[ch] ?? ch)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
