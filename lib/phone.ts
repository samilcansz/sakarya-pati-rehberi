// Türkiye telefon numaraları: kayıt E.164 (+902641234567), gösterim "0264 123 45 67".
// İstisna: 444'lü çağrı merkezi hatları alan kodsuz 7 hane olarak saklanır (4449054),
// "444 90 54" diye gösterilir ve tel:4449054 olarak aranır.

/**
 * Girilen numarayı kayıt biçimine çevirir (E.164; 444'lü hatlar 7 hane). Geçersizse null döner.
 * Kabul edilenler: "0264 123 45 67", "264 123 45 67", "+90 264 123 45 67",
 * "0090...", "(0264) 123-45-67", "444 54 54" (444'lü hatlar).
 */
export function toE164(input: string | null | undefined): string | null {
  if (!input) return null;
  let digits = input.replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) digits = digits.slice(1);
  else if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.includes("+")) return null;

  // 444 XX XX biçimindeki çağrı merkezi numaraları (önünde 90 / 0 olsa da)
  const callCenter = digits.match(/^(?:90|0)?(444\d{4})$/);
  if (callCenter) return callCenter[1];

  if (digits.startsWith("90") && digits.length === 12) digits = digits.slice(2);
  else if (digits.startsWith("0") && digits.length === 11) digits = digits.slice(1);

  // 10 haneli ulusal numara: 2xx/3xx/4xx sabit hat, 5xx cep, 8xx özel servis
  if (/^[2-58]\d{9}$/.test(digits)) return `+90${digits}`;
  return null;
}

export function isValidPhone(input: string | null | undefined): boolean {
  return toE164(input) !== null;
}

/** Kayıtlı numarayı okunur biçime çevirir: +902641234567 → "0264 123 45 67", 4449054 → "444 90 54". */
export function formatPhone(e164: string | null | undefined): string {
  if (!e164) return "";
  const national = callCenterNumber(e164) ?? (e164.startsWith("+90") ? e164.slice(3) : e164.replace(/^\+/, ""));
  if (/^\d{10}$/.test(national)) {
    return `0${national.slice(0, 3)} ${national.slice(3, 6)} ${national.slice(6, 8)} ${national.slice(8)}`;
  }
  if (/^444\d{4}$/.test(national)) {
    return `444 ${national.slice(3, 5)} ${national.slice(5)}`;
  }
  return e164;
}

/** 444'lü hat ise 7 haneli numara (eski "+90444…" kayıtları dahil), değilse null. */
function callCenterNumber(value: string): string | null {
  return value.match(/^(?:\+90)?(444\d{4})$/)?.[1] ?? null;
}

/** `tel:` bağlantısı için değer. 444'lü hatlar alan kodsuz aranır: tel:4449054. */
export function telHref(phone: string): string {
  return `tel:${callCenterNumber(phone) ?? phone}`;
}
