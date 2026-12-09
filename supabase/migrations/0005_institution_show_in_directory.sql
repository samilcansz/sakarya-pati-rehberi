-- 0005: Kurumun rehberde listelenip listelenmeyeceği
--
-- is_active = false  → kurum hiçbir herkese açık sorguda görünmez (RLS); ona bağlı ilanlardaki
--                      klinik adı/telefonu da okunamaz.
-- show_in_directory = false → kurum aktif kalır (ilanlardaki klinik kutusu ve klinik paneli çalışır)
--                      ama /rehber listesinde ve rehber sayılarında yer almaz. Ör. DEMO test kaydı.
--
-- RLS değişmez: görünürlük hâlâ is_active ile belirlenir; show_in_directory sadece rehber
-- sorgularının filtresidir (gizli bir bilgi değildir).
-- Tekrar çalıştırılabilir.

alter table institutions
  add column if not exists show_in_directory boolean not null default true;

-- Rehber sorgusu: aktif ve rehberde gösterilen kurumlar, ilçe + tür filtresiyle
create index if not exists institutions_directory_idx
  on institutions (district, type) where is_active and show_in_directory;

-- DEMO test kaydı (scripts/demo-data.ts) rehberde görünmesin; ilanlar ve klinik paneli etkilenmez.
update institutions
   set show_in_directory = false
 where source_url = 'https://ornek.test/demo-kurum'
   and show_in_directory;
