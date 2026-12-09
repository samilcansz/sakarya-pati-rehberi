-- =====================================================================
-- Kayıp/bulundu ilanları — trigger + RLS testleri
-- 0001_init.sql, seed.sql ve 0002_lost_pets.sql'den SONRA çalıştır.
--
-- Supabase SQL Editor'e tamamını yapıştırıp çalıştır. Test kullanıcıları ve
-- ilanları geçici olarak oluşturulur; sonunda ROLLBACK ile hepsi geri alınır.
--
-- Sonuç:
--   * Hepsi geçerse son satırda "TÜM KAYIP İLANI TESTLERİ GEÇTİ" yazar.
--   * Bir test başarısızsa çalışma durur ve hata "TEST BAŞARISIZ [Lxx]: ..."
--     ile başlar.
--
-- Kullanıcı taklidi: "set local role authenticated" + request.jwt.claims
-- (Supabase API'sinden gelen istekle aynı RLS ve trigger kuralları).
-- Storage politikaları burada test edilmez (Storage API üzerinden çalışır).
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- Hazırlık (postgres)
-- ---------------------------------------------------------------------
insert into districts (slug, name, sort_order) values
  ('adapazari', 'Adapazarı', 1), ('serdivan', 'Serdivan', 14)
on conflict (slug) do nothing;

-- Kullanıcı kaydı: /kayit klinik metadata'sı göndermez
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-00000000a101', 'test-yonetici-k@ornek.test', '{}'),
  ('00000000-0000-4000-8000-00000000d001', 'test-kullanici1@ornek.test', '{}'),
  ('00000000-0000-4000-8000-00000000d002', 'test-kullanici2@ornek.test', '{"email_verified":true}');
insert into admins (user_id) values ('00000000-0000-4000-8000-00000000a101');

-- L01: normal kullanıcı için klinik başvurusu oluşmadı
do $$ begin
  if exists (select 1 from clinic_accounts where user_id in (
      '00000000-0000-4000-8000-00000000d001', '00000000-0000-4000-8000-00000000d002')) then
    raise exception 'TEST BAŞARISIZ [L01]: normal kullanıcı için clinic_accounts satırı oluştu';
  end if;
end $$;

-- ---------------------------------------------------------------------
-- Ziyaretçi ilan veremez
-- ---------------------------------------------------------------------
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

-- L02
do $$ begin
  insert into lost_pet_posts (kind, species, district, event_date, distinguishing_marks, description, contact_phone, phone_consent_at)
  values ('kayip', 'kedi', 'serdivan', current_date, 'Beyaz, mavi tasma', 'Ziyaretçiden gelen ilan denemesi, kabul edilmemeli.', '+905321112233', now());
  raise exception 'TEST BAŞARISIZ [L02]: ziyaretçi ilan verebildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

-- ---------------------------------------------------------------------
-- Kullanıcı 1 ilan verir
-- ---------------------------------------------------------------------
reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000d001","role":"authenticated"}', true);

-- Sahte durum/sahip/örnek işareti gönderilir; trigger hepsini ezmeli.
insert into lost_pet_posts
  (id, user_id, kind, species, pet_name, district, neighborhood, event_date, distinguishing_marks, description,
   contact_phone, phone_consent_at, status, review_note, is_sample, published_at, resolved_at)
values
  ('00000000-0000-4000-8000-0000000000e1', '00000000-0000-4000-8000-00000000d002',
   'kayip', 'kedi', 'Pamuk', 'serdivan', 'Kemalpaşa', current_date - 1, 'Beyaz, mavi tasmalı',
   'Dün akşam evden çıktı, geri dönmedi. Ürkek ama sevecen.', '+905321112233', now(),
   'published', 'sahte not', true, now(), now());

-- L03: insert her zaman pending, sahibi auth.uid(), örnek değil
do $$ begin
  if not exists (select 1 from lost_pet_posts where id = '00000000-0000-4000-8000-0000000000e1'
                   and status = 'pending' and user_id = '00000000-0000-4000-8000-00000000d001'
                   and is_sample = false and review_note is null and published_at is null and resolved_at is null) then
    raise exception 'TEST BAŞARISIZ [L03]: insert sırasında korumalı alanlar ezilmedi';
  end if;
end $$;

-- L04: telefon yayın onayı olmadan ilan verilemez
do $$ begin
  insert into lost_pet_posts (kind, species, district, event_date, distinguishing_marks, description, contact_phone)
  values ('bulundu', 'kopek', 'adapazari', current_date, 'Kahverengi', 'Onay kutusu işaretlenmeden gönderilen ilan.', '+905321112233');
  raise exception 'TEST BAŞARISIZ [L04]: telefon onayı olmadan ilan kaydedildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

-- L04b: telefonsuz gerçek ilan verilemez
do $$ begin
  insert into lost_pet_posts (kind, species, district, event_date, distinguishing_marks, description, phone_consent_at)
  values ('bulundu', 'kopek', 'adapazari', current_date, 'Kahverengi', 'Telefon numarası olmadan gönderilen ilan.', now());
  raise exception 'TEST BAŞARISIZ [L04b]: telefonsuz ilan kaydedildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

-- L05: ileri tarihli ilan verilemez
do $$ begin
  insert into lost_pet_posts (kind, species, district, event_date, distinguishing_marks, description, contact_phone, phone_consent_at)
  values ('kayip', 'kedi', 'serdivan', current_date + 5, 'Siyah', 'İleri bir tarihte kaybolduğu söylenen ilan.', '+905321112233', now());
  raise exception 'TEST BAŞARISIZ [L05]: ileri tarihli ilan kaydedildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

-- L06: yanlış dosya yoluyla fotoğraf eklenemez
do $$ begin
  insert into lost_pet_photos (post_id, storage_path)
  values ('00000000-0000-4000-8000-0000000000e1', '00000000-0000-4000-8000-00000000d002/00000000-0000-4000-8000-0000000000e1/a.webp');
  raise exception 'TEST BAŞARISIZ [L06]: başka kullanıcının klasörüne fotoğraf yolu kabul edildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

-- Doğru yolla 4 fotoğraf
insert into lost_pet_photos (post_id, storage_path, sort_order) values
  ('00000000-0000-4000-8000-0000000000e1', '00000000-0000-4000-8000-00000000d001/00000000-0000-4000-8000-0000000000e1/1.webp', 0),
  ('00000000-0000-4000-8000-0000000000e1', '00000000-0000-4000-8000-00000000d001/00000000-0000-4000-8000-0000000000e1/2.webp', 1),
  ('00000000-0000-4000-8000-0000000000e1', '00000000-0000-4000-8000-00000000d001/00000000-0000-4000-8000-0000000000e1/3.webp', 2),
  ('00000000-0000-4000-8000-0000000000e1', '00000000-0000-4000-8000-00000000d001/00000000-0000-4000-8000-0000000000e1/4.webp', 3);

-- L07: 5. fotoğraf reddedilir
do $$ begin
  insert into lost_pet_photos (post_id, storage_path)
  values ('00000000-0000-4000-8000-0000000000e1', '00000000-0000-4000-8000-00000000d001/00000000-0000-4000-8000-0000000000e1/5.webp');
  raise exception 'TEST BAŞARISIZ [L07]: 5. fotoğraf eklenebildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

-- L08: kullanıcı durumu doğrudan published yapamaz
do $$ begin
  update lost_pet_posts set status = 'published' where id = '00000000-0000-4000-8000-0000000000e1';
  raise exception 'TEST BAŞARISIZ [L08]: kullanıcı ilanı kendisi yayına aldı';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

-- L09: kullanıcı is_sample / review_note / user_id / published_at alanlarını değiştiremez (sessizce korunur)
update lost_pet_posts
   set is_sample = true, review_note = 'kendi notum', user_id = '00000000-0000-4000-8000-00000000d002', published_at = now()
 where id = '00000000-0000-4000-8000-0000000000e1';
do $$ begin
  if not exists (select 1 from lost_pet_posts where id = '00000000-0000-4000-8000-0000000000e1'
                   and is_sample = false and review_note is null and published_at is null
                   and user_id = '00000000-0000-4000-8000-00000000d001' and status = 'pending') then
    raise exception 'TEST BAŞARISIZ [L09]: kullanıcı korumalı alanları değiştirebildi';
  end if;
end $$;

-- L10: pending ilan "resolved" yapılamaz (sadece yayındaki ilan kapatılır)
do $$ begin
  update lost_pet_posts set status = 'resolved' where id = '00000000-0000-4000-8000-0000000000e1';
  raise exception 'TEST BAŞARISIZ [L10]: incelemedeki ilan kapatılabildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

-- ---------------------------------------------------------------------
-- Ziyaretçi ve başka kullanıcı incelemedeki ilanı göremez/değiştiremez
-- ---------------------------------------------------------------------
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

-- L11
do $$ begin
  if exists (select 1 from lost_pet_posts where id = '00000000-0000-4000-8000-0000000000e1')
     or exists (select 1 from lost_pet_photos where post_id = '00000000-0000-4000-8000-0000000000e1') then
    raise exception 'TEST BAŞARISIZ [L11]: incelemedeki ilan ziyaretçiye göründü';
  end if;
end $$;

reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000d002","role":"authenticated"}', true);

-- L12: kullanıcı 2, kullanıcı 1'in ilanını göremez ve güncelleyemez
do $$
declare n int;
begin
  if exists (select 1 from lost_pet_posts where id = '00000000-0000-4000-8000-0000000000e1') then
    raise exception 'TEST BAŞARISIZ [L12]: başka kullanıcının incelemedeki ilanı göründü';
  end if;
  update lost_pet_posts set description = 'Başkasının ilanını değiştirme denemesi yapılıyor.'
   where id = '00000000-0000-4000-8000-0000000000e1';
  get diagnostics n = row_count;
  if n <> 0 then
    raise exception 'TEST BAŞARISIZ [L12]: başka kullanıcının ilanı güncellendi';
  end if;
end $$;

-- L13: kullanıcı 2, kullanıcı 1'in ilanına fotoğraf ekleyemez / silemez
do $$
declare n int;
begin
  begin
    insert into lost_pet_photos (post_id, storage_path)
    values ('00000000-0000-4000-8000-0000000000e1', '00000000-0000-4000-8000-00000000d002/00000000-0000-4000-8000-0000000000e1/x.webp');
    raise exception 'TEST BAŞARISIZ [L13]: başka kullanıcının ilanına fotoğraf eklendi';
  exception when others then
    if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
  end;
  delete from lost_pet_photos where post_id = '00000000-0000-4000-8000-0000000000e1';
  get diagnostics n = row_count;
  if n <> 0 then
    raise exception 'TEST BAŞARISIZ [L13]: başka kullanıcının fotoğrafı silindi';
  end if;
end $$;

-- ---------------------------------------------------------------------
-- Yönetici incelemesi
-- ---------------------------------------------------------------------
reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000a101","role":"authenticated"}', true);

-- L14: düzeltme isteği gerekçesiz olmaz
do $$ begin
  update lost_pet_posts set status = 'needs_changes', review_note = '  '
   where id = '00000000-0000-4000-8000-0000000000e1';
  raise exception 'TEST BAŞARISIZ [L14]: gerekçesiz düzeltme isteği kabul edildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

update lost_pet_posts set status = 'needs_changes', review_note = 'Mahalle adını kontrol eder misin?'
 where id = '00000000-0000-4000-8000-0000000000e1';

-- Kullanıcı düzeltir → tekrar pending, gerekçe temizlenir
reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000d001","role":"authenticated"}', true);
update lost_pet_posts set neighborhood = 'Kemalpaşa Mahallesi'
 where id = '00000000-0000-4000-8000-0000000000e1';

-- L15
do $$ begin
  if not exists (select 1 from lost_pet_posts where id = '00000000-0000-4000-8000-0000000000e1'
                   and status = 'pending' and review_note is null) then
    raise exception 'TEST BAŞARISIZ [L15]: düzeltilen ilan incelemeye dönmedi';
  end if;
end $$;

reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000a101","role":"authenticated"}', true);
update lost_pet_posts set status = 'published' where id = '00000000-0000-4000-8000-0000000000e1';

-- L16: yayına alındı, published_at atandı
do $$ begin
  if not exists (select 1 from lost_pet_posts where id = '00000000-0000-4000-8000-0000000000e1'
                   and status = 'published' and published_at is not null) then
    raise exception 'TEST BAŞARISIZ [L16]: yönetici onayı published_at atamadı';
  end if;
end $$;

-- Yayın zamanını geriye çek (sonraki onayda korunduğunu görmek için)
update lost_pet_posts set published_at = '2026-01-01T10:00:00Z' where id = '00000000-0000-4000-8000-0000000000e1';

-- ---------------------------------------------------------------------
-- Ziyaretçi yayındaki ilanı ve fotoğraflarını görür
-- ---------------------------------------------------------------------
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

-- L17
do $$ begin
  if not exists (select 1 from lost_pet_posts where id = '00000000-0000-4000-8000-0000000000e1' and contact_phone = '+905321112233')
     or (select count(*) from lost_pet_photos where post_id = '00000000-0000-4000-8000-0000000000e1') <> 4 then
    raise exception 'TEST BAŞARISIZ [L17]: yayındaki ilan veya fotoğrafları ziyaretçiye görünmedi';
  end if;
end $$;

-- L18: ziyaretçi güncelleyemez / silemez
do $$
declare n int;
begin
  begin
    update lost_pet_posts set status = 'removed' where id = '00000000-0000-4000-8000-0000000000e1';
    get diagnostics n = row_count;
    if n <> 0 then raise exception 'TEST BAŞARISIZ [L18]: ziyaretçi ilanı güncelledi'; end if;
  exception when others then
    if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
  end;
  begin
    delete from lost_pet_posts where id = '00000000-0000-4000-8000-0000000000e1';
    get diagnostics n = row_count;
    if n <> 0 then raise exception 'TEST BAŞARISIZ [L18]: ziyaretçi ilanı sildi'; end if;
  exception when others then
    if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
  end;
end $$;

-- ---------------------------------------------------------------------
-- Kullanıcı yayındaki ilanı düzenler / fotoğraf değiştirir
-- ---------------------------------------------------------------------
reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000d001","role":"authenticated"}', true);

update lost_pet_posts set description = 'Dün akşam evden çıktı, geri dönmedi. Ürkek ama sevecen. Kısırlaştırılmış.'
 where id = '00000000-0000-4000-8000-0000000000e1';

-- L19: metin değişince incelemeye döner, ilk yayın tarihi korunur
do $$ begin
  if not exists (select 1 from lost_pet_posts where id = '00000000-0000-4000-8000-0000000000e1'
                   and status = 'pending' and published_at = '2026-01-01T10:00:00Z') then
    raise exception 'TEST BAŞARISIZ [L19]: yayındaki ilan düzenlenince incelemeye dönmedi';
  end if;
end $$;

-- L20: kullanıcı kendi ilanını silemez (silme politikası yok)
do $$
declare n int;
begin
  delete from lost_pet_posts where id = '00000000-0000-4000-8000-0000000000e1';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'TEST BAŞARISIZ [L20]: kullanıcı ilanını silebildi'; end if;
end $$;

-- Yönetici tekrar onaylar
reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000a101","role":"authenticated"}', true);
update lost_pet_posts set status = 'published' where id = '00000000-0000-4000-8000-0000000000e1';

-- L21: ikinci onayda ilk yayın tarihi korunur
do $$ begin
  if not exists (select 1 from lost_pet_posts where id = '00000000-0000-4000-8000-0000000000e1'
                   and status = 'published' and published_at = '2026-01-01T10:00:00Z') then
    raise exception 'TEST BAŞARISIZ [L21]: ikinci onayda published_at değişti';
  end if;
end $$;

reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000d001","role":"authenticated"}', true);

-- Fotoğraf sil (4 → 3): yayındaki ilan incelemeye döner
delete from lost_pet_photos where storage_path like '%/4.webp';

-- L22
do $$ begin
  if not exists (select 1 from lost_pet_posts where id = '00000000-0000-4000-8000-0000000000e1' and status = 'pending') then
    raise exception 'TEST BAŞARISIZ [L22]: fotoğraf değişince ilan incelemeye dönmedi';
  end if;
end $$;

-- L23: son fotoğraf silinemez
do $$ begin
  delete from lost_pet_photos where post_id = '00000000-0000-4000-8000-0000000000e1';
  raise exception 'TEST BAŞARISIZ [L23]: ilanın bütün fotoğrafları silinebildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

-- L24: fotoğraf satırının dosya yolu değiştirilemez
do $$ begin
  update lost_pet_photos set storage_path = '00000000-0000-4000-8000-00000000d001/00000000-0000-4000-8000-0000000000e1/baska.webp'
   where storage_path like '%/1.webp';
  raise exception 'TEST BAŞARISIZ [L24]: fotoğraf dosya yolu değiştirilebildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

-- Yönetici tekrar onaylar
reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000a101","role":"authenticated"}', true);
update lost_pet_posts set status = 'published' where id = '00000000-0000-4000-8000-0000000000e1';

-- ---------------------------------------------------------------------
-- Kullanıcı ilanı kapatır: "Kavuştu"
-- ---------------------------------------------------------------------
reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000d001","role":"authenticated"}', true);

-- L25: kapatırken içerik de değişirse kapatılmaz, incelemeye döner
update lost_pet_posts set status = 'resolved', pet_name = 'Pamukcuk'
 where id = '00000000-0000-4000-8000-0000000000e1';
do $$ begin
  if not exists (select 1 from lost_pet_posts where id = '00000000-0000-4000-8000-0000000000e1' and status = 'pending') then
    raise exception 'TEST BAŞARISIZ [L25]: içerik değişikliğiyle birlikte ilan onaysız kapatıldı';
  end if;
end $$;

reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000a101","role":"authenticated"}', true);
update lost_pet_posts set status = 'published' where id = '00000000-0000-4000-8000-0000000000e1';

reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000d001","role":"authenticated"}', true);
update lost_pet_posts set status = 'resolved' where id = '00000000-0000-4000-8000-0000000000e1';

-- L26: kapatıldı, resolved_at atandı, telefon silindi
do $$ begin
  if not exists (select 1 from lost_pet_posts where id = '00000000-0000-4000-8000-0000000000e1'
                   and status = 'resolved' and resolved_at is not null and contact_phone is null) then
    raise exception 'TEST BAŞARISIZ [L26]: ilan kapatılamadı veya telefon silinmedi';
  end if;
end $$;

-- L27: kapatılan ilan düzenlenemez, fotoğrafı değiştirilemez
do $$ begin
  update lost_pet_posts set description = 'Kapatıldıktan sonra yapılan değişiklik denemesi.'
   where id = '00000000-0000-4000-8000-0000000000e1';
  raise exception 'TEST BAŞARISIZ [L27]: kapatılan ilan düzenlenebildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;
do $$ begin
  insert into lost_pet_photos (post_id, storage_path)
  values ('00000000-0000-4000-8000-0000000000e1', '00000000-0000-4000-8000-00000000d001/00000000-0000-4000-8000-0000000000e1/yeni.webp');
  raise exception 'TEST BAŞARISIZ [L27]: kapatılan ilana fotoğraf eklenebildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

-- L28: ziyaretçi kapatılan ilanı görür ama telefonu göremez
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
do $$ begin
  if not exists (select 1 from lost_pet_posts where id = '00000000-0000-4000-8000-0000000000e1'
                   and status = 'resolved' and contact_phone is null) then
    raise exception 'TEST BAŞARISIZ [L28]: kapatılan ilan ziyaretçiye doğru görünmedi';
  end if;
end $$;

-- ---------------------------------------------------------------------
-- Kullanıcı 2: açık ilan sınırı (5) ve yönetici kaldırma
-- ---------------------------------------------------------------------
reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000d002","role":"authenticated"}', true);

insert into lost_pet_posts (id, kind, species, district, event_date, distinguishing_marks, description, contact_phone, phone_consent_at)
select ('00000000-0000-4000-8000-0000000001f' || g)::uuid, 'bulundu', 'kopek', 'adapazari', current_date,
       'Kahverengi, kısa tüylü', 'Parkta bulunan köpek için sahibini arıyorum, test ilanı.', '+905449998877', now()
from generate_series(1, 5) g;

-- L29: 6. açık ilan reddedilir
do $$ begin
  insert into lost_pet_posts (kind, species, district, event_date, distinguishing_marks, description, contact_phone, phone_consent_at)
  values ('bulundu', 'kopek', 'adapazari', current_date, 'Siyah', 'Altıncı açık ilan denemesi, reddedilmeli.', '+905449998877', now());
  raise exception 'TEST BAŞARISIZ [L29]: 6. açık ilan kabul edildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000a101","role":"authenticated"}', true);

-- L30: yayından kaldırma gerekçesiz olmaz
do $$ begin
  update lost_pet_posts set status = 'removed' where id = '00000000-0000-4000-8000-0000000001f1';
  raise exception 'TEST BAŞARISIZ [L30]: gerekçesiz kaldırma kabul edildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

update lost_pet_posts set status = 'removed', review_note = 'Test amaçlı kaldırıldı.'
 where id = '00000000-0000-4000-8000-0000000001f1';

-- L31: kaldırılan ilanda telefon silinir; yönetici her ilanı görür
do $$ begin
  if not exists (select 1 from lost_pet_posts where id = '00000000-0000-4000-8000-0000000001f1'
                   and status = 'removed' and contact_phone is null) then
    raise exception 'TEST BAŞARISIZ [L31]: kaldırılan ilanda telefon silinmedi';
  end if;
  if (select count(*) from lost_pet_posts where user_id = '00000000-0000-4000-8000-00000000d002') <> 5 then
    raise exception 'TEST BAŞARISIZ [L31]: yönetici kullanıcının ilanlarının hepsini göremedi';
  end if;
end $$;

-- L32: kaldırılan ilan ziyaretçiye görünmez
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
do $$ begin
  if exists (select 1 from lost_pet_posts where id = '00000000-0000-4000-8000-0000000001f1') then
    raise exception 'TEST BAŞARISIZ [L32]: kaldırılan ilan ziyaretçiye göründü';
  end if;
end $$;

-- L33: kullanıcı 2, kaldırılan ilanını düzenleyemez; artık 4 açık ilanı olduğu için yenisini verebilir
reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000d002","role":"authenticated"}', true);
do $$ begin
  begin
    update lost_pet_posts set description = 'Kaldırılan ilanı düzenleme denemesi yapılıyor burada.'
     where id = '00000000-0000-4000-8000-0000000001f1';
    raise exception 'TEST BAŞARISIZ [L33]: kaldırılan ilan düzenlenebildi';
  exception when others then
    if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
  end;
  insert into lost_pet_posts (kind, species, district, event_date, distinguishing_marks, description, contact_phone, phone_consent_at)
  values ('bulundu', 'kedi', 'serdivan', current_date, 'Tekir', 'Kaldırılan ilandan sonra verilen yeni ilan.', '+905449998877', now());
end $$;

-- ---------------------------------------------------------------------
-- Örnek ilan kuralları (postgres / SQL Editor)
-- ---------------------------------------------------------------------
reset role;

-- L34: örnek ilan kullanıcısız ve telefonsuz eklenebilir
insert into lost_pet_posts (id, kind, species, district, event_date, distinguishing_marks, description, status, is_sample)
values ('00000000-0000-4000-8000-0000000002a1', 'kayip', 'kedi', 'serdivan', current_date, 'Örnek', 'Bu bir örnek ilandır, gerçek değildir.', 'published', true);
do $$ begin
  if not exists (select 1 from lost_pet_posts where id = '00000000-0000-4000-8000-0000000002a1'
                   and published_at is not null) then
    raise exception 'TEST BAŞARISIZ [L34]: örnek ilan eklenemedi';
  end if;
end $$;

-- L35: örnek olmayan ilan kullanıcısız veya telefonsuz eklenemez
do $$ begin
  insert into lost_pet_posts (kind, species, district, event_date, distinguishing_marks, description, status)
  values ('kayip', 'kedi', 'serdivan', current_date, 'Örnek', 'Sahibi ve telefonu olmayan gerçek ilan.', 'published');
  raise exception 'TEST BAŞARISIZ [L35]: sahipsiz/telefonsuz gerçek ilan eklendi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

reset role;
rollback;

select 'TÜM KAYIP İLANI TESTLERİ GEÇTİ (35 kontrol). Test verisi geri alındı.' as sonuc;
