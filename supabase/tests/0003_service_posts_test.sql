-- =====================================================================
-- İş ilanları (bakıcı / gezdirici) — trigger + RLS testleri
-- 0001_init.sql, seed.sql, 0002_lost_pets.sql ve 0003_service_posts.sql'den SONRA çalıştır.
--
-- Supabase SQL Editor'e tamamını yapıştırıp çalıştır. Test kullanıcıları ve
-- ilanları geçici olarak oluşturulur; sonunda ROLLBACK ile hepsi geri alınır.
--
-- Sonuç:
--   * Hepsi geçerse son satırda "TÜM İŞ İLANI TESTLERİ GEÇTİ" yazar.
--   * Bir test başarısızsa çalışma durur ve hata "TEST BAŞARISIZ [Sxx]: ..."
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
  ('adapazari', 'Adapazarı', 1), ('sapanca', 'Sapanca', 13), ('serdivan', 'Serdivan', 14)
on conflict (slug) do nothing;

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-00000000a201', 'test-yonetici-s@ornek.test', '{}'),
  ('00000000-0000-4000-8000-00000000e001', 'test-is-kullanici1@ornek.test', '{}'),
  ('00000000-0000-4000-8000-00000000e002', 'test-is-kullanici2@ornek.test', '{}');
insert into admins (user_id) values ('00000000-0000-4000-8000-00000000a201');

-- ---------------------------------------------------------------------
-- Ziyaretçi ilan veremez
-- ---------------------------------------------------------------------
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

-- S01
do $$ begin
  insert into service_posts (kind, service_type, species, district, title, description, is_flexible,
                             contact_phone, phone_consent_at, adult_confirmed_at)
  values ('veren', 'gezdirme', 'kopek', 'serdivan', 'Köpek gezdirme', 'Ziyaretçiden gelen ilan denemesi, kabul edilmemeli.', true,
          '+905321112233', now(), now());
  raise exception 'TEST BAŞARISIZ [S01]: ziyaretçi ilan verebildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

-- ---------------------------------------------------------------------
-- Kullanıcı 1 ilan verir
-- ---------------------------------------------------------------------
reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000e001","role":"authenticated"}', true);

-- Sahte durum/sahip/örnek işareti gönderilir; trigger hepsini ezmeli.
insert into service_posts
  (id, user_id, kind, service_type, species, district, title, description, is_flexible, start_date, end_date,
   price_text, contact_phone, phone_consent_at, adult_confirmed_at, status, review_note, is_sample, published_at, closed_at)
values
  ('00000000-0000-4000-8000-0000000000f1', '00000000-0000-4000-8000-00000000e002',
   'arayan', 'evde_bakim', 'kedi', 'sapanca', 'Tatilde kedime evde bakım',
   'Beş gün boyunca günde bir kez mama ve su verecek biri arıyorum.', false, current_date + 3, current_date + 8,
   'Görüşülür', '+905321112233', now(), now(), 'published', 'sahte not', true, now(), now());

-- S02: insert her zaman pending, sahibi auth.uid(), örnek değil
do $$ begin
  if not exists (select 1 from service_posts where id = '00000000-0000-4000-8000-0000000000f1'
                   and status = 'pending' and user_id = '00000000-0000-4000-8000-00000000e001'
                   and is_sample = false and review_note is null and published_at is null and closed_at is null
                   and adult_confirmed_at is not null) then
    raise exception 'TEST BAŞARISIZ [S02]: insert sırasında korumalı alanlar ezilmedi';
  end if;
end $$;

-- S03: telefon yayın onayı olmadan ilan verilemez
do $$ begin
  insert into service_posts (kind, service_type, species, district, title, description, is_flexible, contact_phone, adult_confirmed_at)
  values ('veren', 'gezdirme', 'kopek', 'serdivan', 'Köpek gezdirme', 'Onay kutusu işaretlenmeden gönderilen ilan.', true, '+905321112233', now());
  raise exception 'TEST BAŞARISIZ [S03]: telefon onayı olmadan ilan kaydedildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

-- S04: 18 yaş beyanı olmadan ilan verilemez
do $$ begin
  insert into service_posts (kind, service_type, species, district, title, description, is_flexible, contact_phone, phone_consent_at)
  values ('veren', 'gezdirme', 'kopek', 'serdivan', 'Köpek gezdirme', '18 yaş onayı olmadan gönderilen ilan denemesi.', true, '+905321112233', now());
  raise exception 'TEST BAŞARISIZ [S04]: 18 yaş beyanı olmadan ilan kaydedildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

-- S05: telefonsuz gerçek ilan verilemez
do $$ begin
  insert into service_posts (kind, service_type, species, district, title, description, is_flexible, phone_consent_at, adult_confirmed_at)
  values ('veren', 'gezdirme', 'kopek', 'serdivan', 'Köpek gezdirme', 'Telefon numarası olmadan gönderilen ilan.', true, now(), now());
  raise exception 'TEST BAŞARISIZ [S05]: telefonsuz ilan kaydedildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

-- S06: tarih kuralları (bitiş geçmişte; bitiş başlangıçtan önce; esnekken tarih; tarih yokken esnek değil; 180 günden uzun)
do $$
declare
  cases text[][] := array[
    array['false', (current_date - 10)::text, (current_date - 2)::text],
    array['false', (current_date + 5)::text, (current_date + 2)::text],
    array['true',  (current_date + 1)::text, (current_date + 2)::text],
    array['false', null, null],
    array['false', (current_date + 1)::text, (current_date + 200)::text]
  ];
  i int;
begin
  for i in 1 .. array_length(cases, 1) loop
    begin
      insert into service_posts (kind, service_type, species, district, title, description, is_flexible, start_date, end_date,
                                 contact_phone, phone_consent_at, adult_confirmed_at)
      values ('arayan', 'konaklama', 'kedi', 'sapanca', 'Tarih kuralı denemesi', 'Geçersiz tarih aralığıyla gönderilen ilan.',
              cases[i][1]::boolean, cases[i][2]::date, cases[i][3]::date, '+905321112233', now(), now());
      raise exception 'TEST BAŞARISIZ [S06]: geçersiz tarih aralığı kabul edildi (durum %)', i;
    exception when others then
      if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
    end;
  end loop;
end $$;

-- S07: yanlış dosya yoluyla fotoğraf eklenemez
do $$ begin
  insert into service_photos (post_id, storage_path)
  values ('00000000-0000-4000-8000-0000000000f1', '00000000-0000-4000-8000-00000000e002/00000000-0000-4000-8000-0000000000f1/a.webp');
  raise exception 'TEST BAŞARISIZ [S07]: başka kullanıcının klasörüne fotoğraf yolu kabul edildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

-- Doğru yolla 2 fotoğraf
insert into service_photos (post_id, storage_path, sort_order) values
  ('00000000-0000-4000-8000-0000000000f1', '00000000-0000-4000-8000-00000000e001/00000000-0000-4000-8000-0000000000f1/1.webp', 0),
  ('00000000-0000-4000-8000-0000000000f1', '00000000-0000-4000-8000-00000000e001/00000000-0000-4000-8000-0000000000f1/2.webp', 1);

-- S08: 3. fotoğraf reddedilir
do $$ begin
  insert into service_photos (post_id, storage_path)
  values ('00000000-0000-4000-8000-0000000000f1', '00000000-0000-4000-8000-00000000e001/00000000-0000-4000-8000-0000000000f1/3.webp');
  raise exception 'TEST BAŞARISIZ [S08]: 3. fotoğraf eklenebildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

-- S09: kullanıcı durumu doğrudan published yapamaz
do $$ begin
  update service_posts set status = 'published' where id = '00000000-0000-4000-8000-0000000000f1';
  raise exception 'TEST BAŞARISIZ [S09]: kullanıcı ilanı kendisi yayına aldı';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

-- S10: kullanıcı is_sample / review_note / user_id / published_at / adult_confirmed_at alanlarını değiştiremez
update service_posts
   set is_sample = true, review_note = 'kendi notum', user_id = '00000000-0000-4000-8000-00000000e002',
       published_at = now(), adult_confirmed_at = null
 where id = '00000000-0000-4000-8000-0000000000f1';
do $$ begin
  if not exists (select 1 from service_posts where id = '00000000-0000-4000-8000-0000000000f1'
                   and is_sample = false and review_note is null and published_at is null
                   and adult_confirmed_at is not null
                   and user_id = '00000000-0000-4000-8000-00000000e001' and status = 'pending') then
    raise exception 'TEST BAŞARISIZ [S10]: kullanıcı korumalı alanları değiştirebildi';
  end if;
end $$;

-- S11: pending ilan "closed" yapılamaz (sadece yayındaki ilan kapatılır)
do $$ begin
  update service_posts set status = 'closed' where id = '00000000-0000-4000-8000-0000000000f1';
  raise exception 'TEST BAŞARISIZ [S11]: incelemedeki ilan kapatılabildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

-- ---------------------------------------------------------------------
-- Ziyaretçi ve başka kullanıcı incelemedeki ilanı göremez/değiştiremez
-- ---------------------------------------------------------------------
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

-- S12
do $$ begin
  if exists (select 1 from service_posts where id = '00000000-0000-4000-8000-0000000000f1')
     or exists (select 1 from service_photos where post_id = '00000000-0000-4000-8000-0000000000f1') then
    raise exception 'TEST BAŞARISIZ [S12]: incelemedeki ilan ziyaretçiye göründü';
  end if;
end $$;

reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000e002","role":"authenticated"}', true);

-- S13: kullanıcı 2, kullanıcı 1'in ilanını göremez ve güncelleyemez
do $$
declare n int;
begin
  if exists (select 1 from service_posts where id = '00000000-0000-4000-8000-0000000000f1') then
    raise exception 'TEST BAŞARISIZ [S13]: başka kullanıcının incelemedeki ilanı göründü';
  end if;
  update service_posts set description = 'Başkasının ilanını değiştirme denemesi yapılıyor.'
   where id = '00000000-0000-4000-8000-0000000000f1';
  get diagnostics n = row_count;
  if n <> 0 then
    raise exception 'TEST BAŞARISIZ [S13]: başka kullanıcının ilanı güncellendi';
  end if;
end $$;

-- S14: kullanıcı 2, kullanıcı 1'in ilanına fotoğraf ekleyemez / silemez
do $$
declare n int;
begin
  begin
    insert into service_photos (post_id, storage_path)
    values ('00000000-0000-4000-8000-0000000000f1', '00000000-0000-4000-8000-00000000e002/00000000-0000-4000-8000-0000000000f1/x.webp');
    raise exception 'TEST BAŞARISIZ [S14]: başka kullanıcının ilanına fotoğraf eklendi';
  exception when others then
    if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
  end;
  delete from service_photos where post_id = '00000000-0000-4000-8000-0000000000f1';
  get diagnostics n = row_count;
  if n <> 0 then
    raise exception 'TEST BAŞARISIZ [S14]: başka kullanıcının fotoğrafı silindi';
  end if;
end $$;

-- ---------------------------------------------------------------------
-- Yönetici incelemesi
-- ---------------------------------------------------------------------
reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000a201","role":"authenticated"}', true);

-- S15: düzeltme isteği gerekçesiz olmaz
do $$ begin
  update service_posts set status = 'needs_changes', review_note = '  '
   where id = '00000000-0000-4000-8000-0000000000f1';
  raise exception 'TEST BAŞARISIZ [S15]: gerekçesiz düzeltme isteği kabul edildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

update service_posts set status = 'needs_changes', review_note = 'Başlığı daha açık yazar mısın?'
 where id = '00000000-0000-4000-8000-0000000000f1';

-- Kullanıcı düzeltir → tekrar pending, gerekçe temizlenir
reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000e001","role":"authenticated"}', true);
update service_posts set title = 'Tatil süresince kedime evde bakım'
 where id = '00000000-0000-4000-8000-0000000000f1';

-- S16
do $$ begin
  if not exists (select 1 from service_posts where id = '00000000-0000-4000-8000-0000000000f1'
                   and status = 'pending' and review_note is null) then
    raise exception 'TEST BAŞARISIZ [S16]: düzeltilen ilan incelemeye dönmedi';
  end if;
end $$;

reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000a201","role":"authenticated"}', true);
update service_posts set status = 'published' where id = '00000000-0000-4000-8000-0000000000f1';

-- S17: yayına alındı, published_at atandı
do $$ begin
  if not exists (select 1 from service_posts where id = '00000000-0000-4000-8000-0000000000f1'
                   and status = 'published' and published_at is not null) then
    raise exception 'TEST BAŞARISIZ [S17]: yönetici onayı published_at atamadı';
  end if;
end $$;

update service_posts set published_at = '2026-01-01T10:00:00Z' where id = '00000000-0000-4000-8000-0000000000f1';

-- ---------------------------------------------------------------------
-- Ziyaretçi yayındaki ilanı ve fotoğraflarını görür
-- ---------------------------------------------------------------------
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

-- S18
do $$ begin
  if not exists (select 1 from service_posts where id = '00000000-0000-4000-8000-0000000000f1' and contact_phone = '+905321112233')
     or (select count(*) from service_photos where post_id = '00000000-0000-4000-8000-0000000000f1') <> 2 then
    raise exception 'TEST BAŞARISIZ [S18]: yayındaki ilan veya fotoğrafları ziyaretçiye görünmedi';
  end if;
end $$;

-- S19: ziyaretçi güncelleyemez / silemez
do $$
declare n int;
begin
  begin
    update service_posts set status = 'removed' where id = '00000000-0000-4000-8000-0000000000f1';
    get diagnostics n = row_count;
    if n <> 0 then raise exception 'TEST BAŞARISIZ [S19]: ziyaretçi ilanı güncelledi'; end if;
  exception when others then
    if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
  end;
  begin
    delete from service_posts where id = '00000000-0000-4000-8000-0000000000f1';
    get diagnostics n = row_count;
    if n <> 0 then raise exception 'TEST BAŞARISIZ [S19]: ziyaretçi ilanı sildi'; end if;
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
  '{"sub":"00000000-0000-4000-8000-00000000e001","role":"authenticated"}', true);

update service_posts set price_text = 'Günlük ücret görüşülür'
 where id = '00000000-0000-4000-8000-0000000000f1';

-- S20: ücret değişince incelemeye döner, ilk yayın tarihi korunur
do $$ begin
  if not exists (select 1 from service_posts where id = '00000000-0000-4000-8000-0000000000f1'
                   and status = 'pending' and published_at = '2026-01-01T10:00:00Z') then
    raise exception 'TEST BAŞARISIZ [S20]: yayındaki ilan düzenlenince incelemeye dönmedi';
  end if;
end $$;

-- S21: kullanıcı kendi ilanını silemez (silme politikası yok)
do $$
declare n int;
begin
  delete from service_posts where id = '00000000-0000-4000-8000-0000000000f1';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'TEST BAŞARISIZ [S21]: kullanıcı ilanını silebildi'; end if;
end $$;

reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000a201","role":"authenticated"}', true);
update service_posts set status = 'published' where id = '00000000-0000-4000-8000-0000000000f1';

-- S22: ikinci onayda ilk yayın tarihi korunur
do $$ begin
  if not exists (select 1 from service_posts where id = '00000000-0000-4000-8000-0000000000f1'
                   and status = 'published' and published_at = '2026-01-01T10:00:00Z') then
    raise exception 'TEST BAŞARISIZ [S22]: ikinci onayda published_at değişti';
  end if;
end $$;

reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000e001","role":"authenticated"}', true);

-- Fotoğrafların hepsi silinebilir (fotoğraf isteğe bağlı); yayındaki ilan incelemeye döner.
delete from service_photos where post_id = '00000000-0000-4000-8000-0000000000f1';

-- S23
do $$ begin
  if exists (select 1 from service_photos where post_id = '00000000-0000-4000-8000-0000000000f1')
     or not exists (select 1 from service_posts where id = '00000000-0000-4000-8000-0000000000f1' and status = 'pending') then
    raise exception 'TEST BAŞARISIZ [S23]: fotoğraflar silinemedi veya ilan incelemeye dönmedi';
  end if;
end $$;

-- S24: tarihi geçmişe çekilemez; esnek yapılabilir
do $$ begin
  update service_posts set start_date = current_date - 9, end_date = current_date - 3
   where id = '00000000-0000-4000-8000-0000000000f1';
  raise exception 'TEST BAŞARISIZ [S24]: bitiş tarihi geçmişe çekilebildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;
update service_posts set is_flexible = true, start_date = null, end_date = null
 where id = '00000000-0000-4000-8000-0000000000f1';

reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000a201","role":"authenticated"}', true);
update service_posts set status = 'published' where id = '00000000-0000-4000-8000-0000000000f1';

-- ---------------------------------------------------------------------
-- Kullanıcı ilanı kapatır: "Tamamlandı"
-- ---------------------------------------------------------------------
reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000e001","role":"authenticated"}', true);

-- S25: kapatırken içerik de değişirse kapatılmaz, incelemeye döner
update service_posts set status = 'closed', title = 'Kapatırken başlık değişikliği'
 where id = '00000000-0000-4000-8000-0000000000f1';
do $$ begin
  if not exists (select 1 from service_posts where id = '00000000-0000-4000-8000-0000000000f1' and status = 'pending') then
    raise exception 'TEST BAŞARISIZ [S25]: içerik değişikliğiyle birlikte ilan onaysız kapatıldı';
  end if;
end $$;

reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000a201","role":"authenticated"}', true);
update service_posts set status = 'published' where id = '00000000-0000-4000-8000-0000000000f1';

reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000e001","role":"authenticated"}', true);
update service_posts set status = 'closed' where id = '00000000-0000-4000-8000-0000000000f1';

-- S26: kapatıldı, closed_at atandı, telefon silindi
do $$ begin
  if not exists (select 1 from service_posts where id = '00000000-0000-4000-8000-0000000000f1'
                   and status = 'closed' and closed_at is not null and contact_phone is null) then
    raise exception 'TEST BAŞARISIZ [S26]: ilan kapatılamadı veya telefon silinmedi';
  end if;
end $$;

-- S27: kapatılan ilan düzenlenemez, fotoğraf eklenemez
do $$ begin
  update service_posts set description = 'Kapatıldıktan sonra yapılan değişiklik denemesi.'
   where id = '00000000-0000-4000-8000-0000000000f1';
  raise exception 'TEST BAŞARISIZ [S27]: kapatılan ilan düzenlenebildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;
do $$ begin
  insert into service_photos (post_id, storage_path)
  values ('00000000-0000-4000-8000-0000000000f1', '00000000-0000-4000-8000-00000000e001/00000000-0000-4000-8000-0000000000f1/yeni.webp');
  raise exception 'TEST BAŞARISIZ [S27]: kapatılan ilana fotoğraf eklenebildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

-- S28: ziyaretçi kapatılan ilanı görür ama telefonu göremez
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
do $$ begin
  if not exists (select 1 from service_posts where id = '00000000-0000-4000-8000-0000000000f1'
                   and status = 'closed' and contact_phone is null) then
    raise exception 'TEST BAŞARISIZ [S28]: kapatılan ilan ziyaretçiye doğru görünmedi';
  end if;
end $$;

-- ---------------------------------------------------------------------
-- Kullanıcı 2: açık ilan sınırı (5) ve yönetici kaldırma
-- ---------------------------------------------------------------------
reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000e002","role":"authenticated"}', true);

insert into service_posts (id, kind, service_type, species, district, title, description, is_flexible,
                           contact_phone, phone_consent_at, adult_confirmed_at)
select ('00000000-0000-4000-8000-0000000003f' || g)::uuid, 'veren', 'gezdirme', 'kopek', 'serdivan',
       'Hafta içi köpek gezdirme', 'Hafta içi akşamları köpek gezdirebilirim, test ilanı.', true,
       '+905449998877', now(), now()
from generate_series(1, 5) g;

-- S29: 6. açık ilan reddedilir
do $$ begin
  insert into service_posts (kind, service_type, species, district, title, description, is_flexible,
                             contact_phone, phone_consent_at, adult_confirmed_at)
  values ('veren', 'gezdirme', 'kopek', 'serdivan', 'Altıncı ilan', 'Altıncı açık ilan denemesi, reddedilmeli.', true,
          '+905449998877', now(), now());
  raise exception 'TEST BAŞARISIZ [S29]: 6. açık ilan kabul edildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

-- S30: iş ilanı sınırı kayıp ilanlarından ayrı sayılır (kayıp ilanı verilebilir)
insert into lost_pet_posts (kind, species, district, event_date, distinguishing_marks, description, contact_phone, phone_consent_at)
values ('bulundu', 'kedi', 'serdivan', current_date, 'Tekir', 'İş ilanı sınırı dolu kullanıcının kayıp ilanı.', '+905449998877', now());

reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000a201","role":"authenticated"}', true);

-- S31: yayından kaldırma gerekçesiz olmaz
do $$ begin
  update service_posts set status = 'removed' where id = '00000000-0000-4000-8000-0000000003f1';
  raise exception 'TEST BAŞARISIZ [S31]: gerekçesiz kaldırma kabul edildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

update service_posts set status = 'removed', review_note = 'Test amaçlı kaldırıldı.'
 where id = '00000000-0000-4000-8000-0000000003f1';

-- S32: kaldırılan ilanda telefon silinir; yönetici her ilanı görür
do $$ begin
  if not exists (select 1 from service_posts where id = '00000000-0000-4000-8000-0000000003f1'
                   and status = 'removed' and contact_phone is null) then
    raise exception 'TEST BAŞARISIZ [S32]: kaldırılan ilanda telefon silinmedi';
  end if;
  if (select count(*) from service_posts where user_id = '00000000-0000-4000-8000-00000000e002') <> 5 then
    raise exception 'TEST BAŞARISIZ [S32]: yönetici kullanıcının ilanlarının hepsini göremedi';
  end if;
end $$;

-- S33: kaldırılan ilan ziyaretçiye görünmez
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
do $$ begin
  if exists (select 1 from service_posts where id = '00000000-0000-4000-8000-0000000003f1') then
    raise exception 'TEST BAŞARISIZ [S33]: kaldırılan ilan ziyaretçiye göründü';
  end if;
end $$;

-- S34: kullanıcı 2, kaldırılan ilanını düzenleyemez; artık 4 açık ilanı olduğu için yenisini verebilir
reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000e002","role":"authenticated"}', true);
do $$ begin
  begin
    update service_posts set description = 'Kaldırılan ilanı düzenleme denemesi yapılıyor burada.'
     where id = '00000000-0000-4000-8000-0000000003f1';
    raise exception 'TEST BAŞARISIZ [S34]: kaldırılan ilan düzenlenebildi';
  exception when others then
    if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
  end;
  insert into service_posts (kind, service_type, species, district, title, description, is_flexible,
                             contact_phone, phone_consent_at, adult_confirmed_at)
  values ('veren', 'konaklama', 'kedi', 'adapazari', 'Kedi konaklaması', 'Kaldırılan ilandan sonra verilen yeni ilan.', true,
          '+905449998877', now(), now());
end $$;

-- ---------------------------------------------------------------------
-- Örnek ilan kuralları (postgres / SQL Editor)
-- ---------------------------------------------------------------------
reset role;

-- S35: örnek ilan kullanıcısız, telefonsuz ve 18 yaş beyanısız eklenebilir
insert into service_posts (id, kind, service_type, species, district, title, description, is_flexible, status, is_sample)
values ('00000000-0000-4000-8000-0000000004a1', 'veren', 'gezdirme', 'kopek', 'serdivan', 'Örnek ilan',
        'Bu bir örnek ilandır, gerçek değildir.', true, 'published', true);
do $$ begin
  if not exists (select 1 from service_posts where id = '00000000-0000-4000-8000-0000000004a1'
                   and published_at is not null) then
    raise exception 'TEST BAŞARISIZ [S35]: örnek ilan eklenemedi';
  end if;
end $$;

-- S36: örnek olmayan ilan kullanıcısız veya telefonsuz eklenemez
do $$ begin
  insert into service_posts (kind, service_type, species, district, title, description, is_flexible, status)
  values ('veren', 'gezdirme', 'kopek', 'serdivan', 'Gerçek ilan', 'Sahibi ve telefonu olmayan gerçek ilan.', true, 'published');
  raise exception 'TEST BAŞARISIZ [S36]: sahipsiz/telefonsuz gerçek ilan eklendi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

reset role;
rollback;

select 'TÜM İŞ İLANI TESTLERİ GEÇTİ (36 kontrol). Test verisi geri alındı.' as sonuc;
