-- =====================================================================
-- Hesap türü yetkileri — trigger + RLS testleri
-- 0001–0006 migration'larından ve seed.sql'den SONRA çalıştır.
--
-- Supabase SQL Editor'e tamamını yapıştırıp çalıştır. Test verisi sonunda
-- ROLLBACK ile geri alınır.
--   * Hepsi geçerse son satırda "TÜM HESAP TÜRÜ TESTLERİ GEÇTİ" yazar.
--   * Başarısız test "TEST BAŞARISIZ [Rxx]: ..." hatasıyla durur.
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- Hazırlık (postgres)
-- ---------------------------------------------------------------------
insert into districts (slug, name, sort_order) values ('serdivan', 'Serdivan', 14)
on conflict (slug) do nothing;

insert into institutions (id, name, type, district, phone, last_checked_at) values
  ('00000000-0000-4000-8000-0000000006a1', 'Test Onaylı Klinik', 'veteriner_klinigi', 'serdivan', '+902641112233', current_date),
  ('00000000-0000-4000-8000-0000000006a2', 'Test Başka Kurum', 'veteriner_klinigi', 'serdivan', '+902641112244', current_date);

-- Bireysel kullanıcı (metadata yok) + 3 klinik (kayıt trigger'ı pending başvuru oluşturur)
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-0000000006b1', 'test-bireysel@ornek.test', '{}'),
  ('00000000-0000-4000-8000-0000000006c1', 'test-klinik-onayli@ornek.test',
   '{"applied_name":"Test Onaylı Klinik","applied_district":"serdivan","applied_phone":"+902641112233","contact_email":"test-klinik-onayli@ornek.test"}'),
  ('00000000-0000-4000-8000-0000000006c2', 'test-klinik-bekleyen@ornek.test',
   '{"applied_name":"Test Bekleyen Klinik","applied_district":"serdivan","applied_phone":"+902641112255","contact_email":"test-klinik-bekleyen@ornek.test"}'),
  ('00000000-0000-4000-8000-0000000006c3', 'test-klinik-reddedilen@ornek.test',
   '{"applied_name":"Test Reddedilen Klinik","applied_district":"serdivan","applied_phone":"+902641112266","contact_email":"test-klinik-reddedilen@ornek.test"}');

update clinic_accounts set status = 'approved', institution_id = '00000000-0000-4000-8000-0000000006a1'
 where user_id = '00000000-0000-4000-8000-0000000006c1';
update clinic_accounts set status = 'rejected', review_note = 'Test'
 where user_id = '00000000-0000-4000-8000-0000000006c3';

-- ---------------------------------------------------------------------
-- Bireysel hesap: her iki kayıp türü ve her iki iş ilanı tipi
-- ---------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000006b1","role":"authenticated"}', true);

-- Bireysel kullanıcı kurum adına ilan vermeye çalışır (institution_id gönderir): trigger siler.
insert into lost_pet_posts (id, kind, species, district, event_date, distinguishing_marks, description, contact_phone, phone_consent_at, institution_id)
values
  ('00000000-0000-4000-8000-0000000006d1', 'kayip',   'kedi',  'serdivan', current_date, 'Beyaz, mavi tasma', 'Bireysel kayıp ilanı açıklaması, yeterince uzun.', '+905321112233', now(), '00000000-0000-4000-8000-0000000006a1'),
  ('00000000-0000-4000-8000-0000000006d2', 'bulundu', 'kopek', 'serdivan', current_date, 'Kahverengi',        'Bireysel bulundu ilanı açıklaması, yeterince uzun.', '+905321112233', now(), null);

insert into service_posts (id, kind, service_type, species, district, is_flexible, title, description, contact_phone, phone_consent_at, adult_confirmed_at)
values
  ('00000000-0000-4000-8000-0000000006e1', 'arayan', 'evde_bakim', 'kedi',  'serdivan', true, 'Kedime bakıcı arıyorum', 'Bireysel hizmet arayan ilanı açıklaması.', '+905321112233', now(), now()),
  ('00000000-0000-4000-8000-0000000006e2', 'veren',  'gezdirme',   'kopek', 'serdivan', true, 'Köpek gezdirebilirim',  'Bireysel hizmet veren ilanı açıklaması.',  '+905321112233', now(), now());

-- R01
do $$ begin
  if (select count(*) from lost_pet_posts where id in ('00000000-0000-4000-8000-0000000006d1','00000000-0000-4000-8000-0000000006d2')
        and institution_id is null and contact_phone is not null) <> 2 then
    raise exception 'TEST BAŞARISIZ [R01]: bireysel kayıp/bulundu ilanı yanlış kaydedildi (institution_id silinmedi?)';
  end if;
end $$;
-- R02
do $$ begin
  if (select count(*) from service_posts where id in ('00000000-0000-4000-8000-0000000006e1','00000000-0000-4000-8000-0000000006e2')
        and institution_id is null) <> 2 then
    raise exception 'TEST BAŞARISIZ [R02]: bireysel iş ilanları (arayan + veren) kaydedilmedi';
  end if;
end $$;
-- R03: bireysel kullanıcı sonradan institution_id yazamaz
update lost_pet_posts set institution_id = '00000000-0000-4000-8000-0000000006a1'
 where id = '00000000-0000-4000-8000-0000000006d2';
do $$ begin
  if (select institution_id from lost_pet_posts where id = '00000000-0000-4000-8000-0000000006d2') is not null then
    raise exception 'TEST BAŞARISIZ [R03]: bireysel kullanıcı ilanına kurum bağlayabildi';
  end if;
end $$;

-- ---------------------------------------------------------------------
-- Onaylı klinik
-- ---------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000006c1","role":"authenticated"}', true);

-- R04: klinik "Kayıp" ilanı veremez
do $$ begin
  insert into lost_pet_posts (kind, species, district, event_date, distinguishing_marks, description)
  values ('kayip', 'kedi', 'serdivan', current_date, 'Gri', 'Kliniğin kayıp ilanı denemesi, reddedilmeli.');
  raise exception 'TEST BAŞARISIZ [R04]: klinik kayıp ilanı verebildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

-- R05: klinik "Bulundu" ilanı verir; kurum bağlanır, gönderilen kişisel telefon/kurum yok sayılır
insert into lost_pet_posts (id, kind, species, district, event_date, distinguishing_marks, description, contact_phone, phone_consent_at, institution_id)
values ('00000000-0000-4000-8000-0000000006d3', 'bulundu', 'kedi', 'serdivan', current_date, 'Turuncu tekir',
        'Kliniğe getirilen tekir kedi, sahibini arıyoruz.', '+905551112233', now(), '00000000-0000-4000-8000-0000000006a2');
do $$ begin
  if not exists (select 1 from lost_pet_posts where id = '00000000-0000-4000-8000-0000000006d3'
                   and institution_id = '00000000-0000-4000-8000-0000000006a1'
                   and contact_phone is null and phone_consent_at is null and status = 'pending') then
    raise exception 'TEST BAŞARISIZ [R05]: klinik bulundu ilanında kurum/telefon yanlış';
  end if;
end $$;

-- R06: klinik "Hizmet arıyorum" ilanı veremez
do $$ begin
  insert into service_posts (kind, service_type, species, district, is_flexible, title, description)
  values ('arayan', 'evde_bakim', 'kedi', 'serdivan', true, 'Klinik arayan denemesi', 'Kliniğin hizmet arayan ilanı denemesi.');
  raise exception 'TEST BAŞARISIZ [R06]: klinik hizmet arayan ilanı verebildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

-- R07: klinik "Hizmet veriyorum" ilanı telefonsuz ve 18 yaş beyanı olmadan verilir
insert into service_posts (id, kind, service_type, species, district, is_flexible, title, description)
values ('00000000-0000-4000-8000-0000000006e3', 'veren', 'konaklama', 'kedi', 'serdivan', true,
        'Klinikte kedi konaklaması', 'Kliniğimizde kısa süreli kedi konaklaması hizmeti veriyoruz.');
do $$ begin
  if not exists (select 1 from service_posts where id = '00000000-0000-4000-8000-0000000006e3'
                   and institution_id = '00000000-0000-4000-8000-0000000006a1' and contact_phone is null) then
    raise exception 'TEST BAŞARISIZ [R07]: klinik hizmet veren ilanı kurumla kaydedilmedi';
  end if;
end $$;

-- R08: klinik ilanının tipini "Kayıp"a çeviremez
do $$ begin
  update lost_pet_posts set kind = 'kayip' where id = '00000000-0000-4000-8000-0000000006d3';
  raise exception 'TEST BAŞARISIZ [R08]: klinik ilan tipini kayıp yapabildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

-- R09: klinik ilanının tipini "Hizmet arıyorum"a çeviremez
do $$ begin
  update service_posts set kind = 'arayan' where id = '00000000-0000-4000-8000-0000000006e3';
  raise exception 'TEST BAŞARISIZ [R09]: klinik iş ilanı tipini arayan yapabildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

-- R10: klinik güncellemede kişisel telefon ekleyemez, kurumu değiştiremez
update lost_pet_posts set contact_phone = '+905551112233', phone_consent_at = now(),
       institution_id = '00000000-0000-4000-8000-0000000006a2', description = 'Kliniğe getirilen tekir kedi, sahibini arıyoruz. Güncel.'
 where id = '00000000-0000-4000-8000-0000000006d3';
do $$ begin
  if not exists (select 1 from lost_pet_posts where id = '00000000-0000-4000-8000-0000000006d3'
                   and institution_id = '00000000-0000-4000-8000-0000000006a1' and contact_phone is null
                   and description like '%Güncel.') then
    raise exception 'TEST BAŞARISIZ [R10]: klinik güncellemesinde telefon/kurum korunmadı';
  end if;
end $$;

-- R11: klinik başka kullanıcının ilanını düzenleyemez (RLS: satır görünmez, 0 satır)
update lost_pet_posts set description = 'Klinik başkasının ilanını değiştirmeye çalışıyor.'
 where id = '00000000-0000-4000-8000-0000000006d1';
reset role;
do $$ begin
  if (select description from lost_pet_posts where id = '00000000-0000-4000-8000-0000000006d1') like 'Klinik başkasının%' then
    raise exception 'TEST BAŞARISIZ [R11]: klinik başka kullanıcının ilanını değiştirdi';
  end if;
end $$;

-- ---------------------------------------------------------------------
-- Onaysız klinikler: hiçbir ilan veremez
-- ---------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000006c2","role":"authenticated"}', true);

-- R12: bekleyen klinik bulundu ilanı veremez
do $$ begin
  insert into lost_pet_posts (kind, species, district, event_date, distinguishing_marks, description, contact_phone, phone_consent_at)
  values ('bulundu', 'kedi', 'serdivan', current_date, 'Siyah', 'Bekleyen kliniğin bulundu ilanı denemesi.', '+905551112233', now());
  raise exception 'TEST BAŞARISIZ [R12]: onay bekleyen klinik kayıp/bulundu ilanı verebildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

-- R13: bekleyen klinik iş ilanı veremez (bireysel gibi telefonla bile)
do $$ begin
  insert into service_posts (kind, service_type, species, district, is_flexible, title, description, contact_phone, phone_consent_at, adult_confirmed_at)
  values ('veren', 'gezdirme', 'kopek', 'serdivan', true, 'Bekleyen klinik', 'Bekleyen kliniğin iş ilanı denemesi.', '+905551112233', now(), now());
  raise exception 'TEST BAŞARISIZ [R13]: onay bekleyen klinik iş ilanı verebildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000006c3","role":"authenticated"}', true);

-- R14: reddedilmiş klinik iş ilanı ve kayıp ilanı veremez
do $$ begin
  insert into service_posts (kind, service_type, species, district, is_flexible, title, description, contact_phone, phone_consent_at, adult_confirmed_at)
  values ('arayan', 'gezdirme', 'kopek', 'serdivan', true, 'Reddedilen klinik', 'Reddedilen kliniğin iş ilanı denemesi.', '+905551112233', now(), now());
  raise exception 'TEST BAŞARISIZ [R14]: reddedilmiş klinik iş ilanı verebildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;
do $$ begin
  insert into lost_pet_posts (kind, species, district, event_date, distinguishing_marks, description, contact_phone, phone_consent_at)
  values ('kayip', 'kedi', 'serdivan', current_date, 'Siyah', 'Reddedilen kliniğin kayıp ilanı denemesi.', '+905551112233', now());
  raise exception 'TEST BAŞARISIZ [R14]: reddedilmiş klinik kayıp ilanı verebildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

-- ---------------------------------------------------------------------
-- Yayın, görünürlük ve askıya alma
-- ---------------------------------------------------------------------
reset role;
update lost_pet_posts set status = 'published'
 where id in ('00000000-0000-4000-8000-0000000006d2', '00000000-0000-4000-8000-0000000006d3');
update service_posts set status = 'published'
 where id in ('00000000-0000-4000-8000-0000000006e2', '00000000-0000-4000-8000-0000000006e3');

-- R15: yönetici/SQL bile klinik ilanını "Kayıp" yapamaz (kısıt)
do $$ begin
  update lost_pet_posts set kind = 'kayip' where id = '00000000-0000-4000-8000-0000000006d3';
  raise exception 'TEST BAŞARISIZ [R15]: klinik ilanı kayıp tipine çevrildi';
exception when check_violation then null;
end $$;

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
-- R16: ziyaretçi klinik ve bireysel yayındaki ilanları görür; klinik ilanında kurum adı/telefonu okunur
do $$ begin
  if (select count(*) from lost_pet_posts where id in ('00000000-0000-4000-8000-0000000006d2','00000000-0000-4000-8000-0000000006d3')) <> 2
     or (select count(*) from service_posts where id in ('00000000-0000-4000-8000-0000000006e2','00000000-0000-4000-8000-0000000006e3')) <> 2 then
    raise exception 'TEST BAŞARISIZ [R16]: yayındaki ilanlar ziyaretçiye görünmüyor';
  end if;
  if (select i.phone from lost_pet_posts p join institutions i on i.id = p.institution_id
       where p.id = '00000000-0000-4000-8000-0000000006d3') is distinct from '+902641112233' then
    raise exception 'TEST BAŞARISIZ [R16]: klinik ilanında kurumsal telefon okunamıyor';
  end if;
end $$;
-- R17: clinic_accounts ziyaretçiye hâlâ kapalı (yetki hatası ya da 0 satır)
do $$ begin
  if exists (select 1 from clinic_accounts) then
    raise exception 'TEST BAŞARISIZ [R17]: ziyaretçi clinic_accounts okuyabildi';
  end if;
exception when insufficient_privilege then null;
end $$;

-- Klinik askıya alınır
reset role;
update clinic_accounts set status = 'suspended', review_note = 'Test askı'
 where user_id = '00000000-0000-4000-8000-0000000006c1';

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
-- R18: askıdaki kliniğin ilanları akıştan düşer, bireysel ilanlar kalır
do $$ begin
  if exists (select 1 from lost_pet_posts where id = '00000000-0000-4000-8000-0000000006d3')
     or exists (select 1 from service_posts where id = '00000000-0000-4000-8000-0000000006e3') then
    raise exception 'TEST BAŞARISIZ [R18]: askıdaki kliniğin ilanı herkese görünüyor';
  end if;
  if not exists (select 1 from lost_pet_posts where id = '00000000-0000-4000-8000-0000000006d2')
     or not exists (select 1 from service_posts where id = '00000000-0000-4000-8000-0000000006e2') then
    raise exception 'TEST BAŞARISIZ [R18]: bireysel ilanlar etkilendi';
  end if;
end $$;

reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000006c1","role":"authenticated"}', true);
-- R19: askıdaki klinik kendi ilanını güncelleyemez
do $$ begin
  update service_posts set status = 'closed' where id = '00000000-0000-4000-8000-0000000006e3';
  raise exception 'TEST BAŞARISIZ [R19]: askıdaki klinik ilanını güncelleyebildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;
-- R20: askıdaki klinik yeni ilan veremez
do $$ begin
  insert into lost_pet_posts (kind, species, district, event_date, distinguishing_marks, description)
  values ('bulundu', 'kedi', 'serdivan', current_date, 'Gri', 'Askıdaki kliniğin bulundu ilanı denemesi.');
  raise exception 'TEST BAŞARISIZ [R20]: askıdaki klinik ilan verebildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

reset role;
rollback;

select 'TÜM HESAP TÜRÜ TESTLERİ GEÇTİ (20 kontrol). Test verisi geri alındı.' as sonuc;
