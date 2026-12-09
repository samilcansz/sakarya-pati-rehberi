/**
 * Kurum CSV'si → institutions tablosu (rehber)
 *
 * Kullanım (sadece yerelde, .env.local'de SUPABASE_SERVICE_ROLE_KEY gerekir):
 *   npm run import:institutions -- --file data/sakarya_kurumlar_eklenecek.csv --dry-run   # rapor, yazmaz
 *   npm run import:institutions -- --file data/sakarya_kurumlar_eklenecek.csv             # yazar
 *   (--file verilmezse data/kurumlar.csv okunur)
 *
 * CSV başlığı (sıra önemli değil):
 *   ad,tur,ilce,telefon,telefon_turu,web_sitesi,adres,lat,lng
 *   + içe aktarılmayan, yalnızca bilgi amaçlı sütunlar: orijinal_ad, not
 *
 * Kurallar:
 *  - ad / telefon / adres olduğu gibi alınır (sadece baştaki-sondaki boşluk kırpılır).
 *  - telefon E.164 (+902641234567) veya 7 haneli 444'lü hat (4449054) olmalı.
 *  - telefon_turu boşsa "kurum". web_sitesi → website ve source_url (yoksa ikisi de boş).
 *  - ilçesi boş satır EKLENMEZ, raporda "ilçesi boş" olarak listelenir.
 *  - last_checked_at = bugün (Türkiye saati).
 *  - Aynı ad + ilçe veritabanında zaten varsa (büyük/küçük harf ve boşluk farkı gözetmeden) EKLENMEZ, raporlanır.
 *  - Bir satır bile hatalıysa hiçbir şey yazılmaz. Ekleme tek istekte yapılır (ya hepsi ya hiçbiri).
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { DISTRICT_SLUGS, districtName, INSTITUTION_TYPE_LABELS, INSTITUTION_TYPES, PHONE_LABELS } from "../lib/constants";

const REQUIRED = ["ad", "tur", "ilce", "telefon", "telefon_turu", "web_sitesi", "adres", "lat", "lng"] as const;
const IGNORED = ["orijinal_ad", "not"] as const;

export function parseCsv(text: string): string[][] {
  text = text.replace(/^﻿/, "");
  const firstLine = text.split(/\r?\n/, 1)[0] ?? "";
  const delimiter = firstLine.includes(";") && !firstLine.includes(",") ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') inQuotes = false;
      else field += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === delimiter) { row.push(field); field = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.some((c) => c.trim() !== "")) rows.push(row);
      row = [];
    } else field += ch;
  }
  row.push(field);
  if (row.some((c) => c.trim() !== "")) rows.push(row);
  return rows;
}

const emptyToNull = (v: string) => (v.trim() === "" ? null : v.trim());
const coordinate = (min: number, max: number) =>
  z.string().trim().transform((v, ctx) => {
    const n = Number(v.replace(",", "."));
    if (v === "" || !Number.isFinite(n) || n < min || n > max) {
      ctx.addIssue({ code: "custom", message: `geçersiz koordinat: "${v}"` });
      return z.NEVER;
    }
    return n;
  });

const rowSchema = z.object({
  ad: z.string().trim().min(2, "ad boş"),
  tur: z.enum(INSTITUTION_TYPES, { message: `tur şunlardan biri olmalı: ${INSTITUTION_TYPES.join(", ")}` }),
  ilce: z.string().trim(),
  telefon: z
    .string()
    .trim()
    .refine((v) => v === "" || /^\+[1-9]\d{6,14}$/.test(v) || /^444\d{4}$/.test(v), {
      message: "telefon E.164 (+90…) veya 7 haneli 444'lü hat olmalı",
    })
    .transform(emptyToNull),
  telefon_turu: z.string().trim().transform((v) => v || "kurum").pipe(z.enum(PHONE_LABELS, { message: "telefon_turu kurum veya belediye_hatti olmalı" })),
  web_sitesi: z
    .string()
    .trim()
    .transform(emptyToNull)
    .pipe(z.url({ protocol: /^https?$/, message: "web_sitesi http(s) adresi olmalı" }).nullable()),
  adres: z.string().transform(emptyToNull),
  lat: coordinate(-90, 90),
  lng: coordinate(-180, 180),
});

export type InstitutionRecord = {
  name: string;
  type: (typeof INSTITUTION_TYPES)[number];
  district: (typeof DISTRICT_SLUGS)[number];
  address: string | null;
  lat: number;
  lng: number;
  phone: string | null;
  phone_label: (typeof PHONE_LABELS)[number];
  website: string | null;
  source_url: string | null;
  last_checked_at: string;
};

export type ParsedFile = {
  records: { line: number; record: InstitutionRecord }[];
  /** İlçesi boş olduğu için eklenmeyecek satırlar. */
  noDistrict: { line: number; name: string }[];
  errors: string[];
};

function todayInIstanbul(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(new Date());
}

/** Ad karşılaştırması: büyük/küçük harf (Türkçe) ve fazla boşluk farkı yok sayılır. */
export const nameKey = (name: string, district: string) =>
  `${name.trim().replace(/\s+/g, " ").toLocaleLowerCase("tr-TR")}|${district}`;

/** CSV'yi okur ve doğrular; veritabanına dokunmaz. */
export function loadFile(file: string, today = todayInIstanbul()): ParsedFile {
  const [header, ...dataRows] = parseCsv(readFileSync(file, "utf8"));
  const cols = (header ?? []).map((h) => h.trim());
  const errors: string[] = [];

  const missing = REQUIRED.filter((c) => !cols.includes(c));
  const unknown = cols.filter((c) => !(REQUIRED as readonly string[]).includes(c) && !(IGNORED as readonly string[]).includes(c));
  if (missing.length || unknown.length) {
    errors.push(
      `Başlık satırı hatalı.${missing.length ? ` Eksik: ${missing.join(", ")}.` : ""}${unknown.length ? ` Bilinmeyen: ${unknown.join(", ")}.` : ""}` +
        `\n    Beklenen: ${REQUIRED.join(",")} (+ isteğe bağlı, içe aktarılmayan: ${IGNORED.join(", ")})`,
    );
    return { records: [], noDistrict: [], errors };
  }

  const records: ParsedFile["records"] = [];
  const noDistrict: ParsedFile["noDistrict"] = [];
  const seen = new Map<string, number>();
  dataRows.forEach((cells, i) => {
    const line = i + 2;
    const raw = Object.fromEntries(REQUIRED.map((c) => [c, cells[cols.indexOf(c)] ?? ""]));
    const parsed = rowSchema.safeParse(raw);
    if (!parsed.success) {
      errors.push(`Satır ${line} (${raw.ad || "adsız"}): ${parsed.error.issues.map((e) => e.message).join("; ")}`);
      return;
    }
    const r = parsed.data;

    const district = r.ilce;
    if (district === "") {
      noDistrict.push({ line, name: r.ad });
      return;
    }
    if (!(DISTRICT_SLUGS as readonly string[]).includes(district)) {
      errors.push(`Satır ${line} (${r.ad}): geçersiz ilçe slug'ı "${district}"`);
      return;
    }

    const key = nameKey(r.ad, district);
    if (seen.has(key)) {
      errors.push(`Satır ${line} (${r.ad}): aynı ad + ilçe dosyada ${seen.get(key)}. satırda da var`);
      return;
    }
    seen.set(key, line);

    records.push({
      line,
      record: {
        name: r.ad,
        type: r.tur,
        district: district as InstitutionRecord["district"],
        address: r.adres,
        lat: r.lat,
        lng: r.lng,
        phone: r.telefon,
        phone_label: r.telefon_turu,
        website: r.web_sitesi,
        source_url: r.web_sitesi,
        last_checked_at: today,
      },
    });
  });
  return { records, noDistrict, errors };
}

function argValue(flag: string): string | undefined {
  const i = process.argv.indexOf(flag);
  if (i !== -1) return process.argv[i + 1];
  return process.argv.find((a) => a.startsWith(`${flag}=`))?.slice(flag.length + 1);
}

function table(rows: [string, number][]): string {
  const width = Math.max(...rows.map(([k]) => k.length));
  return rows.map(([k, n]) => `    ${k.padEnd(width)}  ${String(n).padStart(3)}`).join("\n");
}

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const file = resolve(process.cwd(), argValue("--file") ?? "data/kurumlar.csv");
  const { records, noDistrict, errors } = loadFile(file);

  if (errors.length) {
    console.error(`${errors.length} hata bulundu, hiçbir şey yazılmadı:\n` + errors.map((e) => "  - " + e).join("\n"));
    process.exit(1);
  }
  if (records.length === 0) {
    console.log(`${file} içinde veri satırı yok. Yapılacak bir şey yok.`);
    return;
  }

  try { process.loadEnvFile(".env.local"); } catch { /* ortamda tanımlı olabilir */ }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.error(".env.local içinde NEXT_PUBLIC_SUPABASE_URL ve SUPABASE_SERVICE_ROLE_KEY tanımlı olmalı.");
    process.exit(1);
  }
  const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  // Mevcut kayıtlar (pasifler dahil; service role RLS'e takılmaz)
  const { data: existing, error: readError } = await supabase.from("institutions").select("id,name,district,is_active");
  if (readError) throw new Error(`Mevcut kurumlar okunamadı: ${readError.message}`);
  const existingKeys = new Map(existing.map((e) => [nameKey(e.name, e.district), e]));

  const toInsert = records.filter(({ record }) => !existingKeys.has(nameKey(record.name, record.district)));
  const skipped = records.filter(({ record }) => existingKeys.has(nameKey(record.name, record.district)));

  // ---- Rapor ----
  console.log(`Dosya: ${file}`);
  console.log(`Geçerli satır: ${records.length} · İlçesi boş (eklenmeyecek): ${noDistrict.length} · Veritabanında şu an: ${existing.length} kurum`);
  console.log(`Eklenecek: ${toInsert.length} · Atlanacak (zaten var): ${skipped.length}\n`);

  const byType = INSTITUTION_TYPES.map((t) => [INSTITUTION_TYPE_LABELS[t], toInsert.filter((r) => r.record.type === t).length] as [string, number]);
  console.log("Türe göre (eklenecek):\n" + table(byType.filter(([, n]) => n > 0)) + "\n");

  const byDistrict = DISTRICT_SLUGS.map((d) => [districtName(d), toInsert.filter((r) => r.record.district === d).length] as [string, number]);
  console.log("İlçeye göre (eklenecek):\n" + table(byDistrict.filter(([, n]) => n > 0)));
  const none = byDistrict.filter(([, n]) => n === 0).map(([d]) => d);
  if (none.length) console.log(`    (kayıt eklenmeyen ilçeler: ${none.join(", ")})`);
  console.log();

  if (skipped.length) {
    console.log("Atlananlar (aynı ad + ilçe zaten var):");
    skipped.forEach(({ line, record }) => console.log(`  - [satır ${line}] ${record.name} — ${districtName(record.district)}`));
    console.log();
  }

  if (noDistrict.length) {
    console.log("Eklenmeyecekler (ilçesi boş):");
    noDistrict.forEach(({ line, name }) => console.log(`  - [satır ${line}] ${name}`));
    console.log();
  }

  // Bilgi: aynı telefonu / aynı koordinatı paylaşan kayıtlar, telefonsuz ve web sitesiz kayıtlar
  const groupBy = (f: (r: InstitutionRecord) => string | null) => {
    const m = new Map<string, InstitutionRecord[]>();
    toInsert.forEach(({ record }) => {
      const k = f(record);
      if (k) m.set(k, [...(m.get(k) ?? []), record]);
    });
    return [...m.entries()].filter(([, v]) => v.length > 1);
  };
  const sharedPhone = groupBy((r) => r.phone);
  const sharedCoords = groupBy((r) => `${r.lat}, ${r.lng}`);
  if (sharedPhone.length || sharedCoords.length) {
    console.log("Dikkat (yazılmasını engellemez):");
    sharedPhone.forEach(([p, rs]) => console.log(`  - Aynı telefon ${p}: ${rs.map((r) => `${r.name} (${districtName(r.district)})`).join(" / ")}`));
    sharedCoords.forEach(([c, rs]) => console.log(`  - Aynı koordinat ${c}: ${rs.map((r) => r.name).join(" / ")}`));
    console.log();
  }
  const noPhone = toInsert.filter((r) => !r.record.phone);
  console.log(`Telefonsuz (kartta "Telefon bilgisi bulunamadı"): ${noPhone.length}${noPhone.length ? " — " + noPhone.map((r) => r.record.name).join(", ") : ""}`);
  console.log(`444'lü hat: ${toInsert.filter((r) => r.record.phone?.startsWith("444")).length} · Belediye hattı etiketli: ${toInsert.filter((r) => r.record.phone_label === "belediye_hatti").length}`);
  console.log(`Web sitesi olan (kaynak = web sitesi): ${toInsert.filter((r) => r.record.website).length} · Bağlantısız: ${toInsert.filter((r) => !r.record.website).length}`);
  console.log(`Adresi boş: ${toInsert.filter((r) => !r.record.address).length} · last_checked_at: ${toInsert[0]?.record.last_checked_at ?? "-"}\n`);

  if (dryRun) {
    console.log("--dry-run: veritabanına hiçbir şey yazılmadı.");
    return;
  }
  if (toInsert.length === 0) {
    console.log("Eklenecek yeni kayıt yok.");
    return;
  }

  // Tek istek = tek SQL ifadesi: bir satır reddedilirse hiçbiri eklenmez.
  const { error } = await supabase.from("institutions").insert(toInsert.map((r) => r.record));
  if (error) {
    const hint = /website|source_url|phone_format|phone_is_e164/.test(error.message)
      ? "\n  → supabase/migrations/0004_institution_website.sql SQL Editor'de çalıştırıldı mı?"
      : "";
    throw new Error(`Ekleme başarısız, hiçbir kayıt yazılmadı: ${error.message}${hint}`);
  }
  console.log(`Tamamlandı: ${toInsert.length} kurum eklendi, ${skipped.length} atlandı (zaten var), ${noDistrict.length} eklenmedi (ilçesi boş).`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
}
