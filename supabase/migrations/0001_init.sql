-- =====================================================================
-- Sakarya Pati Rehberi — 0001_init.sql
-- Şema + yardımcı fonksiyonlar + trigger'lar + RLS + Storage.
--
-- Supabase > SQL Editor'e dosyanın tamamını yapıştırıp bir kez çalıştır.
-- Editör dosyayı tek işlem (transaction) olarak çalıştırır: bir hata olursa
-- hiçbir şey uygulanmaz. Sonra supabase/seed.sql'i çalıştır.
-- =====================================================================


-- ---------------------------------------------------------------------
-- ENUM'lar
-- ---------------------------------------------------------------------
create type institution_type as enum ('veteriner_klinigi','barinak','bakimevi');
create type phone_label      as enum ('kurum','belediye_hatti');
create type clinic_status    as enum ('pending','approved','rejected','suspended');
create type listing_status   as enum ('pending','needs_changes','published','adopted','removed');
create type species          as enum ('kedi','kopek','diger');
create type tri_state        as enum ('evet','hayir','bilinmiyor');
create type animal_sex       as enum ('disi','erkek','bilinmiyor');


-- ---------------------------------------------------------------------
-- Tablolar
-- ---------------------------------------------------------------------

-- İlçeler
create table districts (
  slug text primary key,
  name text not null unique,
  sort_order int not null
);

-- Rehber kayıtları
create table institutions (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) > 0),
  type institution_type not null,
  district text not null references districts(slug),
  address text,
  lat double precision check (lat between -90 and 90),
  lng double precision check (lng between -180 and 180),
  phone text,                       -- E.164 biçiminde: +902641234567
  phone_label phone_label default 'kurum',
  hours text,                       -- sadece kurum yayımlamışsa
  acceptance_notes text,            -- sokak hayvanı kabul koşulları, sadece yayımlanmışsa
  source_url text not null check (source_url ~* '^https?://'),
  last_checked_at date not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint phone_is_e164 check (phone is null or phone ~ '^\+[1-9][0-9]{6,14}$'),
  constraint lat_lng_together check ((lat is null) = (lng is null))
);

-- Yöneticiler
create table admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

-- Klinik hesapları
create table clinic_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  institution_id uuid references institutions(id),   -- onayda bağlanır
  applied_name text not null check (char_length(btrim(applied_name)) between 2 and 120),
  applied_district text not null references districts(slug),
  applied_phone text not null check (applied_phone ~ '^\+90[0-9]{10}$'),
  contact_email text not null,                        -- asla herkese açık gösterilmez
  status clinic_status not null default 'pending',
  review_note text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  constraint approved_needs_institution
    check (status <> 'approved' or institution_id is not null)
);

-- İlanlar
create table listings (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references clinic_accounts(id),
  institution_id uuid not null references institutions(id), -- trigger doldurur
  title text not null check (char_length(title) between 2 and 80),
  species species not null,
  district text not null references districts(slug),
  age_text text,                   -- "Yaklaşık 2 yaş" gibi; boşsa "Bilinmiyor"
  sex animal_sex not null default 'bilinmiyor',
  vaccinated tri_state not null default 'bilinmiyor',
  neutered tri_state not null default 'bilinmiyor',
  health_notes text,
  description text not null check (char_length(description) between 20 and 2000),
  status listing_status not null default 'pending',
  review_note text,
  is_sample boolean not null default false,
  published_at timestamptz,
  adopted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table listing_photos (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listings(id) on delete cascade,
  storage_path text not null unique,
  sort_order int not null default 0,   -- 0 = kapak fotoğrafı
  alt_text text
);

create index on institutions (district, type) where is_active;
create index on listings (status, published_at desc);
create index on listings (district, species) where status = 'published';
create index on listings (clinic_id);
create index on listing_photos (listing_id, sort_order);
create index on clinic_accounts (status);


-- ---------------------------------------------------------------------
-- Yardımcı fonksiyonlar
-- ---------------------------------------------------------------------

create function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from admins where user_id = auth.uid());
$$;

create function my_clinic_id() returns uuid
language sql stable security definer set search_path = public as $$
  select id from clinic_accounts where user_id = auth.uid() and status = 'approved';
$$;

-- Arka uç bağlamı: service_role anahtarıyla gelen istekler ve doğrudan
-- veritabanı bağlantısı (SQL Editor = postgres). auth.uid()'ye BAKILMAZ:
-- anonim istekte de auth.uid() boştur.
--
-- ÖNEMLİ: current_user, security definer bir fonksiyonun içinde her zaman
-- fonksiyon sahibini (postgres) döndürür. Bu yüzden has_admin_rights()'ı
-- çağıran trigger fonksiyonları SECURITY INVOKER'dır; böylece current_user
-- isteği yapan rolü (anon / authenticated / service_role / postgres) gösterir.
-- Bu fonksiyonu security definer bir fonksiyonun içinden ÇAĞIRMA.
create function is_backend() returns boolean
language sql stable security invoker set search_path = public as $$
  select coalesce(auth.role(), '') = 'service_role'
      or current_user in ('postgres', 'service_role');
$$;

-- Trigger'larda "yönetici gibi davran" kontrolü.
create function has_admin_rights() returns boolean
language sql stable security invoker set search_path = public as $$
  select is_admin() or is_backend();
$$;

-- Herkese açık ilan okuma politikası için. clinic_accounts herkese kapalı
-- olduğundan bu kontrol security definer fonksiyonla yapılır; sadece
-- true/false döner, hiçbir klinik bilgisini açığa çıkarmaz.
create function clinic_is_approved(p_clinic_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from clinic_accounts where id = p_clinic_id and status = 'approved');
$$;

create function set_updated_at() returns trigger
language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger institutions_set_updated_at before update on institutions
for each row execute function set_updated_at();


-- ---------------------------------------------------------------------
-- İlan durum makinesi
--
-- | Kim      | Geçiş                                   | Not                              |
-- | Klinik   | (yeni) → pending                         | Insert her zaman pending         |
-- | Klinik   | published / needs_changes → pending      | İçerik değişince otomatik        |
-- | Klinik   | published → adopted                      | adopted_at = now()               |
-- | Yönetici | pending → published                      | published_at ilk yayında now()   |
-- | Yönetici | pending → needs_changes                  | review_note zorunlu              |
-- | Yönetici | herhangi → removed                       | review_note zorunlu              |
-- ---------------------------------------------------------------------
create function listings_guard() returns trigger
language plpgsql security invoker set search_path = public as $$
declare
  content_changed boolean;
begin
  if tg_op = 'INSERT' then
    if not has_admin_rights() then
      new.clinic_id := my_clinic_id();
      if new.clinic_id is null then raise exception 'Onaylı klinik hesabı gerekli'; end if;
      new.status := 'pending';
      new.published_at := null;
      new.adopted_at := null;
      new.review_note := null;
      new.is_sample := false;
      new.created_at := now();
      new.updated_at := now();
    end if;
    select institution_id into new.institution_id from clinic_accounts where id = new.clinic_id;
    if new.institution_id is null then
      raise exception 'İlanın kliniği bir kuruma bağlı değil';
    end if;
    return new;
  end if;

  -- UPDATE
  new.id := old.id;
  new.created_at := old.created_at;
  new.updated_at := now();

  if has_admin_rights() then
    if new.status = 'published' and old.status <> 'published' and new.published_at is null then
      new.published_at := now();
    end if;
    if new.status = 'adopted' and old.status <> 'adopted' and new.adopted_at is null then
      new.adopted_at := now();
    end if;
    if new.status in ('needs_changes','removed') and coalesce(btrim(new.review_note),'') = '' then
      raise exception 'Gerekçe zorunlu';
    end if;
    -- Yayına alınan ilanda eski düzeltme gerekçesi kalmasın.
    if new.status = 'published' and old.status <> 'published' then
      new.review_note := null;
    end if;
    return new;
  end if;

  -- Klinik
  if old.clinic_id is distinct from my_clinic_id() then raise exception 'Yetkisiz'; end if;
  if old.status in ('adopted','removed') then raise exception 'Bu ilan değiştirilemez'; end if;

  new.clinic_id := old.clinic_id;
  new.institution_id := old.institution_id;
  new.published_at := old.published_at;
  new.adopted_at := old.adopted_at;
  new.is_sample := old.is_sample;
  new.review_note := old.review_note;

  content_changed := (new.title, new.species, new.district, new.age_text, new.sex,
                      new.vaccinated, new.neutered, new.health_notes, new.description)
                 is distinct from
                     (old.title, old.species, old.district, old.age_text, old.sex,
                      old.vaccinated, old.neutered, old.health_notes, old.description);

  if new.status = 'adopted' and old.status = 'published' and not content_changed then
    new.adopted_at := now();
  elsif content_changed or new.status = 'pending' then
    new.status := 'pending';
    new.review_note := null;
  elsif new.status <> old.status then
    raise exception 'Geçersiz durum değişikliği';
  end if;
  return new;
end $$;

create trigger listings_guard before insert or update on listings
for each row execute function listings_guard();


-- ---------------------------------------------------------------------
-- İlan fotoğrafları
-- ---------------------------------------------------------------------

-- Ekleme/güncelleme/silme öncesi: sahiplik, dosya yolu ve sınır kontrolü.
create function listing_photos_guard() returns trigger
language plpgsql security invoker set search_path = public as $$
declare
  l listings%rowtype;
  target_listing uuid;
begin
  if has_admin_rights() then
    return case when tg_op = 'DELETE' then old else new end;
  end if;

  target_listing := case when tg_op = 'DELETE' then old.listing_id else new.listing_id end;
  select * into l from listings where id = target_listing;

  if l.id is null or l.clinic_id is distinct from my_clinic_id() then
    raise exception 'Yetkisiz';
  end if;
  if l.status in ('adopted','removed') then
    raise exception 'Bu ilan değiştirilemez';
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;

  if tg_op = 'UPDATE'
     and (new.listing_id <> old.listing_id or new.storage_path <> old.storage_path) then
    raise exception 'Fotoğraf dosyası değiştirilemez; yeni fotoğraf ekleyin';
  end if;

  -- Yol: {clinic_id}/{listing_id}/{uuid}.webp
  if new.storage_path not like l.clinic_id::text || '/' || l.id::text || '/%' then
    raise exception 'Geçersiz dosya yolu';
  end if;

  if tg_op = 'INSERT'
     and (select count(*) from listing_photos where listing_id = new.listing_id) >= 6 then
    raise exception 'Bir ilana en fazla 6 fotoğraf eklenebilir';
  end if;

  return new;
end $$;

create trigger listing_photos_guard before insert or update or delete on listing_photos
for each row execute function listing_photos_guard();

-- Ekleme/silme sonrası: yayındaki veya düzeltme bekleyen ilan tekrar
-- incelemeye alınır; silmeden sonra en az 1 fotoğraf kalmalıdır.
-- (Bir fotoğrafı değiştirmek için önce yenisini ekle, sonra eskisini sil.)
create function listing_photos_after_change() returns trigger
language plpgsql security invoker set search_path = public as $$
declare
  target_listing uuid;
  current_status listing_status;
begin
  if has_admin_rights() then return null; end if;

  target_listing := case when tg_op = 'DELETE' then old.listing_id else new.listing_id end;
  select status into current_status from listings where id = target_listing;
  if not found then return null; end if;  -- ilan silinmiş (cascade)

  if tg_op = 'DELETE'
     and not exists (select 1 from listing_photos where listing_id = target_listing) then
    raise exception 'İlanda en az 1 fotoğraf kalmalı';
  end if;

  if current_status in ('published','needs_changes') then
    update listings set status = 'pending' where id = target_listing;
  end if;
  return null;
end $$;

create trigger listing_photos_after_change after insert or delete on listing_photos
for each row execute function listing_photos_after_change();


-- ---------------------------------------------------------------------
-- Klinik hesabı koruması
-- Onay, ret ve askıya alma sadece yönetici işidir.
-- ---------------------------------------------------------------------
create function clinic_accounts_guard() returns trigger
language plpgsql security invoker set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if not has_admin_rights() then
      new.status := 'pending';
      new.institution_id := null;
      new.review_note := null;
      new.reviewed_at := null;
      new.created_at := now();
    end if;
    return new;
  end if;

  -- UPDATE
  new.id := old.id;
  new.created_at := old.created_at;

  if not has_admin_rights() then
    if (new.user_id, new.status, new.institution_id, new.review_note, new.reviewed_at)
       is distinct from
       (old.user_id, old.status, old.institution_id, old.review_note, old.reviewed_at) then
      raise exception 'Bu alanları sadece yönetici değiştirebilir';
    end if;
    return new;
  end if;

  if new.status is distinct from old.status then
    new.reviewed_at := now();
    if new.status in ('rejected','suspended') and coalesce(btrim(new.review_note),'') = '' then
      raise exception 'Gerekçe zorunlu';
    end if;
  end if;
  return new;
end $$;

create trigger clinic_accounts_guard before insert or update on clinic_accounts
for each row execute function clinic_accounts_guard();


-- ---------------------------------------------------------------------
-- Kayıt anında klinik başvurusu
-- E-posta doğrulaması açık olduğu için kayıt sırasında kullanıcının oturumu
-- yoktur; başvuru satırı signUp'ın options.data alanından burada oluşturulur:
--   applied_name, applied_district, applied_phone (+90XXXXXXXXXX), contact_email
--
-- * Metadata'da klinik alanı yoksa (ör. Dashboard > Add user ile açılan
--   yönetici hesabı) hiçbir şey yapılmaz.
-- * Metadata kullanıcıdan gelir: status her zaman 'pending' yazılır, diğer
--   alanlar (status, institution_id vb.) yok sayılır; ilçe, telefon ve
--   e-posta doğrulanır. Geçersizse kayıt reddedilir.
-- * Security definer'dır (Supabase Auth'un rolü clinic_accounts'a yazamaz).
-- ---------------------------------------------------------------------
create function handle_new_clinic_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_name text;
  v_district text;
  v_phone text;
  v_email text;
begin
  if jsonb_typeof(m) <> 'object'
     or not (m ?| array['applied_name','applied_district','applied_phone','contact_email']) then
    return new;
  end if;

  v_name     := btrim(coalesce(m ->> 'applied_name', ''));
  v_district := btrim(coalesce(m ->> 'applied_district', ''));
  v_phone    := btrim(coalesce(m ->> 'applied_phone', ''));
  v_email    := lower(btrim(coalesce(nullif(btrim(m ->> 'contact_email'), ''), new.email, '')));

  if char_length(v_name) not between 2 and 120 then
    raise exception 'Klinik adı 2–120 karakter olmalı';
  end if;
  if not exists (select 1 from districts where slug = v_district) then
    raise exception 'Geçersiz ilçe: %', v_district;
  end if;
  if v_phone !~ '^\+90[0-9]{10}$' then
    raise exception 'Telefon +90XXXXXXXXXX biçiminde olmalı';
  end if;
  if v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
    raise exception 'Geçersiz e-posta adresi';
  end if;

  insert into clinic_accounts
    (user_id, applied_name, applied_district, applied_phone, contact_email,
     status, institution_id, review_note, reviewed_at)
  values
    (new.id, v_name, v_district, v_phone, v_email,
     'pending', null, null, null);
  return new;
end $$;

create trigger on_auth_user_created_clinic after insert on auth.users
for each row execute function handle_new_clinic_user();


-- ---------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------
alter table districts       enable row level security;
alter table institutions    enable row level security;
alter table admins          enable row level security;
alter table clinic_accounts enable row level security;
alter table listings        enable row level security;
alter table listing_photos  enable row level security;

-- districts: herkes okur
create policy districts_read on districts
  for select using (true);

-- institutions: herkes aktif olanları okur; yönetici hepsini okur ve yazar
create policy institutions_read_active on institutions
  for select using (is_active);
create policy institutions_admin_all on institutions
  for all to authenticated using (is_admin()) with check (is_admin());

-- admins: sadece yönetici okur
create policy admins_admin_read on admins
  for select to authenticated using (is_admin());

-- clinic_accounts: herkese açık okuma YOK (e-posta burada)
create policy clinic_accounts_own_read on clinic_accounts
  for select to authenticated using (user_id = auth.uid());
create policy clinic_accounts_own_insert on clinic_accounts
  for insert to authenticated with check (user_id = auth.uid() and status = 'pending');
create policy clinic_accounts_admin_read on clinic_accounts
  for select to authenticated using (is_admin());
create policy clinic_accounts_admin_update on clinic_accounts
  for update to authenticated using (is_admin()) with check (is_admin());

-- listings
create policy listings_public_read on listings
  for select using (status in ('published','adopted') and clinic_is_approved(clinic_id));
create policy listings_clinic_read on listings
  for select to authenticated using (clinic_id = my_clinic_id());
create policy listings_clinic_insert on listings
  for insert to authenticated with check (clinic_id = my_clinic_id());
create policy listings_clinic_update on listings
  for update to authenticated using (clinic_id = my_clinic_id()) with check (clinic_id = my_clinic_id());
create policy listings_admin_all on listings
  for all to authenticated using (is_admin()) with check (is_admin());

-- listing_photos: ilan görünürse fotoğraf da görünür (alt sorgu listings RLS'ine tabidir)
create policy listing_photos_read on listing_photos
  for select using (exists (select 1 from listings l where l.id = listing_id));
create policy listing_photos_clinic_insert on listing_photos
  for insert to authenticated
  with check (exists (select 1 from listings l where l.id = listing_id and l.clinic_id = my_clinic_id()));
create policy listing_photos_clinic_update on listing_photos
  for update to authenticated
  using (exists (select 1 from listings l where l.id = listing_id and l.clinic_id = my_clinic_id()))
  with check (exists (select 1 from listings l where l.id = listing_id and l.clinic_id = my_clinic_id()));
create policy listing_photos_clinic_delete on listing_photos
  for delete to authenticated
  using (exists (select 1 from listings l where l.id = listing_id and l.clinic_id = my_clinic_id()));
create policy listing_photos_admin_all on listing_photos
  for all to authenticated using (is_admin()) with check (is_admin());

-- Ek önlem: giriş yapmamış ziyaretçinin bu tablolara hiç erişimi olmasın.
revoke all on table clinic_accounts from anon;
revoke all on table admins from anon;
-- Ziyaretçi ve klinikler hiçbir tabloyu silemez/boşaltamaz (silme sadece yönetici RLS'iyle).
revoke truncate on all tables in schema public from anon, authenticated;


-- ---------------------------------------------------------------------
-- Storage: listing-photos (herkese açık okuma)
-- Yol: {clinic_id}/{listing_id}/{uuid}.webp
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('listing-photos', 'listing-photos', true, 5242880, array['image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Silme ve üzerine yazma için Storage API ayrıca select izni ister.
create policy listing_photos_storage_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'listing-photos'
    and ((storage.foldername(name))[1] = public.my_clinic_id()::text or public.is_admin())
  );

create policy listing_photos_storage_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'listing-photos'
    and (
      public.is_admin()
      or (
        (storage.foldername(name))[1] = public.my_clinic_id()::text
        and exists (
          select 1 from public.listings l
          where l.id::text = (storage.foldername(name))[2]
            and l.clinic_id = public.my_clinic_id()
            and l.status not in ('adopted','removed')
        )
      )
    )
  );

create policy listing_photos_storage_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'listing-photos'
    and ((storage.foldername(name))[1] = public.my_clinic_id()::text or public.is_admin())
  );
