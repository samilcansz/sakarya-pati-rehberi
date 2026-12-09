-- =====================================================================
-- 0006: Hesap türlerine göre ilan yetkileri (bireysel / klinik)
-- 0001–0005'ten SONRA çalıştır. Tekrar çalıştırılabilir.
--
-- Hesap türü: kullanıcının clinic_accounts satırı varsa KLİNİK hesabıdır
-- (durumu ne olursa olsun), yoksa BİREYSEL. Yönetici (has_admin_rights) kısıtlanmaz.
--
-- | Hesap                        | Kayıp/bulundu ilanı | İş ilanı            | Sahiplendirme |
-- | Bireysel                     | kayip + bulundu     | arayan + veren      | —             |
-- | Onaylı klinik                | sadece bulundu      | sadece veren        | var (0001)    |
-- | Bekleyen/reddedilmiş/askıda  | —                   | —                   | — (0001)      |
--
-- Klinik ilanı institution_id taşır (trigger doldurur). Böyle bir ilanda kişisel
-- telefon tutulmaz; arayüz kliniğin kurumsal numarasını (institutions.phone) gösterir.
-- Klinik onaylı değilse (ör. askıya alındı) klinik ilanları herkese açık akıştan düşer.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Yardımcılar (clinic_accounts herkese kapalı; sadece gereken bilgi döner)
-- ---------------------------------------------------------------------

-- Oturumdaki kullanıcının klinik başvuru durumu; klinik hesabı yoksa null.
create or replace function my_clinic_status() returns clinic_status
language sql stable security definer set search_path = public as $$
  select status from clinic_accounts where user_id = auth.uid();
$$;

-- Oturumdaki ONAYLI kliniğin kurum kaydı; değilse null.
create or replace function my_clinic_institution_id() returns uuid
language sql stable security definer set search_path = public as $$
  select institution_id from clinic_accounts where user_id = auth.uid() and status = 'approved';
$$;

-- Herkese açık okuma politikası için: bu kullanıcının kliniği onaylı mı? (sadece true/false)
create or replace function user_clinic_is_approved(p_user_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from clinic_accounts where user_id = p_user_id and status = 'approved');
$$;

revoke execute on function my_clinic_status(), my_clinic_institution_id(), user_clinic_is_approved(uuid) from public;
grant execute on function my_clinic_status(), my_clinic_institution_id(), user_clinic_is_approved(uuid)
  to anon, authenticated, service_role;


-- ---------------------------------------------------------------------
-- Sütunlar ve kısıtlar
-- ---------------------------------------------------------------------
alter table lost_pet_posts add column if not exists institution_id uuid references institutions(id);
alter table service_posts  add column if not exists institution_id uuid references institutions(id);
create index if not exists lost_pet_posts_institution_idx on lost_pet_posts (institution_id) where institution_id is not null;
create index if not exists service_posts_institution_idx  on service_posts  (institution_id) where institution_id is not null;

-- Klinik ilanında kişisel telefon/onay gerekmez (kurumsal numara gösterilir).
alter table lost_pet_posts drop constraint if exists lost_post_contact;
alter table lost_pet_posts add constraint lost_post_contact check (
  is_sample
  or institution_id is not null
  or status in ('resolved','removed')
  or (contact_phone is not null and phone_consent_at is not null)
);
-- Klinik ilanı: sadece "Bulundu" ve kişisel telefon yok (yönetici için de geçerli).
alter table lost_pet_posts drop constraint if exists lost_post_clinic_rules;
alter table lost_pet_posts add constraint lost_post_clinic_rules check (
  institution_id is null or (kind = 'bulundu' and contact_phone is null)
);

alter table service_posts drop constraint if exists service_post_contact;
alter table service_posts add constraint service_post_contact check (
  is_sample
  or institution_id is not null
  or status in ('closed','removed')
  or (contact_phone is not null and phone_consent_at is not null)
);
-- 18 yaş beyanı kişiler içindir; klinik ilanında aranmaz.
alter table service_posts drop constraint if exists service_post_adult;
alter table service_posts add constraint service_post_adult check (
  is_sample or institution_id is not null or adult_confirmed_at is not null
);
-- Klinik ilanı: sadece "Hizmet veriyorum" ve kişisel telefon yok.
alter table service_posts drop constraint if exists service_post_clinic_rules;
alter table service_posts add constraint service_post_clinic_rules check (
  institution_id is null or (kind = 'veren' and contact_phone is null)
);


-- ---------------------------------------------------------------------
-- Hesap türü trigger'ı. Ada göre sıralamada *_guard'dan ÖNCE çalışır
-- ("..._account_guard" < "..._guard"), böylece mevcut durum makinesi aynen kalır.
-- has_admin_rights() current_user'a baktığı için SECURITY INVOKER (0001'deki not).
-- ---------------------------------------------------------------------
create or replace function post_account_guard() returns trigger
language plpgsql security invoker set search_path = public as $$
declare
  v_status clinic_status;
  v_allowed_kind text := case tg_table_name when 'lost_pet_posts' then 'bulundu' else 'veren' end;
  v_kind_label text := case tg_table_name when 'lost_pet_posts' then '“Bulundu”' else '“Hizmet veriyorum”' end;
begin
  if has_admin_rights() then
    return new;  -- yönetici/arka uç: kısıt yok (kısıtlar yine geçerli)
  end if;

  v_status := my_clinic_status();
  if v_status is not null and v_status <> 'approved' then
    raise exception 'Klinik hesabın onaylı olmadığı için ilan veremezsin';
  end if;

  if tg_op = 'INSERT' then
    if v_status = 'approved' then
      new.institution_id := my_clinic_institution_id();
    else
      new.institution_id := null;  -- bireysel hesap kurum adına ilan veremez
    end if;
  else
    new.institution_id := old.institution_id;
  end if;

  if new.institution_id is not null then
    if new.kind::text <> v_allowed_kind then
      raise exception 'Klinik hesabı yalnızca % ilanı verebilir', v_kind_label;
    end if;
    new.contact_phone := null;
    new.phone_consent_at := null;
  end if;
  return new;
end $$;

drop trigger if exists lost_pet_posts_account_guard on lost_pet_posts;
create trigger lost_pet_posts_account_guard before insert or update on lost_pet_posts
for each row execute function post_account_guard();

drop trigger if exists service_posts_account_guard on service_posts;
create trigger service_posts_account_guard before insert or update on service_posts
for each row execute function post_account_guard();


-- ---------------------------------------------------------------------
-- Herkese açık okuma: kliniğin ilanı sadece klinik onaylıyken görünür.
-- (Fotoğraf politikaları ilan RLS'ine bağlı olduğu için onlar da düşer.)
-- ---------------------------------------------------------------------
drop policy if exists lost_pet_posts_public_read on lost_pet_posts;
create policy lost_pet_posts_public_read on lost_pet_posts
  for select using (
    status in ('published','resolved')
    and (institution_id is null or user_clinic_is_approved(user_id))
  );

drop policy if exists service_posts_public_read on service_posts;
create policy service_posts_public_read on service_posts
  for select using (
    status in ('published','closed')
    and (institution_id is null or user_clinic_is_approved(user_id))
  );
