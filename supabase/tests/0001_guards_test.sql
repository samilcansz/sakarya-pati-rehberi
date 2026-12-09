-- =====================================================================
-- Trigger + RLS testleri — 0001_init.sql ve seed.sql'den SONRA çalıştır.
--
-- Supabase SQL Editor'e tamamını yapıştırıp çalıştır. Test kullanıcıları,
-- kurumları ve ilanları geçici olarak oluşturulur; sonunda ROLLBACK ile
-- hepsi geri alınır, veritabanında iz kalmaz.
--
-- Sonuç:
--   * Hepsi geçerse son satırda "TÜM TESTLER GEÇTİ" yazar.
--   * Bir test başarısızsa çalışma durur ve hata "TEST BAŞARISIZ [Txx]: ..."
--     ile başlar.
--
-- Kullanıcı taklidi: "set local role authenticated" + request.jwt.claims.
-- Bu, Supabase API'sinden giriş yapmış bir kullanıcının isteğiyle aynı
-- RLS ve trigger kurallarına tabidir.
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- Hazırlık (postgres)
-- ---------------------------------------------------------------------
insert into districts (slug, name, sort_order) values
  ('adapazari', 'Adapazarı', 1), ('serdivan', 'Serdivan', 14)
on conflict (slug) do nothing;

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-00000000a001', 'test-yonetici@ornek.test', '{}'),
  ('00000000-0000-4000-8000-00000000c001', 'test-klinik1@ornek.test',
   '{"applied_name":"Test Klinik 1","applied_district":"adapazari","applied_phone":"+902641111111","contact_email":"test-klinik1@ornek.test"}'),
  ('00000000-0000-4000-8000-00000000c002', 'test-klinik2@ornek.test',
   '{"applied_name":"Test Klinik 2","applied_district":"serdivan","applied_phone":"+902642222222"}'),
  ('00000000-0000-4000-8000-00000000c003', 'test-klinik3@ornek.test',
   '{"applied_name":"Test Klinik 3","applied_district":"serdivan","applied_phone":"+902643333333"}');

-- T01: kayıt trigger'ı başvuruları pending olarak oluşturdu
do $$ begin
  if (select count(*) from clinic_accounts
      where user_id in ('00000000-0000-4000-8000-00000000c001',
                        '00000000-0000-4000-8000-00000000c002',
                        '00000000-0000-4000-8000-00000000c003')
        and status = 'pending') <> 3 then
    raise exception 'TEST BAŞARISIZ [T01]: kayıt trigger''ı 3 pending başvuru oluşturmadı';
  end if;
  if (select contact_email from clinic_accounts
      where user_id = '00000000-0000-4000-8000-00000000c002') <> 'test-klinik2@ornek.test' then
    raise exception 'TEST BAŞARISIZ [T01]: contact_email hesap e-postasına düşmedi';
  end if;
end $$;

-- T01a: metadata'sında klinik bilgisi olmayan kullanıcı (Dashboard > Add user) hatasız geçer, başvuru oluşmaz
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-00000000b001', 'test-bos1@ornek.test', '{}'),
  ('00000000-0000-4000-8000-00000000b002', 'test-bos2@ornek.test', null),
  ('00000000-0000-4000-8000-00000000b003', 'test-bos3@ornek.test', '{"full_name":"Başka bir alan"}');
do $$ begin
  if exists (select 1 from clinic_accounts where user_id in (
      '00000000-0000-4000-8000-00000000b001', '00000000-0000-4000-8000-00000000b002',
      '00000000-0000-4000-8000-00000000b003')) then
    raise exception 'TEST BAŞARISIZ [T01a]: metadata''sız kullanıcı için başvuru oluştu';
  end if;
end $$;

-- T01b: metadata'dan gelen status/institution_id yok sayılır, her zaman pending
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-00000000b004', 'test-sahte@ornek.test',
   '{"applied_name":"Sahte Onaylı","applied_district":"adapazari","applied_phone":"+902644444444","status":"approved","institution_id":"00000000-0000-4000-8000-00000000e001","review_note":"x"}');
do $$ begin
  if not exists (select 1 from clinic_accounts where user_id = '00000000-0000-4000-8000-00000000b004'
                   and status = 'pending' and institution_id is null and review_note is null and reviewed_at is null) then
    raise exception 'TEST BAŞARISIZ [T01b]: metadata ile status/institution_id atanabildi';
  end if;
end $$;

-- T01c: geçersiz ilçe / telefon / e-posta / ad ile kayıt reddedilir
do $$ begin
  insert into auth.users (id, email, raw_user_meta_data) values ('00000000-0000-4000-8000-00000000b005', 'a@ornek.test',
    '{"applied_name":"Klinik","applied_district":"izmit","applied_phone":"+902641111111"}');
  raise exception 'TEST BAŞARISIZ [T01c]: geçersiz ilçe kabul edildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;
do $$ begin
  insert into auth.users (id, email, raw_user_meta_data) values ('00000000-0000-4000-8000-00000000b006', 'b@ornek.test',
    '{"applied_name":"Klinik","applied_district":"hendek","applied_phone":"0264 111 11 11"}');
  raise exception 'TEST BAŞARISIZ [T01c]: E.164 olmayan telefon kabul edildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;
do $$ begin
  insert into auth.users (id, email, raw_user_meta_data) values ('00000000-0000-4000-8000-00000000b007', 'c@ornek.test',
    '{"applied_name":"Klinik","applied_district":"hendek","applied_phone":"+902641111111","contact_email":"gecersiz-eposta"}');
  raise exception 'TEST BAŞARISIZ [T01c]: geçersiz e-posta kabul edildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;
do $$ begin
  insert into auth.users (id, email, raw_user_meta_data) values ('00000000-0000-4000-8000-00000000b008', 'd@ornek.test',
    '{"applied_district":"hendek","applied_phone":"+902641111111"}');
  raise exception 'TEST BAŞARISIZ [T01c]: klinik adı olmadan kabul edildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

-- T01d: SQL Editor (postgres) arka uç sayılır
do $$ begin
  if not is_backend() or not has_admin_rights() then
    raise exception 'TEST BAŞARISIZ [T01d]: postgres arka uç sayılmadı';
  end if;
end $$;

insert into admins (user_id) values ('00000000-0000-4000-8000-00000000a001');

insert into institutions (id, name, type, district, source_url, last_checked_at) values
  ('00000000-0000-4000-8000-00000000e001', 'TEST Kurum 1', 'veteriner_klinigi', 'adapazari', 'https://ornek.test/1', current_date),
  ('00000000-0000-4000-8000-00000000e002', 'TEST Kurum 2', 'veteriner_klinigi', 'serdivan',  'https://ornek.test/2', current_date);

update clinic_accounts set status = 'approved', institution_id = '00000000-0000-4000-8000-00000000e001'
 where user_id = '00000000-0000-4000-8000-00000000c001';
update clinic_accounts set status = 'approved', institution_id = '00000000-0000-4000-8000-00000000e002'
 where user_id = '00000000-0000-4000-8000-00000000c002';

-- T02: kuruma bağlanmadan onay verilemez
do $$ begin
  update clinic_accounts set status = 'approved'
   where user_id = '00000000-0000-4000-8000-00000000c003';
  raise exception 'TEST BAŞARISIZ [T02]: kurum bağlanmadan onaylandı';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

-- T03: gerekçesiz ret yapılamaz
do $$ begin
  update clinic_accounts set status = 'rejected'
   where user_id = '00000000-0000-4000-8000-00000000c003';
  raise exception 'TEST BAŞARISIZ [T03]: gerekçesiz reddedildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;


-- ---------------------------------------------------------------------
-- Klinik 1
-- ---------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000c001","role":"authenticated"}', true);

-- T03a: giriş yapmış klinik arka uç / yönetici sayılmaz
do $$ begin
  if is_backend() or has_admin_rights() then
    raise exception 'TEST BAŞARISIZ [T03a]: authenticated klinik arka uç sayıldı';
  end if;
end $$;

-- T04: klinik sadece kendi başvurusunu görür
do $$ begin
  if (select count(*) from clinic_accounts) <> 1 then
    raise exception 'TEST BAŞARISIZ [T04]: klinik başka başvuruları görebiliyor';
  end if;
end $$;

-- T05: klinik kendi hesabının durumunu/kurumunu değiştiremez
do $$
declare n int;
begin
  update clinic_accounts set status = 'approved', institution_id = '00000000-0000-4000-8000-00000000e002', review_note = 'x'
   where user_id = '00000000-0000-4000-8000-00000000c001';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'TEST BAŞARISIZ [T05]: klinik kendi hesabını güncelleyebildi'; end if;
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

-- T06: klinik yeni başvuru satırı (onaylı olarak) ekleyemez
do $$ begin
  insert into clinic_accounts (user_id, applied_name, applied_district, applied_phone, contact_email, status, institution_id)
  values ('00000000-0000-4000-8000-00000000c001', 'Sahte', 'adapazari', '+902649999999', 'x@ornek.test', 'approved', '00000000-0000-4000-8000-00000000e001');
  raise exception 'TEST BAŞARISIZ [T06]: klinik ikinci/onaylı başvuru ekleyebildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

-- T06a: başvurusu olmayan kullanıcı API'den kendine onaylı başvuru ekleyemez
--        (ya reddedilir ya da pending olarak kaydedilir)
reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000b001","role":"authenticated"}', true);
do $$ begin
  insert into clinic_accounts (user_id, applied_name, applied_district, applied_phone, contact_email,
                               status, institution_id, review_note, reviewed_at)
  values ('00000000-0000-4000-8000-00000000b001', 'Kendi Onayım', 'hendek', '+902645555555', 'test-bos1@ornek.test',
          'approved', '00000000-0000-4000-8000-00000000e001', 'onaylandı', now());
exception when others then
  null;  -- reddedilmesi de kabul
end $$;
do $$ begin
  if exists (select 1 from clinic_accounts where user_id = '00000000-0000-4000-8000-00000000b001'
               and (status <> 'pending' or institution_id is not null or review_note is not null or reviewed_at is not null)) then
    raise exception 'TEST BAŞARISIZ [T06a]: kullanıcı kendine onaylı başvuru ekleyebildi';
  end if;
  if my_clinic_id() is not null then
    raise exception 'TEST BAŞARISIZ [T06a]: kendi eklediği başvuru onaylı sayıldı';
  end if;
end $$;

reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000c001","role":"authenticated"}', true);

-- T07: klinik ilan ekler; status/is_sample/clinic_id/institution_id zorla düzeltilir
insert into listings (id, clinic_id, institution_id, title, species, district, description, status, is_sample, published_at)
values ('00000000-0000-4000-8000-0000000000f1',
        '00000000-0000-4000-8000-000000000000', '00000000-0000-4000-8000-00000000e002',
        'Pamuk', 'kedi', 'adapazari', 'Çok uysal, insan seven bir kedi. Aşıları takipte.',
        'published', true, now());

do $$ begin
  if not exists (
    select 1 from listings
     where id = '00000000-0000-4000-8000-0000000000f1'
       and status = 'pending' and is_sample = false and published_at is null
       and clinic_id = my_clinic_id()
       and institution_id = '00000000-0000-4000-8000-00000000e001') then
    raise exception 'TEST BAŞARISIZ [T07]: yeni ilan alanları zorla düzeltilmedi';
  end if;
end $$;

-- T08: yanlış klasöre fotoğraf kaydı eklenemez
do $$ begin
  insert into listing_photos (listing_id, storage_path)
  values ('00000000-0000-4000-8000-0000000000f1', 'baska-klinik/00000000-0000-4000-8000-0000000000f1/a.webp');
  raise exception 'TEST BAŞARISIZ [T08]: yanlış yollu fotoğraf eklendi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

-- Doğru yolla fotoğraf
insert into listing_photos (listing_id, storage_path, sort_order)
values ('00000000-0000-4000-8000-0000000000f1',
        my_clinic_id()::text || '/00000000-0000-4000-8000-0000000000f1/kapak.webp', 0);

-- T09 (KABUL TESTİ 14): klinik status'u published yapamaz
do $$ begin
  update listings set status = 'published' where id = '00000000-0000-4000-8000-0000000000f1';
  raise exception 'TEST BAŞARISIZ [T09]: klinik ilanı kendisi yayımlayabildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

-- T10: klinik is_sample / published_at / review_note alanlarını değiştiremez
update listings set is_sample = true, published_at = now(), review_note = 'kendi notum'
 where id = '00000000-0000-4000-8000-0000000000f1';
do $$ begin
  if exists (select 1 from listings where id = '00000000-0000-4000-8000-0000000000f1'
               and (is_sample or published_at is not null or review_note is not null)) then
    raise exception 'TEST BAŞARISIZ [T10]: korunan alanlar klinik tarafından değişti';
  end if;
end $$;

-- T11: son fotoğraf silinemez
do $$ begin
  delete from listing_photos where listing_id = '00000000-0000-4000-8000-0000000000f1';
  raise exception 'TEST BAŞARISIZ [T11]: ilandaki son fotoğraf silinebildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

-- T12: klinik kurum ekleyemez, yöneticileri göremez
do $$ begin
  insert into institutions (name, type, district, source_url, last_checked_at)
  values ('Sahte kurum', 'barinak', 'adapazari', 'https://ornek.test/x', current_date);
  raise exception 'TEST BAŞARISIZ [T12]: klinik kurum ekleyebildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;
do $$ begin
  if (select count(*) from admins) <> 0 then
    raise exception 'TEST BAŞARISIZ [T12]: klinik admins tablosunu okuyabildi';
  end if;
end $$;


-- ---------------------------------------------------------------------
-- Ziyaretçi (anon)
-- ---------------------------------------------------------------------
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

-- T13 (KABUL TESTİ 15): ziyaretçi clinic_accounts okuyamaz
do $$
declare n int;
begin
  select count(*) into n from clinic_accounts;
  if n > 0 then raise exception 'TEST BAŞARISIZ [T13]: ziyaretçi clinic_accounts okuyabildi'; end if;
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

-- T14: incelemedeki ilan ve fotoğrafı ziyaretçiye görünmez
do $$ begin
  if exists (select 1 from listings where id = '00000000-0000-4000-8000-0000000000f1')
     or exists (select 1 from listing_photos where listing_id = '00000000-0000-4000-8000-0000000000f1') then
    raise exception 'TEST BAŞARISIZ [T14]: pending ilan ziyaretçiye göründü';
  end if;
end $$;


-- ---------------------------------------------------------------------
-- Klinik 2 (KABUL TESTİ 13)
-- ---------------------------------------------------------------------
reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000c002","role":"authenticated"}', true);

-- T15: başka kliniğin ilanını göremez / düzenleyemez / fotoğraf ekleyemez
do $$
declare n int;
begin
  if exists (select 1 from listings where id = '00000000-0000-4000-8000-0000000000f1') then
    raise exception 'TEST BAŞARISIZ [T15]: klinik 2, klinik 1''in ilanını görebildi';
  end if;
  update listings set title = 'Ele geçirildi' where id = '00000000-0000-4000-8000-0000000000f1';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'TEST BAŞARISIZ [T15]: klinik 2, klinik 1''in ilanını düzenleyebildi'; end if;
end $$;
do $$ begin
  insert into listing_photos (listing_id, storage_path)
  values ('00000000-0000-4000-8000-0000000000f1', my_clinic_id()::text || '/00000000-0000-4000-8000-0000000000f1/b.webp');
  raise exception 'TEST BAŞARISIZ [T15]: klinik 2, klinik 1''in ilanına fotoğraf ekleyebildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;


-- ---------------------------------------------------------------------
-- Yönetici
-- ---------------------------------------------------------------------
reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000a001","role":"authenticated"}', true);

-- T16: gerekçesiz "düzeltme iste" olmaz
do $$ begin
  update listings set status = 'needs_changes' where id = '00000000-0000-4000-8000-0000000000f1';
  raise exception 'TEST BAŞARISIZ [T16]: gerekçesiz needs_changes yapıldı';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

update listings set status = 'needs_changes', review_note = 'Açıklamaya aşı bilgisini ekleyin.'
 where id = '00000000-0000-4000-8000-0000000000f1';

-- T17: yönetici tüm başvuruları görür (e-posta dahil)
do $$ begin
  if (select count(*) from clinic_accounts where contact_email like 'test-klinik%') <> 3 then
    raise exception 'TEST BAŞARISIZ [T17]: yönetici başvuruları göremiyor';
  end if;
end $$;


-- ---------------------------------------------------------------------
-- Klinik 1: düzeltip tekrar gönderir
-- ---------------------------------------------------------------------
reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000c001","role":"authenticated"}', true);

-- T18: gerekçe klinik tarafından okunabilir; içerik değişince pending'e döner
do $$ begin
  if (select review_note from listings where id = '00000000-0000-4000-8000-0000000000f1')
     is distinct from 'Açıklamaya aşı bilgisini ekleyin.' then
    raise exception 'TEST BAŞARISIZ [T18]: klinik yönetici gerekçesini göremiyor';
  end if;
end $$;
update listings set description = 'Çok uysal, insan seven bir kedi. İki doz karma aşısı yapıldı.', vaccinated = 'evet'
 where id = '00000000-0000-4000-8000-0000000000f1';
do $$ begin
  if not exists (select 1 from listings where id = '00000000-0000-4000-8000-0000000000f1'
                   and status = 'pending' and review_note is null) then
    raise exception 'TEST BAŞARISIZ [T18]: düzeltilen ilan pending''e dönmedi';
  end if;
end $$;


-- ---------------------------------------------------------------------
-- Yönetici onaylar + örnek ilan işaretler
-- ---------------------------------------------------------------------
reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000a001","role":"authenticated"}', true);

update listings set status = 'published', is_sample = true where id = '00000000-0000-4000-8000-0000000000f1';

-- T19: published_at atandı
do $$ begin
  if not exists (select 1 from listings where id = '00000000-0000-4000-8000-0000000000f1'
                   and status = 'published' and published_at is not null and is_sample) then
    raise exception 'TEST BAŞARISIZ [T19]: onayda published_at/is_sample atanmadı';
  end if;
end $$;


-- ---------------------------------------------------------------------
-- Ziyaretçi yayındaki ilanı görür
-- ---------------------------------------------------------------------
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

-- T20: yayındaki ilan, fotoğrafı ve kurum bilgisi görünür
do $$ begin
  if not exists (select 1 from listings where id = '00000000-0000-4000-8000-0000000000f1')
     or (select count(*) from listing_photos where listing_id = '00000000-0000-4000-8000-0000000000f1') <> 1
     or not exists (select 1 from institutions where id = '00000000-0000-4000-8000-00000000e001') then
    raise exception 'TEST BAŞARISIZ [T20]: yayındaki ilan/fotoğraf/kurum ziyaretçiye görünmüyor';
  end if;
end $$;

-- T20a: anon (auth.uid() boş) arka uç / yönetici sayılmaz
do $$ begin
  if auth.uid() is not null or is_backend() or has_admin_rights() then
    raise exception 'TEST BAŞARISIZ [T20a]: anon arka uç sayıldı';
  end if;
end $$;

-- T20b: anon ilan ekleyemez
do $$ begin
  insert into listings (clinic_id, title, species, district, description, status, is_sample)
  select clinic_id, 'Anon ilanı', 'kedi', 'adapazari', 'Anonim kullanıcıdan gelen ilan denemesi.', 'published', true
    from listings where id = '00000000-0000-4000-8000-0000000000f1';
  raise exception 'TEST BAŞARISIZ [T20b]: anon ilan ekleyebildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

-- T20c: anon yayındaki (görebildiği) ilanı güncelleyemez
do $$
declare n int;
begin
  update listings set status = 'removed', review_note = 'anon', is_sample = false, title = 'Anon değiştirdi'
   where id = '00000000-0000-4000-8000-0000000000f1';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'TEST BAŞARISIZ [T20c]: anon ilanı güncelleyebildi'; end if;
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

-- T20d: JWT bilgisi hiç olmayan anon istek de (auth.role() boş) arka uç sayılmaz,
--        ilan ekleyemez/güncelleyemez
select set_config('request.jwt.claims', '', true);
do $$ begin
  if is_backend() or has_admin_rights() then
    raise exception 'TEST BAŞARISIZ [T20d]: JWT''siz anon arka uç sayıldı';
  end if;
end $$;
do $$ begin
  insert into listings (clinic_id, title, species, district, description)
  select clinic_id, 'Anon ilanı', 'kedi', 'adapazari', 'Anonim kullanıcıdan gelen ilan denemesi.'
    from listings where id = '00000000-0000-4000-8000-0000000000f1';
  raise exception 'TEST BAŞARISIZ [T20d]: JWT''siz anon ilan ekleyebildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;
do $$
declare n int;
begin
  update listings set status = 'removed', review_note = 'anon' where id = '00000000-0000-4000-8000-0000000000f1';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'TEST BAŞARISIZ [T20d]: JWT''siz anon ilanı güncelleyebildi'; end if;
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

-- T20e: ilan bu denemelerden etkilenmedi
reset role;
do $$ begin
  if not exists (select 1 from listings where id = '00000000-0000-4000-8000-0000000000f1'
                   and status = 'published' and is_sample and title = 'Pamuk')
     or exists (select 1 from listings where title = 'Anon ilanı') then
    raise exception 'TEST BAŞARISIZ [T20e]: anon denemeleri ilanları değiştirdi';
  end if;
end $$;

-- T20f: service_role arka uç sayılır
set local role service_role;
select set_config('request.jwt.claims', '{"role":"service_role"}', true);
do $$ begin
  if not is_backend() then
    raise exception 'TEST BAŞARISIZ [T20f]: service_role arka uç sayılmadı';
  end if;
end $$;


-- ---------------------------------------------------------------------
-- Klinik 1: yayındaki ilanı düzenler (KABUL TESTİ 11)
-- ---------------------------------------------------------------------
reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000c001","role":"authenticated"}', true);

update listings set title = 'Pamuk (2 yaş)' where id = '00000000-0000-4000-8000-0000000000f1';

-- T21: düzenlenen ilan pending'e döner, published_at ve is_sample korunur
do $$ begin
  if not exists (select 1 from listings where id = '00000000-0000-4000-8000-0000000000f1'
                   and status = 'pending' and published_at is not null and is_sample) then
    raise exception 'TEST BAŞARISIZ [T21]: yayındaki ilan düzenlenince pending''e dönmedi';
  end if;
end $$;

-- Yönetici tekrar onaylar
reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000a001","role":"authenticated"}', true);
update listings set status = 'published' where id = '00000000-0000-4000-8000-0000000000f1';

-- Klinik 1: yayındaki ilana fotoğraf ekler
reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000c001","role":"authenticated"}', true);

insert into listing_photos (listing_id, storage_path, sort_order)
values ('00000000-0000-4000-8000-0000000000f1',
        my_clinic_id()::text || '/00000000-0000-4000-8000-0000000000f1/ikinci.webp', 1);

-- T22: fotoğraf eklenince ilan pending'e döner
do $$ begin
  if (select status from listings where id = '00000000-0000-4000-8000-0000000000f1') <> 'pending' then
    raise exception 'TEST BAŞARISIZ [T22]: fotoğraf eklenince ilan pending''e dönmedi';
  end if;
end $$;

-- Yönetici tekrar onaylar
reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000a001","role":"authenticated"}', true);
update listings set status = 'published' where id = '00000000-0000-4000-8000-0000000000f1';

-- Klinik 1: fotoğraf siler + sahiplendirildi işaretler (KABUL TESTİ 12)
reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000c001","role":"authenticated"}', true);

delete from listing_photos where storage_path like '%/ikinci.webp';

-- T23: fotoğraf silinince ilan pending'e döner
do $$ begin
  if (select status from listings where id = '00000000-0000-4000-8000-0000000000f1') <> 'pending' then
    raise exception 'TEST BAŞARISIZ [T23]: fotoğraf silinince ilan pending''e dönmedi';
  end if;
end $$;

-- T24: pending ilan "sahiplendirildi" yapılamaz (sadece published → adopted)
do $$ begin
  update listings set status = 'adopted' where id = '00000000-0000-4000-8000-0000000000f1';
  raise exception 'TEST BAŞARISIZ [T24]: pending ilan adopted yapıldı';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000a001","role":"authenticated"}', true);
update listings set status = 'published' where id = '00000000-0000-4000-8000-0000000000f1';

reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000c001","role":"authenticated"}', true);

update listings set status = 'adopted' where id = '00000000-0000-4000-8000-0000000000f1';

-- T25: adopted + adopted_at
do $$ begin
  if not exists (select 1 from listings where id = '00000000-0000-4000-8000-0000000000f1'
                   and status = 'adopted' and adopted_at is not null) then
    raise exception 'TEST BAŞARISIZ [T25]: sahiplendirildi işaretlenemedi';
  end if;
end $$;

-- T26: sahiplendirilen ilan düzenlenemez, fotoğrafı değiştirilemez
do $$ begin
  update listings set title = 'Değişti' where id = '00000000-0000-4000-8000-0000000000f1';
  raise exception 'TEST BAŞARISIZ [T26]: adopted ilan düzenlendi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;
do $$ begin
  insert into listing_photos (listing_id, storage_path)
  values ('00000000-0000-4000-8000-0000000000f1', my_clinic_id()::text || '/00000000-0000-4000-8000-0000000000f1/c.webp');
  raise exception 'TEST BAŞARISIZ [T26]: adopted ilana fotoğraf eklendi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;


-- ---------------------------------------------------------------------
-- Ziyaretçi: sahiplendirilen ilan detayda hâlâ görünür
-- ---------------------------------------------------------------------
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

-- T27
do $$ begin
  if (select status from listings where id = '00000000-0000-4000-8000-0000000000f1') is distinct from 'adopted' then
    raise exception 'TEST BAŞARISIZ [T27]: adopted ilan ziyaretçiye görünmüyor';
  end if;
end $$;


-- ---------------------------------------------------------------------
-- Yönetici: kliniği askıya alır
-- ---------------------------------------------------------------------
reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000a001","role":"authenticated"}', true);

-- T28: gerekçesiz askıya alınamaz
do $$ begin
  update clinic_accounts set status = 'suspended' where user_id = '00000000-0000-4000-8000-00000000c001';
  raise exception 'TEST BAŞARISIZ [T28]: gerekçesiz askıya alındı';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

update clinic_accounts set status = 'suspended', review_note = 'Test amaçlı askı.'
 where user_id = '00000000-0000-4000-8000-00000000c001';

-- T29: reviewed_at atandı
do $$ begin
  if not exists (select 1 from clinic_accounts where user_id = '00000000-0000-4000-8000-00000000c001'
                   and status = 'suspended' and reviewed_at is not null) then
    raise exception 'TEST BAŞARISIZ [T29]: askıya alma kaydedilmedi';
  end if;
end $$;

-- Ziyaretçi: askıdaki kliniğin ilanı görünmez
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

-- T30
do $$ begin
  if exists (select 1 from listings where id = '00000000-0000-4000-8000-0000000000f1') then
    raise exception 'TEST BAŞARISIZ [T30]: askıdaki kliniğin ilanı ziyaretçiye göründü';
  end if;
end $$;

-- Askıdaki klinik ve onaysız (pending) klinik ilan veremez
reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000c001","role":"authenticated"}', true);

-- T31
do $$ begin
  insert into listings (title, species, district, description)
  values ('Yeni', 'kopek', 'adapazari', 'Askıdaki klinikten gelen ilan denemesi.');
  raise exception 'TEST BAŞARISIZ [T31]: askıdaki klinik ilan verebildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000c003","role":"authenticated"}', true);

-- T32
do $$ begin
  insert into listings (title, species, district, description)
  values ('Yeni', 'kopek', 'serdivan', 'Onaysız klinikten gelen ilan denemesi.');
  raise exception 'TEST BAŞARISIZ [T32]: onaysız klinik ilan verebildi';
exception when others then
  if sqlerrm like 'TEST BAŞARISIZ%' then raise; end if;
end $$;

reset role;
rollback;

select 'TÜM TESTLER GEÇTİ (44 kontrol). Test verisi geri alındı.' as sonuc;
