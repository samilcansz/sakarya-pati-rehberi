-- =====================================================================
-- Demo: 2 örnek kayıp/bulundu ilanı + 3 örnek iş ilanı (ESKİ, fotoğrafsız sürüm)
--
-- ÖNERİLEN: `npm run demo:ekle` (scripts/demo-data.ts) aynı türde ilanları fotoğraflı ve demo bireysel
-- hesaba bağlı olarak oluşturur ve bu dosyanın örneklerini siler. İkisini birlikte kullanma.
-- (0002_lost_pets.sql ve 0003_service_posts.sql'den SONRA çalıştır)
--
-- * is_sample = true → kartta ve detayda "Örnek ilan" rozeti görünür.
-- * Telefon numarası YOK: sayfada "Örnek ilan — arama kapalı" yazar, "Ara" pasiftir.
-- * Kayıp ilanı fotoğrafları sitenin kendi dosyaları: public/images/demo/*.svg
--   (storage_path "/" ile başlarsa site içi dosya olarak gösterilir).
--   İş ilanları fotoğrafsızdır (fotoğraf isteğe bağlı); kartta hizmet ikonu görünür.
-- * Ad, mahalle ve açıklamalar örnektir; gerçek bir hayvanı veya kişiyi anlatmaz.
--
-- Tekrar çalıştırılabilir: önce eski örnekleri siler.
--
-- * Örnek SAHİPLENDİRME ilanları bu dosyada değil: fotoğrafların Storage'a yüklenmesi ve DEMO klinik
--   hesabı gerektiği için `npm run demo:ekle` oluşturur (scripts/demo-data.ts; 6 ilan: Karabaş, Pamuk,
--   Minnoş, Duman, Paşa, Fıstık; fotoğraflar data/demo-fotolar/). `npm run demo:sil` hepsini siler.
--
-- SİLMEK İÇİN (fotoğraf satırları da silinir):
--   delete from lost_pet_posts where is_sample;
--   delete from service_posts where is_sample;
-- =====================================================================

begin;

delete from lost_pet_posts where is_sample;

insert into lost_pet_posts
  (id, user_id, kind, species, pet_name, district, neighborhood, event_date,
   distinguishing_marks, description, contact_phone, phone_consent_at, status, is_sample, published_at)
values
  ('00000000-0000-4000-8000-00000000de01', null, 'kayip', 'kedi', 'Pamuk', 'serdivan', null, current_date - 2,
   'Bembeyaz, kısa tüylü. Mavi tasmalı, tasmada sarı bir boncuk var.',
   'Bu bir örnek ilandır; sitenin nasıl çalıştığını göstermek için eklendi. Gerçek bir ilanda burada hayvanın nerede ve nasıl kaybolduğu, huyları ve görenlerin ne yapması gerektiği yazar.',
   null, null, 'published', true, now() - interval '1 hour'),
  ('00000000-0000-4000-8000-00000000de02', null, 'bulundu', 'kopek', null, 'adapazari', null, current_date - 1,
   'Kahverengi, göğsü açık sarı, sarkık kulaklı. Kırmızı tasma takıyor.',
   'Bu bir örnek ilandır; sitenin nasıl çalıştığını göstermek için eklendi. Gerçek bir ilanda burada hayvanın nerede bulunduğu, şu an nerede kaldığı ve sahibinin kendini nasıl tanıtması gerektiği yazar.',
   null, null, 'published', true, now() - interval '2 hours');

insert into lost_pet_photos (post_id, storage_path, sort_order) values
  ('00000000-0000-4000-8000-00000000de01', '/images/demo/ornek-kayip-kedi.svg', 0),
  ('00000000-0000-4000-8000-00000000de02', '/images/demo/ornek-bulunan-kopek.svg', 0);

-- İş ilanları (bakıcı / gezdirici)
insert into service_posts
  (id, user_id, kind, service_type, species, district, title, description,
   is_flexible, start_date, end_date, price_text, contact_phone, phone_consent_at, adult_confirmed_at,
   status, is_sample, published_at)
values
  ('00000000-0000-4000-8000-00000000df01', null, 'arayan', 'evde_bakim', 'kedi', 'sapanca',
   'Tatil süresince kedime evde bakım aranıyor',
   'Bu bir örnek ilandır; sitenin nasıl çalıştığını göstermek için eklendi. Gerçek bir ilanda burada kaç gün, günde kaç ziyaret gerektiği, mama ve kum düzeni, hayvanın huyları ve beklentiler yazar.',
   false, current_date + 14, current_date + 18, 'Görüşülür', null, null, null,
   'published', true, now() - interval '30 minutes'),
  ('00000000-0000-4000-8000-00000000df02', null, 'veren', 'gezdirme', 'kopek', 'serdivan',
   'Hafta içi köpek gezdirme hizmeti',
   'Bu bir örnek ilandır; sitenin nasıl çalıştığını göstermek için eklendi. Gerçek bir ilanda burada hangi gün ve saatlerde gezdirme yapılabileceği, kaç köpekle ilgilenilebileceği, deneyim ve tanışma koşulları yazar.',
   true, null, null, 'Görüşülür', null, null, null,
   'published', true, now() - interval '90 minutes'),
  ('00000000-0000-4000-8000-00000000df03', null, 'veren', 'konaklama', 'kedi', 'adapazari',
   'Kısa süreli kedi konaklaması (bakıcının evinde)',
   'Bu bir örnek ilandır; sitenin nasıl çalıştığını göstermek için eklendi. Gerçek bir ilanda burada evin koşulları, aynı anda kaç hayvan kabul edildiği, evde başka hayvan olup olmadığı ve tanışma koşulları yazar.',
   true, null, null, 'Görüşülür', null, null, null,
   'published', true, now() - interval '3 hours');

commit;
