-- =====================================================================
-- Sakarya Pati Rehberi — seed.sql
-- 0001_init.sql'den SONRA SQL Editor'de çalıştır. Tekrar çalıştırmak güvenlidir.
--
-- KURAL: Kurum adı, adres, telefon, saat veya kabul koşulu UYDURULMAZ.
-- Bilinmeyen alanlar null bırakılır; doğrulanmış kayıtlar data/kurumlar.csv
-- üzerinden scripts/import-institutions.ts ile eklenir.
-- =====================================================================

-- 16 ilçe (lib/constants.ts ile aynı sıra ve slug'lar)
insert into districts (slug, name, sort_order) values
  ('adapazari',  'Adapazarı',   1),
  ('akyazi',     'Akyazı',      2),
  ('arifiye',    'Arifiye',     3),
  ('erenler',    'Erenler',     4),
  ('ferizli',    'Ferizli',     5),
  ('geyve',      'Geyve',       6),
  ('hendek',     'Hendek',      7),
  ('karapurcek', 'Karapürçek',  8),
  ('karasu',     'Karasu',      9),
  ('kaynarca',   'Kaynarca',   10),
  ('kocaali',    'Kocaali',    11),
  ('pamukova',   'Pamukova',   12),
  ('sapanca',    'Sapanca',    13),
  ('serdivan',   'Serdivan',   14),
  ('sogutlu',    'Söğütlü',    15),
  ('tarakli',    'Taraklı',    16)
on conflict (slug) do update
  set name = excluded.name,
      sort_order = excluded.sort_order;


-- ---------------------------------------------------------------------
-- 1) Sakarya Büyükşehir Belediyesi geçici bakımevi
--    İlçe: Adapazarı (Karaman bölgesi) — kullanıcı doğruladı.
--    Adres ve telefon: null (kullanıcı doğrulayıp dolduracak).
--    Ziyaret saati kaynağı (kullanıcı doğruladı):
--      https://sakarya.bel.tr/tr/Haber/sokaktaki-can-dostlari-buyuksehirin-‘pati-izi-projesiyle-sicak-yuvaya-kavusuyor/23096
--    İlk kaynak:
--      https://www.sakarya.bel.tr/tr/Haber/can-dostlarin-sakaryada-devasa-bir-sifa-yuvasi-var/21417
-- ---------------------------------------------------------------------
insert into institutions
  (name, type, district, address, phone, hours, acceptance_notes, source_url, last_checked_at, is_active)
select
  'Sakarya Büyükşehir Belediyesi Sokak Hayvanları Geçici Bakımevi ve Rehabilitasyon Merkezi',
  'bakimevi',
  'adapazari',
  null,
  null,
  'Sahiplendirme ziyareti: her gün 14.00–16.00',
  null,
  'https://sakarya.bel.tr/tr/Haber/sokaktaki-can-dostlari-buyuksehirin-‘pati-izi-projesiyle-sicak-yuvaya-kavusuyor/23096',
  date '2026-12-06',
  true
where not exists (
  select 1 from institutions
  where name = 'Sakarya Büyükşehir Belediyesi Sokak Hayvanları Geçici Bakımevi ve Rehabilitasyon Merkezi'
);


-- ---------------------------------------------------------------------
-- 2) Serdivan Belediyesi Sahiplendirme Platformu ile ilişkili kayıt
--    TODO (kullanıcı): kaydın TÜRÜNÜ, ADINI ve iletişim bilgisini doğrula.
--    Tür henüz doğrulanmadığı için kayıt PASİF eklenir (is_active = false):
--    rehberde görünmez. Doğruladıktan sonra Yönetim > Kurumlar ekranından
--    (8. adım) veya SQL ile düzeltip aktifleştir:
--      update institutions
--         set name = '...', type = '...', address = '...', phone = '+90...',
--             last_checked_at = current_date, is_active = true
--       where source_url = 'https://candostlar.serdivan.bel.tr/';
-- ---------------------------------------------------------------------
insert into institutions
  (name, type, district, address, phone, hours, acceptance_notes, source_url, last_checked_at, is_active)
select
  'Serdivan Belediyesi Sahiplendirme Platformu',
  'barinak',          -- DOĞRULANMADI, yer tutucu
  'serdivan',
  null,
  null,
  null,
  null,
  'https://candostlar.serdivan.bel.tr/',
  date '2026-12-06',
  false
where not exists (
  select 1 from institutions where source_url = 'https://candostlar.serdivan.bel.tr/'
);
